const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const ollama = require("ollama").default;

const isDev = process.env.NODE_ENV !== "production";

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
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js")
    }
  });

  if (isDev) {
    await win.loadURL("http://127.0.0.1:5173");
    win.webContents.openDevTools();
  } else {
    await win.loadFile(path.join(__dirname, "dist", "index.html"));
  }
}

//ipc stuff 
ipcMain.handle("ollama:chat", async (_event, payload) => {
  return ollama.chat(payload);
});

app.whenReady().then(createWindow);

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
