const { data } = require("react-router-dom");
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

// correct is either true or false for being correct
async function recordPractice({ sessionId, correct }) {
  const db = await database.getDatabase();
  //updates that session id with advancing total and updating correct
  //set the ended_at to prevent closing app / crashes to not have an ended at
  const amount = correct ? 1 : 0;

  const statement = db.prepare(
    "UPDATE study_events SET correct = correct + ?, total = total + 1, ended_at = strftime('%s', 'now') WHERE id = ?",
  );
  return statement.run(amount, sessionId);
}

async function endSession({ sessionId }) {
  const db = await database.getDatabase();
  //updates ended_at for the session of that id
  const statement = db.prepare(
    "UPDATE study_events SET ended_at = strftime('%s', 'now') WHERE id = ?",
  );
  return statement.run(sessionId);
}

async function getSession({ sessionId }) {
  const db = await database.getDatabase();

  const statement = db.prepare(`SELECT * FROM study_events WHERE id = ?`);
  return statement.all(sessionId);
}

//study stats

//period is the time: day, week, month, year, all time in seconds
//input 0 for all time
async function getStudyStats({ period }) {
  const db = await database.getDatabase();

  //0 or nothing in period for all time
  if (!period) {
    return db.prepare("SELECT * FROM study_events").all();
  }

  //gets the stats in the time period
  const statement = db.prepare(
    "SELECT * FROM study_events WHERE ended_at >= strftime('%s', 'now') - ?",
  );
  return statement.all(period);
}

//period is time: day, week, month, year, all time in seconds
async function getStudyStatsByLanguage({ period, language }) {
  const db = await database.getDatabase();

  //0 or nothing in time period will give all for that language
  if (!period) {
    return db
      .prepare("SELECT * FROM study_events WHERE language = ?")
      .all(language);
  }

  //gets the study stats for the language
  const statement = db.prepare(
    "SELECT * FROM study_events WHERE ended_at >= strftime('%s', 'now') - ? AND language = ?",
  );
  return statement.all(period, language);
}

//streak

//time is the last study date
async function updateStreak({ time }) {
  const db = await database.getDatabase();
  //updates the streak if the time is right
  const statement = db.prepare(
    `UPDATE study_streak 
    SET current_streak = CASE 
      WHEN CAST (julianday(:time, 'unixepoch', 'start of day') AS INT) - CAST(julianday(last_study_date, 'unixepoch', 'start of day') AS INT) = 0 THEN current_streak 
      WHEN CAST (julianday(:time, 'unixepoch', 'start of day') AS INT) - CAST(julianday(last_study_date, 'unixepoch', 'start of day') AS INT) = 1 THEN current_streak + 1 
      ELSE 1 
    END, 
    longest_streak = CASE 
      WHEN CASE(julianday(:time, 'unixepoch', 'start of day') AS INT) - CAST(julianday(last_study_date, 'unixepoch', 'start of day') AS INT) = 1 THEN 
        MAX(longest_streak, current_streak + 1) 
      ELSE longest_streak 
    END, 
    last_study_date = :time`,
  );
  return statement.run(time);
}

async function getCurrentStreak() {
  const db = await database.getDatabase();
  //gets current streak from streak database
  const statement = db.prepare("SELECT current_streak FROM study_streak");
  return statement.get();
}

async function getLongestStreak() {
  const db = await database.getDatabase();
  //gets longest streak from the streak database
  const statement = db.prepare("SELECT longest_streak FROM study_streak");
  return statement.get();
}

async function generateFakeData() {
  const db = await database.getDatabase();
  const statement = `
    WITH RECURSIVE generate_data(x) AS (
      SELECT 1
      UNION ALL
      SELECT x + 1 FROM generate_data WHERE x < 100
    )
    INSERT INTO study_events (deck_id, language, total, correct, started_at, ended_at)
    SELECT 
      ABS(RANDOM() % 5) + 1 AS deck_id,
      CASE ABS(RANDOM() % 5)
        WHEN 0 THEN 'es'
        WHEN 1 THEN 'fr'
        WHEN 2 THEN 'ja'
        WHEN 3 THEN 'ko'
        ELSE 'zh'
      END AS language,
      sub.total,
      MIN(sub.correct_raw, sub.total) AS correct,
      sub.started_at,
      sub.started_at + (ABS(RANDOM() % 570) + 30) AS ended_at
    FROM (
      SELECT 
        ABS(RANDOM() % 21) + 5 AS total,
        ABS(RANDOM() % 25) AS correct_raw,
        1788537120 - (ABS(RANDOM() % 10000000)) AS started_at
      FROM generate_data
    ) sub;
  `;

  await db.exec(statement);
}

module.exports = {
  startSession,
  recordPractice,
  endSession,
  getSession,
  getStudyStats,
  getStudyStatsByLanguage,
  updateStreak,
  getCurrentStreak,
  getLongestStreak,
  generateFakeData,
};
