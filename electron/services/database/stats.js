const database = require("./database.js");

//study session
async function startSession({ deckId, language }) {
  const db = await database.getDatabase();
  //inserts the row for the session in study_events.
  const statement = db.prepare(
    "INSERT INTO study_events (deck_id, language, started_at, correct, total) VALUES (?, ?, strftime('%s', 'now'), 0, 0)",
  );
  return statement.run(deckId, language);
}

async function recordCardReview({
  cardId,
  correct,
  sessionId,
  deckId,
  language,
}) {
  const db = await database.getDatabase();
  const isCorrect = Boolean(correct);

  const recordReview = db.transaction(() => {
    const cardResult = database.updateCardStudyInDatabase(db, {
      id: cardId,
      correct: isCorrect,
    });

    if (!cardResult || cardResult.changes !== 1) {
      throw new Error("Could not update card study.");
    }

    const amount = isCorrect ? 1 : 0;

    if (sessionId != null) {
      const sessionResult = db
        .prepare(
          `UPDATE study_events
           SET correct = correct + ?,
               total = total + 1,
               ended_at = strftime('%s', 'now')
           WHERE id = ?`,
        )
        .run(amount, sessionId);

      if (sessionResult.changes !== 1) {
        throw new Error("Study session not found.");
      }

      return { sessionId };
    }

    if (deckId == null || typeof language !== "string" || !language) {
      throw new Error("Deck and language are required to start a session.");
    }

    const sessionResult = db
      .prepare(
        `INSERT INTO study_events
         (deck_id, language, started_at, correct, total, ended_at)
         VALUES (?, ?, strftime('%s', 'now'), ?, 1, strftime('%s', 'now'))`,
      )
      .run(deckId, language, amount);

    return { sessionId: Number(sessionResult.lastInsertRowid) };
  });

  return recordReview();
}

async function endSession({ sessionId }) {
  const db = await database.getDatabase();
  //updates ended_at for the session of that id
  const statement = db.prepare(
    "UPDATE study_events SET ended_at = COALESCE(ended_at, strftime('%s', 'now')) WHERE id = ?",
  );
  return statement.run(sessionId);
}

async function getSession({ sessionId }) {
  const db = await database.getDatabase();

  const statement = db.prepare(`SELECT * FROM study_events WHERE id = ?`);
  return statement.get(sessionId);
}

//study stats

//period is time: day, week, month, year, all time in seconds
async function getStudyStatsByLanguage({ period, language }) {
  const db = await database.getDatabase();

  //0 or nothing in time period will give all for that language
  if (!period) {
    return db
      .prepare(
        `SELECT * FROM study_events
         WHERE ended_at IS NOT NULL AND language = ?
         ORDER BY ended_at ASC, id ASC`,
      )
      .all(language);
  }

  if (period === 86400) {
    return db
      .prepare(
        `SELECT * FROM study_events
         WHERE ended_at >= unixepoch('now', 'localtime', 'start of day', 'utc')
           AND language = ?
         ORDER BY ended_at ASC, id ASC`,
      )
      .all(language);
  }

  //gets the study stats for the language
  const statement = db.prepare(
    `SELECT * FROM study_events
     WHERE ended_at IS NOT NULL
       AND ended_at >= strftime('%s', 'now') - ?
       AND language = ?
     ORDER BY ended_at ASC, id ASC`,
  );
  return statement.all(period, language);
}

module.exports = {
  startSession,
  recordCardReview,
  endSession,
  getSession,
  getStudyStatsByLanguage,
};
