const { app } = require('electron');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

let db;
let dbPath;

function initDatabase() {
    if (db) {
        return db;
    }

    dbPath = path.join(app.getPath("userData"), "flashcards.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    db = new Database(dbPath, { verbose: console.log });

    db.pragma('journal_mode = WAL');

    // creating the tables
    db.exec(`
        CREATE TABLE IF NOT EXISTS decks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            language TEXT NOT NULL,
            type TEXT NOT NULL DEFAULT 'standard',
            progress INTEGER NOT NULL DEFAULT 0,
            favorited BOOLEAN NOT NULL DEFAULT 0,
            date_created INTEGER NOT NULL DEFAULT 0,
            date_updated INTEGER NOT NULL DEFAULT 0,
            last_reviewed INTEGER NOT NULL DEFAULT 0
        );
        
        CREATE TABLE IF NOT EXISTS cards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            deck_id INTEGER,
            word TEXT NOT NULL,
            translation TEXT NOT NULL,
            difficulty INTEGER NOT NULL DEFAULT 0,
            FOREIGN KEY (deck_id) REFERENCES decks(id)
        );
    `);

    console.log(`[database] opened ${dbPath}`);
    console.log(`[database] storage root ${path.dirname(dbPath)}`);

    return db;
}

function getDatabase() {
    if (!db) {
        throw new Error("Database has not been initialized yet. Call initDatabase() after app.whenReady().");
    }

    return db;
}

function getDatabaseFilePath() {
    return dbPath || path.join(app.getPath("userData"), "flashcards.db");
}

function isDatabaseInitialized() {
    return Boolean(db);
}

//decks database

async function getDecks() {
    const decks = db.prepare('SELECT * FROM decks').all();
    
    return decks;
}

async function createDeck(name, language) {
    const statement = db.prepare(
        'INSERT INTO decks (name, language) VALUES (?, ?)'
    );
    return statement.run(name, language);
}

async function deleteDeck(id) {
    //deleting both the deck and the cards inside the deck
    const deleteDeck = db.prepare('DELETE FROM decks where id = ?');
    const deleteCards = db.prepare('DELETE FROM cards where deck_id = ?');

    const deleteDeckCards = db.transaction((id) => {
        deleteCards.run(id);
        return deleteDeck.run(id);
    });

    return deleteDeckCards(id);
}

async function selectDeck(id) {
    const statement = db.prepare(
        'SELECT id, name, language, type FROM decks WHERE id = ?'
    );
    return statement.get(id);
}

//cards

async function createCard(deck_id, front, back, difficulty) {
    const statement = db.prepare(
        'INSERT INTO cards (deck_id, word, translation, difficulty) VALUES (?, ?, ?, ?)'
    );
    return statement.run(deck_id, front, back, difficulty);
}

async function deleteCard(id) {
    const statement = db.prepare(
        'DELETE FROM cards WHERE id = ?'
    );
    statement.run(id);
}

async function getCardsFromDeck(id) {
    const statement = db.prepare(
        'SELECT * FROM cards WHERE deck_id = ?'
    );
    return statement.all(id);
}

async function getCardsFromLang(language) {
    //get all ids from the decks that have that language
    const statement = db.prepare(
        'SELECT cards.* FROM cards INNER JOIN decks ON cards.deck_id = decks.id WHERE decks.language = ?'
    );
    return statement.all(language);
}

module.exports = {
  getDatabase,
  getDatabaseFilePath,
  isDatabaseInitialized,
  initDatabase,
    //decks
  getDecks,
  createDeck,
  deleteDeck,
  selectDeck,

  //cards
  createCard,
  deleteCard,
  getCardsFromDeck,
  getCardsFromLang,
};
