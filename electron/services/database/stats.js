const database = require("./database.js");

const db = database.getDatabase();

//study session
async function startSession({ deckId, language }) {
  //inserts the row for the session in study_events.
  const statement = db.prepare(
    "INSERT INTO study_events (deck_id, language, started_at) VALUES ?, ?, strftime('%s', 'now')",
  );
  return statement.run(deckId, language);
}

// correct is either true or false for being correct
async function recordPractice({ sessionId, correct }) {
  //updates that session id with advancing total and updating correct
  const statement = db.prepare(
    "UPDATE study_events SET correct = correct + 1, total = total + 1 WHERE id = ?",
  );
  return statement.run(sessionId, correct);
}

async function endSession({ sessionId }) {
  //updates ended_at for the session of that id
  const statement = db.prepare(
    "UPDATE study_events SET ended_at = strftime('%s', 'now') WHERE id = ?",
  );
  return statement.run(sessionId);
}

//study stats

//period is the time: day, week, month, year, all time
async function getStudyStats({ period }) {
  //gets the stats in the time period
}

async function getStudyStatsByLanguage({ period, language }) {
  //gets the study stats for the language
}

//streak

//time is the last study date
async function updateStreak({ newStreak, time }) {
  //updates the streak if the time is right
}

async function getLongestStreak() {
  //gets longest streak from the streak database
}

modules.exports = {
  startSession,
  recordPractice,
  endSession,
  getStudyStats,
  getStudyStatsByLanguage,
  updateStreak,
  getLongestStreak,
};
