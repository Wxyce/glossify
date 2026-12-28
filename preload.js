const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  transcribe: (audioBuffer, lang) =>
    ipcRenderer.invoke("transcribe", audioBuffer, lang),
  checkPronounciation: (audioBuffer, targetWord, lang) =>
    ipcRenderer.invoke("checkPronounciation", audioBuffer, targetWord, lang),

  //global theme
  setTheme: (theme) => ipcRenderer.invoke("theme:set", theme),

  //titlebar
  updateTitle: (title) => ipcRenderer.send("updateWindowTitle", title),
  onTitleChanged: (callback) =>
    ipcRenderer.on("titleUpdated", (_event, title) => callback(title)),
  updateTitleType: (titleType) =>
    ipcRenderer.send("titleTypeUpdated", titleType),
  onTitleTypeChanged: (callback) =>
    ipcRenderer.on("titleTypeUpdated", (_event, titleType) =>
      callback(titleType),
    ),

  //window controls
  minimizeWindow: () => ipcRenderer.send("window:minimize"),
  toggleMaximizeWindow: () => ipcRenderer.send("window:toggle-maximize"),
  closeWindow: () => ipcRenderer.send("window:close"),
  onMaximizedChanged: (callback) => {
    const listener = (_event, isMaximized) => callback(isMaximized);
    ipcRenderer.on("window:maximized-changed", listener);
    return () =>
      ipcRenderer.removeListener("window:maximized-changed", listener);
  },

  //tts
  generateTTS: (tts) => ipcRenderer.invoke("generateTTS", tts),
  processPronunciation: (toGrade) =>
    ipcRenderer.invoke("processPronunciation", toGrade),

  //#ollama
  //getting model
  getModels: () => ipcRenderer.invoke("getModels"),
  //generating
  generateFlashCards: (flashcard) =>
    ipcRenderer.invoke("generateFlashCards", flashcard),
  handleQuickGeneratePrompt: (flashcard) =>
    ipcRenderer.invoke("handleQuickGeneratePrompt", flashcard),
  handleQuickGenerateFlashcards: (flashcard) =>
    ipcRenderer.invoke("handleQuickGenerateFlashcards", flashcard),
  handleSceneGeneration: (scene) =>
    ipcRenderer.invoke("handleSceneGeneration", scene),
  handleQuickSceneGeneration: (scene) =>
    ipcRenderer.invoke("handleQuickSceneGeneration", scene),
  handleSentenceGeneration: (sentence) =>
    ipcRenderer.invoke("handleSentenceGeneration", sentence),

  //settings
  getSelectedModel: () => ipcRenderer.invoke("getSelectedModel"),
  saveSelectedModel: (selectedModel) =>
    ipcRenderer.invoke("saveSelectedModel", selectedModel),
  getTheme: () => ipcRenderer.invoke("getTheme"),
  saveTheme: (theme) => ipcRenderer.invoke("saveTheme", theme),
  getInterfaceSize: () => ipcRenderer.invoke("getInterfaceSize"),
  saveInterfaceSize: (newSize) =>
    ipcRenderer.invoke("saveInterfaceSize", newSize),

  //database
  getDecks: () => ipcRenderer.invoke("getDecks"),
  updateDeckPosition: (updatedPositions) =>
    ipcRenderer.invoke("updateDeckPosition", updatedPositions),
  renameDeck: (deck) => ipcRenderer.invoke("renameDeck", deck),
  updateDeckStudyAmount: (deck) =>
    ipcRenderer.invoke("updateDeckStudyAmount", deck),
  updateDeckStudyDates: (deck) =>
    ipcRenderer.invoke("updateDeckStudyDates", deck),
  createDeck: (deck) => ipcRenderer.invoke("createDeck", deck),
  updateDeck: (deck) => ipcRenderer.invoke("updateDeck", deck),
  deleteDeck: (deck) => ipcRenderer.invoke("deleteDeck", deck),
  selectDeck: (id) => ipcRenderer.invoke("selectDeck", id),

  createCard: (card) => ipcRenderer.invoke("createCard", card),
  createCards: (cards) => ipcRenderer.invoke("createCards", cards),
  deleteCard: (id) => ipcRenderer.invoke("deleteCard", id),
  deleteCards: (ids) => ipcRenderer.invoke("deleteCards", ids),
  updateCardStudy: (card_session) =>
    ipcRenderer.invoke("updateCardStudy", card_session),
  getCardsFromDeck: (deck_id) =>
    ipcRenderer.invoke("getCardsFromDeck", deck_id),
  getCardsFromLang: (language) =>
    ipcRenderer.invoke("getCardsFromLang", language),
  getPersonalizedCards: (deck) =>
    ipcRenderer.invoke("getPersonalizedCards", deck),

  //stats
  startSession: (session) => ipcRenderer.invoke("startSession", session),
  recordPractice: (session) => ipcRenderer.invoke("recordPractice", session),
  endSession: (sessionId) => ipcRenderer.invoke("endSession", sessionId),
  getSession: (sessionId) => ipcRenderer.invoke("getSession", sessionId),
  getStudyStats: (period) => ipcRenderer.invoke("getStudyStats", period),
  getStudyStatsByLanguage: (study) =>
    ipcRenderer.invoke("getStudyStatsByLanguage", study),
  generateFakeData: () => ipcRenderer.invoke("generateFakeData"),
  //web
  openweb: (url) => ipcRenderer.invoke("openweb", url),
});
