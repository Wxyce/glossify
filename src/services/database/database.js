const Database = require('better-sqlite3');

const db = new Database("flashcards.db")

module.exports = db;