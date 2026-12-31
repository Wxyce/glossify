const { app, BrowserWindow, ipcMain, shell, nativeTheme } = require("electron");
const fs = require("fs").promises;
const path = require("path");
const { fileURLToPath } = require("node:url");
const ollama = require("ollama").default;
const ttsService = require("./electron/services/tts.js");
const settings = require("./electron/services/settings.js");
const db = require("./electron/services/database/database.js");
const stats = require("./electron/services/database/stats.js");
const ollamaService = require("./electron/services/ollama/ollamaService.js");
const wave2vecService = require("./electron/services/pronunciation/wav2vecService.cjs");

const isDev = process.env.NODE_ENV !== "production" && !app.isPackaged;
const DEV_APP_URL = "http://127.0.0.1:5173";
const APP_INDEX_PATH = path.resolve(__dirname, "dist", "index.html");

function isInternalAppUrl(value) {
  if (typeof value !== "string") return false;

  try {
    const url = new URL(value);

    if (isDev) {
      return url.origin === DEV_APP_URL;
    }

    if (url.protocol !== "file:") return false;

    const targetPath = path.resolve(fileURLToPath(url));

    return process.platform === "win32"
      ? targetPath.toLowerCase() === APP_INDEX_PATH.toLowerCase()
      : targetPath === APP_INDEX_PATH;
  } catch {
    return false;
  }
}

async function createWindow() {
  const savedInterfaceSize = settings.normalizeInterfaceSize(
    await settings.getInterfaceSize(),
  );

  const win = new BrowserWindow({
    width: 800,
    height: 600,
    resizable: true,
    maximizable: true,
    fullscreenable: false,
    autoHideMenuBar: true,
    frame: true,
    transparent: false,
    backgroundMaterial: "acrylic",
    titleBarStyle: "hidden",
    webPreferences: {
      webviewTag: false,
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
      zoomFactor: savedInterfaceSize,
    },
  });

  win.on("maximize", () => {
    win.webContents.send("window:maximized-changed", true);
  });

  win.on("unmaximize", () => {
    win.webContents.send("window:maximized-changed", false);
  });

  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));

  win.webContents.on("will-navigate", (event, url) => {
    if (isInternalAppUrl(url)) return;

    event.preventDefault();
    console.warn("blocked navigation to", url);
  });

  if (isDev) {
    await win.loadURL("http://127.0.0.1:5173");
    win.webContents.openDevTools();
  } else {
    await win.loadFile(path.join(__dirname, "dist", "index.html"));
  }
}

//themes
ipcMain.handle("theme:set", (_event, theme) => {
  if (["light", "dark", "system"].includes(theme)) {
    nativeTheme.themeSource = theme;
  }
  return nativeTheme.shouldUseDarkColors;
});

ipcMain.handle("openPronunciationSearch", async (_event, word) => {
  if (typeof word !== "string") return false;

  const queryWord = word.trim();
  if (!queryWord || queryWord.length > 200) return false;

  const query = `how to pronounce ${queryWord}`;
  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;

  await shell.openExternal(url);
  return true;
});

//titlebar
ipcMain.on("updateWindowTitle", (event, title) => {
  const webContents = event.sender;
  const win = BrowserWindow.fromWebContents(webContents);

  if (win) {
    //update native titlebar
    win.setTitle(title);
    webContents.send("titleUpdated", title);
  }
});

ipcMain.on("titleTypeUpdated", (event, titleType) => {
  const webContents = event.sender;
  const win = BrowserWindow.fromWebContents(webContents);

  if (win) {
    //update native titlebar
    webContents.send("titleTypeUpdated", titleType);
  }
});

//window controls
ipcMain.on("window:minimize", (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize();
});

ipcMain.on("window:toggle-maximize", (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;

  if (win.isMaximized()) {
    win.unmaximize();
  } else {
    win.maximize();
  }
});

ipcMain.on("window:close", (event) => {
  BrowserWindow.fromWebContents(event.sender)?.close();
});

//tts
ipcMain.handle("generateTTS", async (_event, tts) => {
  try {
    return await ttsService.generateTTS(tts.text, tts.langCode);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle("processPronunciation", async (_event, toGrade) => {
  try {
    const result = await wave2vecService.processPronunciation(
      toGrade.audioBuffer,
      toGrade.text,
      toGrade.langCode,
    );
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

//ollama

ipcMain.handle("getModels", async () => {
  try {
    const list = await ollama.list();
    console.log("installed models", list);
    return { success: true, list };
  } catch (error) {
    console.error("error fetching models:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("generateFlashCards", async (_event, flashcard) => {
  try {
    const output = await ollamaService.handleGenerateFlashcards(flashcard);
    return output;
  } catch (error) {
    console.error("error generating flashcards:", error);
    throw error;
  }
});

ipcMain.handle("handleQuickGeneratePrompt", async (_event, flashcard) => {
  try {
    const output = await ollamaService.handleQuickGeneratePrompt(flashcard);
    return output;
  } catch (error) {
    console.error("error quick generating prompt", error);
    throw error;
  }
});

ipcMain.handle("handleQuickGenerateFlashcards", async (_event, flashcard) => {
  try {
    const output = await ollamaService.handleQuickGenerateFlashcards(flashcard);
    return output;
  } catch (error) {
    console.error("error quick generating flashcards:", error);
    throw error;
  }
});

ipcMain.handle("handleSceneGeneration", async (_event, scene) => {
  try {
    const output = await ollamaService.handleSceneGeneration(scene);
    return output;
  } catch (error) {
    console.error("error generating scene:", error);
    throw error;
  }
});

ipcMain.handle("handleQuickSceneGeneration", async (_event, scene) => {
  try {
    const output = await ollamaService.handleQuickSceneGeneration(scene);
    return output;
  } catch (error) {
    console.error("error generating scene:", error);
    throw error;
  }
});

ipcMain.handle("handleSentenceGeneration", async (_event, sentence) => {
  try {
    const output = await ollamaService.handleSentenceGeneration(sentence);
    return output;
  } catch (error) {
    console.error("error generating sentences:", error);
    throw error;
  }
});

//settings ipc

ipcMain.handle("getSelectedModel", async () => {
  try {
    return await settings.getSelectedModel();
  } catch (error) {
    console.log("getting selecting model error: ", error);
    throw error;
  }
});

ipcMain.handle("saveSelectedModel", async (_event, selectedModel) => {
  try {
    return await settings.saveSelectedModel(selectedModel);
  } catch (error) {
    console.log("saving selected model error: ", error);
    throw error;
  }
});

ipcMain.handle("getTheme", async () => {
  try {
    return await settings.getTheme();
  } catch (error) {
    console.log("getting theme error:", error);
    throw error;
  }
});

ipcMain.handle("saveTheme", async (_event, theme) => {
  try {
    return await settings.saveTheme(theme);
  } catch (error) {
    console.log("saving theme error:", error);
    throw error;
  }
});

function setGlobalZoom(zoom) {
  const safeZoom = settings.normalizeInterfaceSize(zoom);

  BrowserWindow.getAllWindows().forEach((win) => {
    win.webContents.setZoomFactor(safeZoom);
  });
}

ipcMain.handle("getInterfaceSize", async () => {
  try {
    return await settings.getInterfaceSize();
  } catch (error) {
    console.log("getting interface size error", error);
    throw error;
  }
});

ipcMain.handle("saveInterfaceSize", async (_event, newSize) => {
  try {
    const validSize = settings.validateInterfaceSize(newSize);
    const savedSize = await settings.saveInterfaceSize(validSize);

    setGlobalZoom(savedSize);
    return savedSize;
  } catch (error) {
    console.log("saving interface size", error);
    throw error;
  }
});

ipcMain.handle("getOnboardingActive", async () => {
  try {
    return await settings.getOnboardingActive();
  } catch (error) {
    console.warn("getting onboarding activity error", error);
    throw error;
  }
});

ipcMain.handle("saveOnboardingActive", async (_event, activity) => {
  try {
    return await settings.saveOnboardingActive(activity);
  } catch (error) {
    console.log("saving on boarding error", error);
    throw error;
  }
});

ipcMain.handle("getOllamaVersion", async () => {
  try {
    return ollamaService.getOllamaVersion();
  } catch (error) {
    console.warn("error getting ollama version", error);
    throw error;
  }
});

//database
ipcMain.handle("getDecks", async () => {
  try {
    return await db.getDecks();
  } catch (error) {
    console.log("error loading decks: ", error);
    throw error;
  }
});

ipcMain.handle("updateDeckPosition", async (_event, updatedPositions) => {
  try {
    return await db.updateDeckPosition(updatedPositions);
  } catch (error) {
    console.log("error updating decks");
    throw error;
  }
});

ipcMain.handle("renameDeck", async (_event, deck) => {
  try {
    return await db.renameDeck({
      name: deck.name,
      deckId: deck.deckId,
    });
  } catch (error) {
    console.log("error renaming deck");
    throw error;
  }
});

ipcMain.handle("updateDeckStudyAmount", async (_event, deck) => {
  try {
    return await db.updateDeckStudyAmount({
      amount: deck.amount,
      deckId: deck.deckId,
    });
  } catch (error) {
    console.log("error updating deck study amount");
    throw error;
  }
});

ipcMain.handle("updateDeckStudyDates", async (_event, deck) => {
  try {
    return await db.updateDeckStudyDates({
      dates: deck.dates,
      deckId: deck.deckId,
    });
  } catch (error) {
    console.log("error updating deck study dates");
    throw error;
  }
});

ipcMain.handle("createDeck", async (_event, deck) => {
  try {
    return await db.createDeck({
      name: deck.name,
      language: deck.language,
      type: deck.type,
    });
  } catch (error) {
    console.warn("error creating deck: ", error);
    throw error;
  }
});

ipcMain.handle("updateDeck", async (_event, deck) => {
  try {
    return await db.updateDeck({
      name: deck.name,
      amount: deck.amount,
      studyDates: deck.studyDates,
      deckId: deck.id,
    });
  } catch (error) {
    console.warn("error updating deck: ", error);
    throw error;
  }
});

ipcMain.handle("deleteDeck", async (_event, id) => {
  try {
    return await db.deleteDeck(id);
  } catch (error) {
    console.warn("error deleting deck: ", error);
    throw error;
  }
});

ipcMain.handle("selectDeck", async (_event, id) => {
  try {
    return await db.selectDeck(id);
  } catch (error) {
    console.log(`error fetching deck of id ${id}: `, error);
    throw error;
  }
});

//card db ipc

ipcMain.handle("createCard", async (_event, card) => {
  try {
    return await db.createCard({
      deck_id: card.deck_id,
      front: card.front,
      back: card.back,
      difficulty: card.difficulty,
    });
  } catch (error) {
    console.log("error creating card: ", error);
    throw error;
  }
});

ipcMain.handle("createCards", async (_event, cards) => {
  try {
    return await db.createCards({ cards: cards.cards, deckId: cards.deckId });
  } catch (error) {
    console.warn("error creating multiple cards:", error);
    throw error;
  }
});

ipcMain.handle("deleteCard", async (_event, id) => {
  try {
    return await db.deleteCard(id);
  } catch (error) {
    console.log("error deleting card: ", error);
    throw error;
  }
});

ipcMain.handle("deleteCards", async (_event, ids) => {
  try {
    return await db.deleteCards(ids);
  } catch (error) {
    console.warn("error deleting cards: ", error);
    throw error;
  }
});

ipcMain.handle("updateCardStudy", async (_event, card_session) => {
  try {
    return await db.updateCardStudy({
      id: card_session.id,
      correct: card_session.correct,
    });
  } catch (error) {
    console.log("error updating card", error);
    throw error;
  }
});

ipcMain.handle("getCardsFromDeck", async (_event, deck_id) => {
  try {
    return await db.getCardsFromDeck(deck_id);
  } catch (error) {
    console.log(`Error when selecting cards from deck ${deck_id}: `, error);
    throw error;
  }
});

ipcMain.handle("getCardsFromLang", async (_event, language) => {
  try {
    return await db.getCardsFromLang(language);
  } catch (error) {
    console.log(`Error getting all ${language} cards: `, error);
    throw error;
  }
});

ipcMain.handle("getPersonalizedCards", async (_event, deck) => {
  try {
    return await db.getPersonalizedCards({ id: deck.id, amount: deck.amount });
  } catch (error) {
    console.log(`Error getting personalized deck`, error);
    throw error;
  }
});

//stats
ipcMain.handle("recordCardReview", async (_event, review) => {
  try {
    return await stats.recordCardReview({
      cardId: review.cardId,
      correct: review.correct,
      sessionId: review.sessionId ?? null,
      deckId: review.deckId,
      language: review.language,
    });
  } catch (error) {
    console.log(
      `Error recording card review for card ${review?.cardId}`,
      error,
    );
    throw error;
  }
});

ipcMain.handle("startSession", async (_event, session) => {
  try {
    return await stats.startSession({
      deckId: session.deckId,
      language: session.language,
    });
  } catch (error) {
    console.log(`Error starting session`, error);
    throw error;
  }
});

ipcMain.handle("recordPractice", async (_event, session) => {
  try {
    return await stats.recordPractice({
      sessionId: session.sessionId,
      correct: session.correct,
    });
  } catch (error) {
    console.log(
      `Error recording session for session: ${session.sessionId}`,
      error,
    );
    throw error;
  }
});

ipcMain.handle("endSession", async (_event, sessionId) => {
  try {
    return await stats.endSession({ sessionId: sessionId });
  } catch (error) {
    console.log(`Error ending session ${sessionId}`, error);
    throw error;
  }
});

ipcMain.handle("getSession", async (_event, sessionId) => {
  try {
    return await stats.getSession({ sessionId: sessionId });
  } catch (error) {
    console.log(`Error getting specific session with id ${sessionId}`, error);
    throw error;
  }
});

//keep in mind that the period is seconds for that amount of time
ipcMain.handle("getStudyStats", async (_event, period) => {
  try {
    return await stats.getStudyStats({ period: period });
  } catch (error) {
    console.log(`error fetching study stats for ${period}`, error);
    throw error;
  }
});

ipcMain.handle("getStudyStatsByLanguage", async (_event, study) => {
  try {
    return await stats.getStudyStatsByLanguage({
      period: study.period,
      language: study.language,
    });
  } catch (error) {
    console.log(
      `Error getting study stats from ${study.language} in period ${study.period}`,
      error,
    );
    throw error;
  }
});

//other app stuff

//scroll wheel click scrolling
app.commandLine.appendSwitch("enable-blink-features", "MiddleClickAutoscroll");

app.whenReady().then(async () => {
  try {
    //apply the saved theme before the window is created so it opens with the right colors
    const savedTheme = await settings.getTheme();
    if (["light", "dark", "system"].includes(savedTheme)) {
      nativeTheme.themeSource = savedTheme;
    }

    console.log(`[startup] initializing database...`);
    db.initDatabase();
    console.log(
      `[startup] database initialized: ${db.isDatabaseInitialized()}`,
    );
    console.log(`[startup] database path: ${db.getDatabaseFilePath()}`);
    console.log(
      `[startup] storage root: ${path.dirname(db.getDatabaseFilePath())}`,
    );
    console.log(
      `[startup] settings store: ${path.join(path.dirname(db.getDatabaseFilePath()), "settings.json")}`,
    );
    console.log(
      `[startup] environment: ${process.env.NODE_ENV || "undefined"}`,
    );

    return createWindow();
  } catch (error) {
    console.error("[startup] database initialization failed:", error);
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    if (!db.isDatabaseInitialized()) {
      db.initDatabase();
    }
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
