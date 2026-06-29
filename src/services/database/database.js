const { app } = require('electron');
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(app.getPath('userData'), 'flashcards.db')
const db = new Database(dbPath, {verbose: console.log})

db.pragma('journal_mode = WAL');

//creating the tables

db.exec(`
    CREATE TABLE IF NOT EXISTS decks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        language TEXT NOT NULL,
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
`)

module.exports = db;
