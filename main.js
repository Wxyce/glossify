const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require('fs').promises;
const path = require("path");
const ollama = require("ollama").default;
const whisper = require("./src/services/whisper");
const settings = require("./src/services/settings.js");

const isDev = process.env.NODE_ENV !== "production" && !app.isPackaged;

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
    webPreferences: {
      webviewTag: true,

      contextIsolation: true,
      preload: path.join(__dirname, "preload.js")
    }
  });

  if (isDev) {
    await win.loadURL("http://127.0.0.1:5173");
    win.webContents.openDevTools();

    //loading react dev tools
    const { default: installExtension, REACT_DEVELOPER_TOOLS} = require('electron-devtools-installer');

    installExtension(REACT_DEVELOPER_TOOLS)
      .then((name) => console.log(`Added Extension: ${name}`))
      .catch((err) => console.log(`Error installing extension: ${err}`));
  } else {
    await win.loadFile(path.join(__dirname, "dist", "index.html"));
  }
}

//ipc stuff 
ipcMain.handle("ollama", async (_event, payload) => {
  return ollama.chat(payload);
});

ipcMain.handle("transcribe", async (event, arrayBuffer, lang) => {
  try {
    return await whisper.transcribe(arrayBuffer, lang);
  } catch (error) {
    console.error("Transcription error: ", error);
    throw error;
  }
})

ipcMain.handle("readFlashcardPrompt", async () => {
  try {
    const promptPath = app.isPackaged ? path.join(process.resourcesPath, "prompts", "flashcard.txt") : path.join(__dirname, "src", "prompts", "flashcard.txt");

    const data = await fs.readFile(promptPath, 'utf-8');
    return { success: true, data};
  } catch (error) {
    return { success: false, error: error.message };
  }
})

//settings ipc
ipcMain.handle("getSelectedLanguage", async () => {
  try {
    return await settings.getSelectedLanguage();
  } catch (error) {
    console.log("getting selecting lang error: ", error);
    throw error;
  }
})

ipcMain.handle("saveSelectedLanguage", async (_event, selectedLang) => {
  try {
    return await settings.saveSelectedLanguage(selectedLang);
  } catch (error) {
    console.log("saving selected lang error: ", error);
    throw error;
  }
})


//other app stuff
app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
