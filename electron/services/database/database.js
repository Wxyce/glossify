const { app } = require("electron");
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

let db;
let initPromise = null;
let dbPath;

const MAX_TTS_CACHE_ENTRIES = 500;
const DEFAULT_STUDY_AMOUNT = 4;

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const VALID_WEEKDAYS = new Set(WEEKDAYS);

function getTodayName() {
  return WEEKDAYS[new Date().getDay()];
}

function isStudyDay(studyDates) {
  try {
    const days = JSON.parse(studyDates);
    return Array.isArray(days) && days.includes(getTodayName());
  } catch {
    return false;
  }
}

function normalizeStudyAmount(amount) {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error("Study amount must be a positive integer.");
  }

  return amount;
}

function resolveStudyAmount(amount, fallback) {
  const candidates = [amount, fallback, DEFAULT_STUDY_AMOUNT];

  for (const candidate of candidates) {
    const value = Number(candidate);
    if (Number.isInteger(value) && value > 0) {
      return value;
    }
  }

  return DEFAULT_STUDY_AMOUNT;
}

function getStartOfTodaySeconds() {
  return Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);
}

function normalizeStudyDates(studyDates) {
  if (!Array.isArray(studyDates)) {
    throw new Error("Study dates must be an array.");
  }

  const normalizedDates = [...new Set(studyDates)];

  if (normalizedDates.some((day) => !VALID_WEEKDAYS.has(day))) {
    throw new Error("Study dates contain an invalid weekday.");
  }

  return normalizedDates;
}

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
            study_amount INTEGER NOT NULL DEFAULT ${DEFAULT_STUDY_AMOUNT} CHECK (study_amount > 0),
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
          buffer BLOB NOT NULL,
          UNIQUE (text, lang)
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
            interval_days INTEGER NOT NULL DEFAULT 0,
            ease_factor REAL NOT NULL DEFAULT 2.5,
            repetitions INTEGER NOT NULL DEFAULT 0,
            due_at INTEGER NOT NULL DEFAULT 0,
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
        CREATE INDEX IF NOT EXISTS idx_cards_due_at ON cards(due_at);
        CREATE INDEX IF NOT EXISTS idx_study_events_language ON study_events(language, ended_at);
    `);

  console.log(`[database] opened ${dbPath}`);
  console.log(`[database] storage root ${path.dirname(dbPath)}`);

  return db;
}

function pruneTTSCache() {
  db.prepare(
    `DELETE FROM tts_cache
     WHERE cache_key NOT IN (
       SELECT cache_key
       FROM tts_cache
       ORDER BY cache_key DESC
       LIMIT ?
     )`,
  ).run(MAX_TTS_CACHE_ENTRIES);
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

async function getDeckDueCounts() {
  const rows = db
    .prepare(
      `SELECT cards.deck_id, COUNT(*) AS due
       FROM cards
       JOIN decks ON decks.id = cards.deck_id
       WHERE cards.due_at <= unixepoch('now')
         AND EXISTS (
           SELECT 1 FROM json_each(decks.study_dates)
           WHERE json_each.value = ?
         )
       GROUP BY cards.deck_id`,
    )
    .all(getTodayName());

  const perDeck = new Map(rows.map((row) => [row.deck_id, row.due]));
  const decks = db
    .prepare("SELECT id, language, type, study_amount, study_dates FROM decks")
    .all();

  //cards with total_study 0 only have the schema default last_studied timestamp
  const studiedRows = db
    .prepare(
      `SELECT deck_id, COUNT(*) AS studied
       FROM cards
       WHERE total_study > 0
         AND last_studied >= ?
       GROUP BY deck_id`,
    )
    .all(getStartOfTodaySeconds());
  const studiedPerDeck = new Map(
    studiedRows.map((row) => [row.deck_id, row.studied]),
  );

  //universal decks own no cards; they cover every deck of the same language
  const perLanguage = new Map();
  const perLanguageStudied = new Map();
  for (const deck of decks) {
    if (deck.type === "universal") continue;
    perLanguage.set(
      deck.language,
      (perLanguage.get(deck.language) ?? 0) + (perDeck.get(deck.id) ?? 0),
    );
    perLanguageStudied.set(
      deck.language,
      (perLanguageStudied.get(deck.language) ?? 0) +
        (studiedPerDeck.get(deck.id) ?? 0),
    );
  }

  const counts = {};
  for (const deck of decks) {
    const isUniversal = deck.type === "universal";
    const due = isUniversal
      ? isStudyDay(deck.study_dates)
        ? (perLanguage.get(deck.language) ?? 0)
        : 0
      : (perDeck.get(deck.id) ?? 0);
    const studied = isUniversal
      ? (perLanguageStudied.get(deck.language) ?? 0)
      : (studiedPerDeck.get(deck.id) ?? 0);
    const remaining = Math.max(
      0,
      resolveStudyAmount(deck.study_amount) - studied,
    );

    counts[deck.id] = Math.min(due, remaining);
  }

  return counts;
}

async function getDecks() {
  const decks = db
    .prepare("SELECT * FROM decks ORDER BY favorited DESC, position_id ASC;")
    .all();

  const dueCounts = await getDeckDueCounts();

  return decks.map((deck) => ({
    ...deck,
    due_count: dueCounts[deck.id] ?? 0,
  }));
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

async function updateDeck({ name, amount, studyDates, deckId }) {
  const cleanName = typeof name === "string" ? name.trim() : "";

  if (!cleanName) {
    throw new Error("Deck name is required.");
  }

  const validAmount = normalizeStudyAmount(amount);
  const normalizedDates = normalizeStudyDates(studyDates);

  const statement = db.prepare(
    `UPDATE decks SET name = ?, study_amount = ?, study_dates = ? WHERE id = ?`,
  );

  return statement.run(
    cleanName,
    validAmount,
    JSON.stringify(normalizedDates),
    deckId,
  );
}

async function updateDeckStudyAmount({ amount, deckId }) {
  const validAmount = normalizeStudyAmount(amount);
  const statement = db.prepare(
    "UPDATE decks SET study_amount = ? WHERE id = ?",
  );
  return statement.run(validAmount, deckId);
}

async function updateDeckStudyDates({ dates, deckId }) {
  const normalizedDates = normalizeStudyDates(dates);
  const statement = db.prepare("UPDATE decks SET study_dates = ? WHERE id = ?");
  return statement.run(JSON.stringify(normalizedDates), deckId);
}

//cards

async function createCard({ deck_id, front, back, difficulty }) {
  const statement = db.prepare(
    "INSERT INTO cards (deck_id, word, translation, difficulty, due_at) VALUES (?, ?, ?, ?, unixepoch('now'))",
  );
  return statement.run(deck_id, front, back, difficulty);
}

async function createCards({ cards, deckId }) {
  if (!Array.isArray(cards) || cards.length === 0) {
    throw new Error("No cards to save");
  }

  const statement = db.prepare(
    "INSERT INTO cards (deck_id, word, translation, difficulty, due_at) VALUES (?, ?, ?, ?, unixepoch('now'))",
  );

  const insertCards = db.transaction((cards) => {
    for (const card of cards) {
      statement.run(deckId, card.front, card.back, card.difficulty ?? 1);
    }
  });

  //errors roll back
  insertCards(cards);
  return { success: true, count: cards.length };
}

async function deleteCard(id) {
  const statement = db.prepare("DELETE FROM cards WHERE id = ?");
  statement.run(id);
}

async function deleteCards(ids) {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error("no ids to delete");
  }

  const statement = db.prepare("DELETE FROM cards WHERE id = ?");

  const deleteCards = db.transaction((ids) => {
    for (const id of ids) {
      statement.run(id);
    }
  });

  deleteCards(ids);
  return { success: true, count: ids.length };
}

function updateCardStudyInDatabase(database, { id, correct }) {
  const card = database
    .prepare(
      "SELECT interval_days, ease_factor, repetitions FROM cards WHERE id = ?",
    )
    .get(id);

  if (!card) return;

  const quality = correct ? 4 : 2;

  let { interval_days, ease_factor, repetitions } = card;

  if (quality >= 3) {
    if (repetitions === 0) {
      interval_days = 1;
    } else if (repetitions === 1) {
      interval_days = 6;
    } else {
      interval_days = Math.max(1, Math.round(interval_days * ease_factor));
    }
    repetitions += 1;
  } else {
    repetitions = 0;
    interval_days = 1;
  }

  ease_factor = Math.max(
    1.3,
    ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  );

  const statement = database.prepare(
    `UPDATE cards
     SET total_correct = total_correct + ?,
         total_study = total_study + 1,
         last_studied = unixepoch('now'),
         interval_days = ?,
         ease_factor = ?,
         repetitions = ?,
         due_at = unixepoch('now') + (? * 86400)
     WHERE id = ?`,
  );

  return statement.run(
    correct ? 1 : 0,
    interval_days,
    ease_factor,
    repetitions,
    interval_days,
    id,
  );
}

async function updateCardStudy({ id, correct }) {
  const database = await getDatabase();
  return updateCardStudyInDatabase(database, { id, correct });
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

  //cards are only due on days the deck is scheduled to be studied
  if (!isStudyDay(deck.study_dates)) return [];

  //the daily card allowance counts cards already studied today too
  const studyAmount = resolveStudyAmount(amount, deck.study_amount);
  const studiedRow =
    deck.type === "universal"
      ? db
          .prepare(
            `SELECT COUNT(*) AS studied
             FROM cards
             INNER JOIN decks AS source_deck ON source_deck.id = cards.deck_id
             WHERE source_deck.language = ?
               AND cards.total_study > 0
               AND cards.last_studied >= ?`,
          )
          .get(deck.language, getStartOfTodaySeconds())
      : db
          .prepare(
            `SELECT COUNT(*) AS studied
             FROM cards
             WHERE deck_id = ?
               AND total_study > 0
               AND last_studied >= ?`,
          )
          .get(id, getStartOfTodaySeconds());
  const limit = Math.max(0, studyAmount - (studiedRow?.studied ?? 0));

  if (limit === 0) return [];

  if (deck.type === "universal") {
    const statement = db.prepare(`
      SELECT cards.*
      FROM cards
      INNER JOIN decks AS source_deck ON source_deck.id = cards.deck_id
      WHERE source_deck.language = ?
        AND cards.due_at <= unixepoch('now')
        AND EXISTS (
          SELECT 1 FROM json_each(source_deck.study_dates)
          WHERE json_each.value = ?
        )
      ORDER BY 
        cards.due_at ASC,
        cards.total_study ASC,
        cards.last_studied ASC,
        (CAST(cards.total_correct AS REAL) / NULLIF(cards.total_study, 0)) ASC,
        cards.difficulty DESC
      LIMIT ?;
    `);

    return statement.all(deck.language, getTodayName(), limit);
  }

  //if not universal
  const statement = db.prepare(
    `SELECT * FROM cards
     WHERE deck_id = ?
       AND due_at <= unixepoch('now')
     ORDER BY 
       due_at ASC,
       total_study ASC,
       last_studied ASC,
       (CAST(total_correct AS REAL) / NULLIF(total_study, 0)) ASC,
       difficulty DESC
     LIMIT ?;`,
  );
  return statement.all(id, limit);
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
    "SELECT phoneme, buffer, cache_key FROM tts_cache WHERE text = ? AND lang = ?",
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
  const statement = db.prepare(`
    INSERT INTO tts_cache (text, lang, phoneme, buffer)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(text, lang) DO UPDATE SET
      phoneme = CASE
        WHEN excluded.phoneme <> '' THEN excluded.phoneme
        ELSE tts_cache.phoneme
      END,
      buffer = excluded.buffer
    RETURNING cache_key
  `);

  const row = statement.get(text, language, phoneme, buffer);
  pruneTTSCache();
  return row;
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
  getDeckDueCounts,
  updateDeckPosition,
  renameDeck,
  updateDeckStudyAmount,
  updateDeckStudyDates,
  createDeck,
  updateDeck,
  deleteDeck,
  selectDeck,

  //cards
  createCard,
  createCards,
  deleteCard,
  deleteCards,
  updateCardStudy,
  updateCardStudyInDatabase,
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
