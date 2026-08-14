const database = require("./database.js");

const db = database.getDatabase();

//study session
async function startSession({ deckId, language }) {
  //inserts the row for the session in study_events.
}

async function recordPractice({ sessionId, correct }) {
  //updates that session id with the correct amount
}

async function endSession({ sessionId }) {
  //updates ended_at for the session of that id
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
