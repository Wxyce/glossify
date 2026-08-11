const { app } = require("electron");
const ollama = require("ollama").default;

let storagePromise;

async function getStorage() {
  if (!storagePromise) {
    storagePromise = import("electron-store").then(({ default: Store }) => {
      const storageRoot = app.getPath("userData");

      return new Store({
        name: "settings",
        projectName: "languagelearning",
        cwd: storageRoot,
      });
    });
  }

  return storagePromise;
}

// model selection

async function getSelectedModel() {
  const defaultModel = "unavaliable";
  try {
    const storage = await getStorage();
    const selectedModel = storage.get("selected-model") || defaultModel;

    if (selectedModel === defaultModel) {
      return defaultModel;
    }

    // test if the model exists before returning it
    const ollamaModels = await ollama.list();
    const exists = Array.isArray(ollamaModels?.models)
      ? ollamaModels.models.some((m) => m.name === selectedModel)
      : false;

    if (!exists) {
      storage.set("selected-model", defaultModel);
      return defaultModel;
    }

    return selectedModel;
  } catch (error) {
    console.log("getting selected model error:", error);
    return defaultModel;
  }
}

async function saveSelectedModel(selectedModel) {
  const storage = await getStorage();
  storage.set("selected-model", selectedModel);
  console.log("selected model saved: ", selectedModel);
  return selectedModel;
}

async function getStreak() {
  const defaultStreak = 1;
  try {
    const storage = await getStorage();
    const selectedStreak = storage.get("streak") || defaultStreak;

    if (selectedStreak === defaultStreak) {
      return defaultStreak;
    }

    return selectedStreak;
  } catch (error) {
    console.log("error getting streak", error);
    return defaultStreak;
  }
}

async function saveStreak(newStreak) {
  const storage = await getStorage();
  storage.set("streak", newStreak);
  console.log("streak saved as:", newStreak);
  return selectedStreak;
}

module.exports = {
  getSelectedModel,
  saveSelectedModel,
  getStreak,
  saveStreak,
};
