const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  ollamaChat(payload) {
    return ipcRenderer.invoke("ollama:chat", payload);
  },
  transcribe: (audioBuffer, lang) => ipcRenderer.invoke("transcribe", audioBuffer, lang)
});
