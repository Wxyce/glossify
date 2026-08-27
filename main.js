const { app, BrowserWindow, ipcMain, shell } = require("electron");
const fs = require("fs").promises;
const path = require("path");
const ollama = require("ollama").default;
const whisper = require("./electron/services/whisper.js");
const ttsService = require("./electron/services/tts.js");
const settings = require("./electron/services/settings.js");
const db = require("./electron/services/database/database.js");
const ollamaService = require("./electron/services/ollama/ollamaService.js");
const wave2vecService = require("./electron/services/pronunciation/wav2vecService.cjs");
const {
  default: installExtension,
  REACT_DEVELOPER_TOOLS,
} = require("electron-devtools-installer");

const isDev = process.env.NODE_ENV !== "production" && !app.isPackaged;

async function installReactDevTools() {
  try {
    const name = await installExtension(REACT_DEVELOPER_TOOLS);
    console.log(`Added Extension: ${name}`);
  } catch (error) {
    console.log(`Error installing extension: ${error}`);
  }
}

async function createWindow() {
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
    titleBarOverlay: {
      color: "#2f324100",
      symbolColor: "#ffffff",
    },
    webPreferences: {
      webviewTag: true,
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  if (isDev) {
    await win.loadURL("http://127.0.0.1:5173");
    win.webContents.openDevTools();

    installReactDevTools();
  } else {
    await win.loadFile(path.join(__dirname, "dist", "index.html"));
  }
}

//opening websites
ipcMain.handle("openweb", (_event, url) => {
  shell.openExternal(url);
});
//transcriptions
ipcMain.handle("transcribe", async (event, arrayBuffer, lang) => {
  try {
    return await whisper.transcribe(arrayBuffer, lang);
  } catch (error) {
    console.error("Transcription error: ", error);
    throw error;
  }
});

ipcMain.handle(
  "checkPronounciation",
  async (_event, audioBuffer, targetWord, lang) => {
    try {
      const result = await whisper.checkPronounciation(
        audioBuffer,
        targetWord,
        lang,
      );
      return {
        success: true,
        result,
      };
    } catch (error) {
      console.error("error checking pronounciation", error);
      return { success: false, error: error.message };
    }
  },
);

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
ipcMain.handle("readFlashcardPrompt", async () => {
  try {
    const promptPath = app.isPackaged
      ? path.join(process.resourcesPath, "prompts", "flashcard.txt")
      : path.join(
          __dirname,
          "src",
          "services",
          "ollama",
          "prompts",
          "flashcard.txt",
        );

    const data = await fs.readFile(promptPath, "utf-8");
    return { success: true, data };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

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

ipcMain.handle("handleSceneGeneration", async (_event, scene) => {
  try {
    const output = await ollamaService.handleSceneGeneration(scene);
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

ipcMain.handle("createDeck", async (_event, deck) => {
  try {
    return await db.createDeck({
      name: deck.name,
      language: deck.language,
      type: deck.type,
    });
  } catch (error) {
    console.log("error creating deck: ", error);
    throw error;
  }
});

ipcMain.handle("deleteDeck", async (_event, id) => {
  try {
    return await db.deleteDeck(id);
  } catch (error) {
    console.log("error deleting deck: ", error);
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

ipcMain.handle("deleteCard", async (_event, id) => {
  try {
    return await db.deleteCard(id);
  } catch (error) {
    console.log("error deleting card: ", error);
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

//other app stuff
app.whenReady().then(() => {
  try {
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

    const test = db.getDatabase().prepare("SELECT * FROM decks").all();
    console.log(test);
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
