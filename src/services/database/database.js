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
    const info = statement.run(name, language);
}


module.exports = {
  getDatabase,
  getDatabaseFilePath,
  isDatabaseInitialized,
  initDatabase,
    //decks
  getDecks,
  createDeck,
};
