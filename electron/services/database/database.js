const { app } = require("electron");
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

let db;
let initPromise = null;
let dbPath;

function initDatabase() {
  if (db) {
    return db;
  }

  dbPath = path.join(app.getPath("userData"), "flashcards.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  db = new Database(dbPath);

  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");

  // creating the tables
  db.exec(`
        CREATE TABLE IF NOT EXISTS decks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            position_id INTEGER,
            name TEXT NOT NULL,
            language TEXT NOT NULL,
            type TEXT NOT NULL DEFAULT 'standard',
            progress INTEGER NOT NULL DEFAULT 0,
            study_amount INTEGER NOT NULL DEFAULT 0,
            study_dates TEXT NOT NULL DEFAULT '["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]' CHECK(json_valid(study_dates)),
            favorited BOOLEAN NOT NULL DEFAULT 0,
            date_created INTEGER NOT NULL DEFAULT 0,
            date_updated INTEGER NOT NULL DEFAULT 0,
            last_reviewed INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS tts_cache (
          cache_key INTEGER PRIMARY KEY AUTOINCREMENT, 
          text TEXT NOT NULL,
          lang TEXT NOT NULL,
          phoneme TEXT NOT NULL,
          buffer BLOB NOT NULL
        );

        CREATE TABLE IF NOT EXISTS g2p_cache (
          text TEXT NOT NULL,
          lang TEXT NOT NULL,
          voice TEXT NOT NULL,
          version INTEGER NOT NULL DEFAULT 1,
          tokens TEXT NOT NULL,
          ipa TEXT,
          created_at INTEGER NOT NULL DEFAULT (unixepoch('now')),
          PRIMARY KEY (text, lang, voice, version)
        );
        
        CREATE TABLE IF NOT EXISTS cards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            deck_id INTEGER,
            word TEXT NOT NULL,
            translation TEXT NOT NULL,
            difficulty INTEGER NOT NULL DEFAULT 0,
            total_study INTEGER NOT NULL DEFAULT 0,
            total_correct INTEGER NOT NULL DEFAULT 0,
            last_studied INTEGER NOT NULL DEFAULT (unixepoch('now')),
            FOREIGN KEY (deck_id) REFERENCES decks(id)
        );

        CREATE TABLE IF NOT EXISTS study_events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          deck_id INTEGER,
          language TEXT,
          total INTEGER NOT NULL DEFAULT 0,
          correct INTEGER NOT NULL DEFAULT 0,
          started_at INTEGER,
          ended_at INTEGER
        );

        CREATE TRIGGER IF NOT EXISTS create_universal_deck
        AFTER INSERT ON decks 
        WHEN NEW.type = 'standard'
        BEGIN
          INSERT INTO decks(position_id, name, language, type, date_created)
          SELECT 
            (SELECT COALESCE(MAX(position_id), 0) + 1 FROM decks), 
            'universal ' || NEW.language, 
            NEW.language, 
            'universal',
            strftime('%s', 'now')
          WHERE NOT EXISTS (
            SELECT 1 
            FROM DECKS 
            WHERE language = NEW.language AND type = 'universal'
          );
        END;

        CREATE INDEX IF NOT EXISTS idx_cards_deck_id ON cards(deck_id);
        CREATE INDEX IF NOT EXISTS idx_study_events_language ON study_events(language, ended_at);
        CREATE INDEX IF NOT EXISTS idx_tts_cache_text_lang ON tts_cache(text, lang);
    `);

  console.log(`[database] opened ${dbPath}`);
  console.log(`[database] storage root ${path.dirname(dbPath)}`);

  return db;
}

async function getDatabase() {
  if (db) return db;

  if (!initPromise) {
    initPromise = Promise.resolve(initDatabase()).then((initdb) => {
      db = initdb;
      return db;
    });
  }

  return initPromise;
}

function getDatabaseFilePath() {
  return dbPath || path.join(app.getPath("userData"), "flashcards.db");
}

function isDatabaseInitialized() {
  return Boolean(db);
}

//decks database

async function getDecks() {
  const decks = db
    .prepare("SELECT * FROM decks ORDER BY favorited DESC, position_id ASC;")
    .all();

  return decks;
}

async function updateDeckPosition(updatedPositions) {
  const statement = db.prepare("UPDATE decks SET position_id = ? WHERE id = ?");
  const updateMany = db.transaction((items) => {
    for (const item of items) {
      statement.run(item.position_id, item.id);
    }
  });

  updateMany(updatedPositions);
  return;
}

async function createDeck({ name, language, type = "standard" }) {
  const statement = db.prepare(
    "INSERT INTO decks (position_id, name, language, type, date_created) VALUES ((SELECT COALESCE(MAX(position_id),0) + 1 FROM decks), ?, ?, ?, strftime('%s', 'now'))",
  );
  return statement.run(name, language, type);
}

async function deleteDeck(id) {
  //deleting the deck, its cards, and its study history
  const deleteDeck = db.prepare("DELETE FROM decks where id = ?");
  const deleteCards = db.prepare("DELETE FROM cards where deck_id = ?");
  const deleteEvents = db.prepare("DELETE FROM study_events where deck_id = ?");

  const deleteDeckCards = db.transaction((id) => {
    deleteEvents.run(id);
    deleteCards.run(id);
    return deleteDeck.run(id);
  });

  return deleteDeckCards(id);
}

async function selectDeck(id) {
  const statement = db.prepare(
    "SELECT id, name, language, type, study_amount, study_dates FROM decks WHERE id = ?",
  );
  return statement.get(id);
}

async function renameDeck({ name, deckId }) {
  const statement = db.prepare("UPDATE decks SET name = ? WHERE id = ?");
  return statement.run(name, deckId);
}

async function updateDeckStudyAmount({ amount, deckId }) {
  const statement = db.prepare(
    "UPDATE decks SET study_amount = ? WHERE id = ?",
  );
  return statement.run(amount, deckId);
}

async function updateDeckStudyDates({ dates, deckId }) {
  const statement = db.prepare("UPDATE decks SET study_dates = ? WHERE id = ?");
  return statement.run(dates, deckId);
}

//cards

async function createCard({ deck_id, front, back, difficulty }) {
  const statement = db.prepare(
    "INSERT INTO cards (deck_id, word, translation, difficulty) VALUES (?, ?, ?, ?)",
  );
  return statement.run(deck_id, front, back, difficulty);
}

async function deleteCard(id) {
  const statement = db.prepare("DELETE FROM cards WHERE id = ?");
  statement.run(id);
}

async function updateCardStudy({ id, correct }) {
  const amount = correct ? 1 : 0;

  const statement = db.prepare(
    "UPDATE cards SET total_correct = total_correct + ?, total_study = total_study + 1, last_studied = (unixepoch('now')) WHERE id = ?",
  );

  return statement.run(amount, id);
}

async function getDeckCards(deckId) {
  const deck = await selectDeck(deckId);

  if (!deck) {
    return [];
  }

  //if the deck is universal it will select cards from all the decks of that language
  if (deck.type === "universal") {
    const statement = db.prepare(`
      SELECT cards.*
      FROM cards
      INNER JOIN decks AS source_deck ON source_deck.id = cards.deck_id
      WHERE source_deck.language = ?
      ORDER BY cards.id ASC
    `);

    return statement.all(deck.language);
  }

  //if its not universal get cards in ascending order.
  const statement = db.prepare(
    "SELECT * FROM cards WHERE deck_id = ? ORDER BY id ASC",
  );
  return statement.all(deckId);
}

async function getCardsFromDeck(id) {
  return getDeckCards(id);
}

async function getPersonalizedCards({ id, amount }) {
  const deck = await selectDeck(id);

  if (!deck) return [];

  if (deck.type === "universal") {
    const statement = db.prepare(`
      SELECT cards.*
      FROM cards
      INNER JOIN decks AS source_deck ON source_deck.id = cards.deck_id
      WHERE source_deck.language = ?
      ORDER BY 
        cards.total_study ASC,
        cards.last_studied ASC,
        (CAST(cards.total_correct AS REAL) / NULLIF(cards.total_study, 0)) ASC,
        cards.difficulty DESC
      LIMIT ?;
    `);

    return statement.all(deck.language, amount);
  }

  //if not universal
  const statement = db.prepare(
    `SELECT * FROM cards WHERE deck_id = ? ORDER BY 
      total_study ASC,
      last_studied ASC,
      (CAST(total_correct AS REAL) / NULLIF(total_study, 0)) ASC,
      difficulty DESC
    LIMIT ?;`,
  );
  return statement.all(id, amount);
}

async function getCardsFromLang(language) {
  //get all ids from the decks that have that language
  const statement = db.prepare(
    "SELECT cards.* FROM cards INNER JOIN decks ON cards.deck_id = decks.id WHERE decks.language = ?",
  );
  return statement.all(language);
}

//tts_cache
async function getTTSCache({ text, language }) {
  const statement = db.prepare(
    "SELECT phoneme, buffer, cache_key FROM tts_cache WHERE text = ? AND lang = ? LIMIT 1",
  );
  const row = statement.get(text, language);
  if (!row) {
    return { found: false };
  }
  return {
    found: true,
    buffer: row.buffer,
    phoneme: row.phoneme,
    id: row.cache_key,
  };
}

async function createTTSCache({ text, language, phoneme, buffer }) {
  const statement = db.prepare(
    "INSERT INTO tts_cache (text, lang, phoneme, buffer) VALUES (?, ?, ?, ?)",
  );
  return statement.run(text, language, phoneme, buffer);
}

async function updateTTSCachePhoneme({ phoneme, key }) {
  const statement = db.prepare(
    "UPDATE tts_cache SET phoneme = ? WHERE cache_key = ?",
  );
  return statement.run(phoneme, key);
}

//g2p_cache
async function getG2PCache({ text, language, voice, version }) {
  const statement = db.prepare(
    "SELECT tokens, ipa FROM g2p_cache WHERE text = ? AND lang = ? AND voice = ? AND version = ? LIMIT 1",
  );
  const row = statement.get(text, language, voice, version);

  if (!row) {
    return { found: false };
  }

  let tokens = [];

  try {
    tokens = JSON.parse(row.tokens);
  } catch {
    tokens = [];
  }

  return {
    found: true,
    tokens: Array.isArray(tokens) ? tokens : [],
    ipa: row.ipa,
  };
}

async function createG2PCache({ text, language, voice, version, tokens, ipa }) {
  const statement = db.prepare(
    "INSERT OR REPLACE INTO g2p_cache (text, lang, voice, version, tokens, ipa) VALUES (?, ?, ?, ?, ?, ?)",
  );
  return statement.run(
    text,
    language,
    voice,
    version,
    JSON.stringify(tokens),
    ipa,
  );
}

module.exports = {
  getDatabase,
  getDatabaseFilePath,
  isDatabaseInitialized,
  initDatabase,
  //decks
  getDecks,
  updateDeckPosition,
  renameDeck,
  updateDeckStudyAmount,
  updateDeckStudyDates,
  createDeck,
  deleteDeck,
  selectDeck,

  //cards
  createCard,
  deleteCard,
  updateCardStudy,
  getDeckCards,
  getCardsFromDeck,
  getCardsFromLang,
  getPersonalizedCards,

  //cache
  getTTSCache,
  createTTSCache,
  updateTTSCachePhoneme,
  getG2PCache,
  createG2PCache,
};
