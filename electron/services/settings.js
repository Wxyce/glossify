const { app } = require("electron");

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
  try {
    const storage = await getStorage();
    const selectedModel = storage.get("selected-model");

    return typeof selectedModel === "string" && selectedModel.trim()
      ? selectedModel
      : null;
  } catch (error) {
    console.log("getting selected model error:", error);
    return null;
  }
}

async function saveSelectedModel(selectedModel) {
  if (typeof selectedModel !== "string" || !selectedModel.trim()) {
    throw new Error("Invalid model selection.");
  }

  const storage = await getStorage();
  const trimmedModel = selectedModel.trim();
  storage.set("selected-model", trimmedModel);
  console.log("selected model saved: ", trimmedModel);
  return trimmedModel;
}

//theme selection

async function getTheme() {
  try {
    const storage = await getStorage();
    const theme = storage.get("theme");

    if (!theme) {
      return "system";
    }

    return theme;
  } catch (error) {
    console.log("error getting selected theme", error);
    return "system";
  }
}

async function saveTheme(theme) {
  const storage = await getStorage();
  storage.set("theme", theme);
  console.log("theme saved:", theme);
  return theme;
}

async function getInterfaceSize() {
  try {
    const storage = await getStorage();
    const interfaceSize = storage.get("interface-size");

    if (!interfaceSize) {
      return 1;
    }

    return interfaceSize;
  } catch (error) {
    console.log("error getting interface size", error);
    return 1;
  }
}

async function saveInterfaceSize(newSize) {
  const storage = await getStorage();
  storage.set("interface-size", newSize);
  console.log("interface size changed", newSize);
  return newSize;
}

module.exports = {
  getSelectedModel,
  saveSelectedModel,
  getTheme,
  saveTheme,
  getInterfaceSize,
  saveInterfaceSize,
};
