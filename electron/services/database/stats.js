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

//period is the time: day, week, month, year, all time in seconds
async function getStudyStats({ period }) {
  //gets the stats in the time period
  const statement = db.prepare(
    "SELECT * FROM study_events WHERE ended_at >= strftime('%s', 'now') - ?",
  );
  return statement.run(period);
}

//period is time: day, week, month, year, all time in seconds
async function getStudyStatsByLanguage({ period, language }) {
  //gets the study stats for the language
  const statement = db.prepare(
    "SELECT * FROM study_events WHERE ended_at >= strftime('%s', 'now') - ?, language = ?",
  );
  return statement.run(period, language);
}

//streak

//time is the last study date
async function updateStreak({ newStreak, time }) {
  //updates the streak if the time is right
  const statement = db.prepare(
    "UPDATE study_streak SET current_streak = ?, last_study_date = ?, longest_streak = CASE WHEN longest_streak < current_streak THEN current_streak ELSE longest_streak END;",
  );
  return statement.run(newStreak, time);
}

async function getCurrentStreak() {
  //gets current streak from streak database
  const statement = db.prepare("SELECT current_streak FROM study_streak");
  return statement.get();
}

async function getLongestStreak() {
  //gets longest streak from the streak database
  const statement = db.prepare("SELECT longest_streak FROM study_streak");
  return statement.get();
}

modules.exports = {
  startSession,
  recordPractice,
  endSession,
  getStudyStats,
  getStudyStatsByLanguage,
  updateStreak,
  getCurrentStreak,
  getLongestStreak,
};
