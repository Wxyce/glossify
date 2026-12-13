const fs = require("fs/promises");
const path = require("path");
const ollama = require("ollama").default;
const { app } = require("electron");
const { getSelectedModel } = require("../settings");

let model = "gemma3:4b";

const DEFAULT_HOME_LANG = "English";
const DEFAULT_TARGET_LANG = "Spanish";
const MIN_SCENE_LINES = 2;
const MAX_SCENE_LINES = 20;
const SCENE_TOKENS_PER_LINE = 2200;

//fetching model from electron store
async function fetchModel() {
  const selected_model = await getSelectedModel();
  model = selected_model || "gemma3:4b";
  console.log("the model is", model);
}

function clampNumber(value, min, max, fallback) {
  const parsed = parseInt(value, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

//helpers
function getPromptPath(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "prompts", fileName)
    : path.join(__dirname, "prompts", fileName);
}

async function loadSystemPrompt(name, fallback) {
  const promptPath = getPromptPath(name);
  try {
    return await fs.readFile(promptPath, "utf-8");
  } catch (error) {
    console.error(`could not load system prompt (${name}):`, error);
    return fallback;
  }
}

function parseJson(content) {
  console.log("##### im the parse json function: ", content);
  if (typeof content === "object" && content !== null) return content;
  try {
    return JSON.parse(content);
  } catch (error) {
    return null;
  }
}

//schemas
const FLASHCARD_SCHEMA = (cardCount, target, home) => ({
  type: "object",
  properties: {
    flashcards: {
      type: "array",
      minItems: cardCount,
      maxItems: cardCount,
      items: {
        type: "object",
        properties: {
          front: {
            type: "string",
            description: `Exactly one word written in ${target}. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.`,
          },
          back: {
            type: "string",
            description: `Direct translation of the front word written in ${home}`,
          },
          difficulty: { type: "integer", minimum: 1, maximum: 5 },
        },
        required: ["front", "back", "difficulty"],
        additionalProperties: false,
      },
    },
  },
  required: ["flashcards"],
  additionalProperties: false,
});

const NAME_SCHEMA = {
  type: "object",
  properties: {
    names: {
      type: "object",
      properties: {
        person1: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description:
                "only the first persons name. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.",
            },
            role: {
              type: "string",
              description:
                "the role the first person will play. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.",
            },
          },
          required: ["name", "role"],
          additionalProperties: false,
        },
        person2: {
          type: "object",
          properties: {
            name: {
              type: "string",
              description:
                "only the first persons name. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.",
            },
            role: {
              type: "string",
              description:
                "the role the first person will play. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.",
            },
          },
          required: ["name", "role"],
          additionalProperties: false,
        },
      },
      required: ["person1", "person2"],
      additionalProperties: false,
    },
  },
  required: ["names"],
  additionalProperties: false,
};

const SCENE_SCHEMA = (dialogueCount, target, home) => ({
  type: "object",
  properties: {
    dialogue: {
      type: "array",
      minItems: dialogueCount,
      maxItems: dialogueCount,
      items: {
        type: "object",
        properties: {
          speaker: {
            type: "string",
            description: "ONLY the name of the speaker",
          },
          text: {
            type: "string",
            description: `Only spoken dialogue written in ${target}. Do not include speaker names, labels, colons, or prefixes.`,
          },
          translation: {
            type: "string",
            description: `ONLY the translation of the dialogue written in ${home}. Do not include speaker names, labels, colons, or prefixes.`,
          },
        },
        required: ["speaker", "text", "translation"],
        additionalProperties: false,
      },
    },
  },
  required: ["dialogue"],
  additionalProperties: false,
});

const SCENTENCE_SCHEMA = (target, home, word) => ({
  type: "object",
  properties: {
    sentences: {
      type: "object",
      properties: {
        base: {
          type: "string",
          description: `sentence in ${target}, it MUST include the word "${word}"`,
        },
        translated: {
          type: "string",
          description: `translation of the "base" sentence in ${home}`,
        },
      },
      required: ["base", "translated"],
      additionalProperties: false,
    },
  },
  required: ["sentences"],
  additionalProperties: false,
});

async function metaUserPrompt(userPrompt) {
  console.log("metaUserPrompt called:", userPrompt);

  try {
    const response = await ollama.chat({
      model,
      options: {
        temperature: 0.2,
      },
      messages: [
        {
          role: "system",
          content:
            "You are a prompt rewriter. Your task is to rewrite the user's request into an optimized prompt for a language learning AI Assistance. ##Rules - Preserve the user's core intent. - Clarify ambiguous phrasing and add necessary structural context. - Do NOT invent details, add specific named entities (e.g., specific places, people, or proper nouns), or inject arbitrary content examples. - Keep the final prompt concise, generalized, and focused purely on the requested task. -Output ONLY the rewritten prompt. - Do NOT include explanations, headings, markdown formatting, XML, JSON, or code blocks in your output.",
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
    });

    return { success: true, data: response.message.content };
  } catch (error) {
    return { success: false, data: error };
  }
}

//generate theme for the words
async function themeGeneration(words) {
  await fetchModel();

  console.log("theme generator called:", words);

  try {
    const response = await ollama.chat({
      model,
      options: {
        temperature: 0.8,
      },
      messages: [
        {
          role: "system",
          content:
            "You are to generate a theme based off the words provided by the user, it MUST be specific to the words provided.",
        },
        {
          role: "user",
          content:
            words?.trim().length > 0
              ? words
              : "Generate a broad beginner-friendly vocabulary theme.",
        },
      ],
    });

    return { success: true, data: response.message.content };
  } catch (error) {
    return { success: false, data: error };
  }
}

async function handleGenerateFlashcards({
  prompt,
  count,
  targetLang = DEFAULT_TARGET_LANG,
  homeLang = DEFAULT_HOME_LANG,
  existingWords = [],
}) {
  await fetchModel();

  const cardCount = parseInt(count, 10) || 2;

  const systemPrompt = await loadSystemPrompt(
    "flashcard.txt",
    "Generate vocabulary based off users request.",
  );

  const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "front" field MUST be written entirely in ${targetLang}. DO not use any english, pinyin, or phonetic guides here \n2. Every "back" field MUST be written in ${homeLang}. It must be the direct translation of the "front" word \n3. You must out put exactly ${cardCount} flashcards.`;

  console.log("########### TARGET LANGUAGE IS:", targetLang);

  //language locking the system prompt

  let userContent = `Generate ${cardCount} flashcards based on this topic: "${prompt}" in ${targetLang}`;
  const mUserPrompt = await metaUserPrompt(prompt);
  userContent = mUserPrompt.success ? mUserPrompt.data : userContent;

  if (existingWords.length > 0) {
    userContent += `\nIMPORTANT: do not generate any of the following vocabulary: ${existingWords.join(", ")}.`;
  }
  userContent += `Strictly remember: "front" must be in ${targetLang}, "back" must be in ${homeLang}.`;

  console.log("****** system prompt: ", systemPrompt);
  console.log("****** user prompt: ", userContent);

  const response = await ollama.chat({
    model,
    options: {
      temperature: 0.4,
    },
    format: FLASHCARD_SCHEMA(cardCount, targetLang, homeLang),
    messages: [
      {
        role: "system",
        content: localizedSystemPrompt,
      },
      {
        role: "user",
        content: userContent,
      },
    ],
  });

  return response;
}

async function handleQuickGeneratePrompt({ existingWords = [] } = {}) {
  const words = existingWords.join(", ");
  const userContent = `Generate flashcards based on vocabulary related to the existing deck. Vocabulary = ${words}`;

  try {
    const theme = await themeGeneration(words);
    //if the theme generation was successful use the theme, otherwise fall back to the deck words
    const themeText = theme.success ? String(theme.data || "") : words;

    const mUserPrompt = await metaUserPrompt(
      `Generate flashcards based off the theme: ${themeText || "a general beginner-friendly vocabulary theme"}`,
    );

    return mUserPrompt.success ? mUserPrompt.data : userContent;
  } catch (error) {
    console.error("handleQuickGeneratePrompt failed:", error);
    return userContent;
  }
}

async function handleQuickGenerateFlashcards({
  count,
  targetLang = DEFAULT_TARGET_LANG,
  homeLang = DEFAULT_HOME_LANG,
  existingWords = [],
  quickPrompt,
}) {
  await fetchModel();

  const cardCount = parseInt(count, 10) || 2;

  const systemPrompt = await loadSystemPrompt(
    "flashcard.txt",
    "Generate vocabulary based off users request.",
  );

  const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "front" field MUST be written entirely in ${targetLang}. DO not use any english, pinyin, or phonetic guides here \n2. Every "back" field MUST be written in ${homeLang}. It must be the direct translation of the "front" word \n3. You must out put exactly ${cardCount} flashcards.`;

  console.log("########### TARGET LANGUAGE IS:", targetLang);

  //language locking the system prompt

  const quickPromptText =
    typeof quickPrompt === "string"
      ? quickPrompt
      : quickPrompt?.data || quickPrompt?.message?.content || "";

  let userContent =
    quickPromptText ||
    `Generate flashcards based on vocabulary related to the existing deck. Vocabulary = ${existingWords.join(", ")}`;

  if (existingWords.length > 0) {
    userContent += `\nIMPORTANT: do not generate any of the following vocabulary: ${existingWords.join(", ")}.`;
  }
  userContent += `Strictly remember: "front" must be in ${targetLang}, "back" must be in ${homeLang}.`;

  console.log("****** system prompt: ", systemPrompt);
  console.log("****** user prompt: ", userContent);

  const response = await ollama.chat({
    model,
    options: {
      temperature: 0.4,
    },
    format: FLASHCARD_SCHEMA(cardCount, targetLang, homeLang),
    messages: [
      {
        role: "system",
        content: localizedSystemPrompt,
      },
      {
        role: "user",
        content: userContent,
      },
    ],
  });

  return response;
}

async function handleSceneGeneration({
  prompt,
  count,
  targetLang = DEFAULT_TARGET_LANG,
  homeLang = DEFAULT_HOME_LANG,
  existingWords = [],
}) {
  await fetchModel();

  try {
    const dialogueCount = clampNumber(
      count,
      MIN_SCENE_LINES,
      MAX_SCENE_LINES,
      10,
    );
    const maxPredictionTokens = Math.max(
      256,
      dialogueCount * SCENE_TOKENS_PER_LINE,
    );

    const systemPrompt = await loadSystemPrompt(
      "scene.txt",
      "Generate a movie-like script based off users request.",
    );

    //language locking the system prompt
    const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "speaker" and every "text" field MUST be written entirely in ${targetLang}. Do not use any english, pinyin, romanization, or phonetic guides here. \n2. Every "translation" field MUST be written entirely in ${homeLang} and must directly translate the "text" field. \n3. You must output exactly ${dialogueCount} lines of dialogue.`;

    // if the meta prompt is successful in generation we will use it otherwise we dont
    // adding the language to the prompt to prevent the model guessing language
    // adding a direct reference to scene to prevent any other generation system than scene
    const mUserPrompt = await metaUserPrompt(
      `A scene with: ${prompt} LANGUAGE LOCK: ${targetLang}`,
    );
    const optimizedPrompt = mUserPrompt.success ? mUserPrompt.data : prompt;
    let userContent = `Generate an approximately ${dialogueCount}-line dialogue based on this scenario: "${optimizedPrompt}".`;

    if (existingWords.length > 0) {
      userContent += `\nIMPORTANT: you must use these vocabulary words naturally. Do NOT force vocabulary that would make the conversation unnatural: ${existingWords.join(", ")}.`;
    }

    console.log("########### TARGET LANGUAGE IS:", targetLang);
    console.log("****** system prompt: ", systemPrompt);

    //generate the names
    const names = await ollama.chat({
      model,
      options: {
        temperature: 0.3,
      },
      format: NAME_SCHEMA,
      messages: [
        {
          role: "system",
          content: `Generate ONLY the names and roles of people who will fit for the senario, it must be written in ${targetLang}. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.`,
        },
        {
          role: "user",
          content: optimizedPrompt,
        },
      ],
    });

    console.log("########################", names);

    const parsedNames = parseJson(names?.message?.content);
    console.log(parsedNames);
    const person1 = parsedNames?.names?.person1;
    const person2 = parsedNames?.names?.person2;
    if (person1?.name && person2?.name) {
      userContent += `IMPORTANT: include the names of the speakers, make sure they play their roles: [Name: ${person1.name}, role: ${person1.role || ""}], [Name: ${person2.name}, role: ${person2.role || ""}]`;
    }

    console.log("****** user prompt: ", userContent);

    //generating the dialogue
    const response = await ollama.chat({
      model,
      options: {
        temperature: 1.0,
        num_ctx: 4096,
        num_predict: maxPredictionTokens,
      },
      format: SCENE_SCHEMA(dialogueCount, targetLang, homeLang),
      messages: [
        {
          role: "system",
          content: localizedSystemPrompt,
        },
        {
          role: "user",
          content: userContent,
        },
      ],
    });

    console.log(response.done_reason);

    return { success: true, data: response };
  } catch (error) {
    return { success: false, data: error };
  }
}

async function handleQuickSceneGeneration({
  count,
  targetLang = DEFAULT_TARGET_LANG,
  homeLang = DEFAULT_HOME_LANG,
  existingWords = [],
}) {
  await fetchModel();

  try {
    const dialogueCount = clampNumber(
      count,
      MIN_SCENE_LINES,
      MAX_SCENE_LINES,
      10,
    );
    const maxPredictionTokens = Math.max(
      256,
      dialogueCount * SCENE_TOKENS_PER_LINE,
    );

    const systemPrompt = await loadSystemPrompt(
      "scene.txt",
      "Generate a movie-like script based off users request.",
    );

    //language locking the system prompt
    const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "speaker" and every "text" field MUST be written entirely in ${targetLang}. Do not use any english, pinyin, romanization, or phonetic guides here. \n2. Every "translation" field MUST be written entirely in ${homeLang} and must directly translate the "text" field. \n3. You must output exactly ${dialogueCount} lines of dialogue.`;

    // if the meta prompt is successful in generation we will use it otherwise we dont
    // adding the language to the prompt to prevent the model guessing language
    // adding a direct reference to scene to prevent any other generation system than scene
    const theme = await themeGeneration(existingWords.join(", "));
    //if the theme generation was successful use the theme, otherwise fall back to the deck words
    const themeText = theme.success
      ? String(theme.data || "")
      : existingWords.join(", ");
    const sceneTheme = themeText || "a general everyday conversation";

    const mUserPrompt = await metaUserPrompt(
      `Generate a scene based off the theme: ${sceneTheme} LANGUAGE LOCK: ${targetLang}`,
    );

    const optimizedPrompt = mUserPrompt.success ? mUserPrompt.data : sceneTheme;
    let userContent = `Generate an approximately ${dialogueCount}-line dialogue based on this scenario: "${optimizedPrompt}".`;

    if (existingWords.length > 0) {
      userContent += `\nIMPORTANT: you must use these vocabulary words naturally. Do NOT force vocabulary that would make the conversation unnatural: ${existingWords.join(", ")}.`;
    }

    console.log("########### TARGET LANGUAGE IS:", targetLang);
    console.log("****** system prompt: ", systemPrompt);

    //generate the names
    const names = await ollama.chat({
      model,
      options: {
        temperature: 0.3,
      },
      format: NAME_SCHEMA,
      messages: [
        {
          role: "system",
          content: `Generate ONLY the names and roles of people who will fit for the senario, it must be written in ${targetLang}. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.`,
        },
        {
          role: "user",
          content: optimizedPrompt,
        },
      ],
    });

    console.log("########################", names);

    const parsedNames = parseJson(names?.message?.content);
    console.log(parsedNames);
    const person1 = parsedNames?.names?.person1;
    const person2 = parsedNames?.names?.person2;
    if (person1?.name && person2?.name) {
      userContent += `IMPORTANT: include the names of the speakers, make sure they play their roles: [Name: ${person1.name}, role: ${person1.role || ""}], [Name: ${person2.name}, role: ${person2.role || ""}]`;
    }

    console.log("****** user prompt: ", userContent);

    //generating the dialogue
    const response = await ollama.chat({
      model,
      options: {
        temperature: 1.0,
        num_ctx: 4096,
        num_predict: maxPredictionTokens,
      },
      format: SCENE_SCHEMA(dialogueCount, targetLang, homeLang),
      messages: [
        {
          role: "system",
          content: localizedSystemPrompt,
        },
        {
          role: "user",
          content: userContent,
        },
      ],
    });

    console.log(response.done_reason);

    return { success: true, data: response };
  } catch (error) {
    return { success: false, data: error };
  }
}

async function handleSentenceGeneration({
  word,
  targetLang = DEFAULT_TARGET_LANG,
  homeLang = DEFAULT_HOME_LANG,
}) {
  await fetchModel();

  try {
    //be sure to include a way to tell it to use a  certain word
    const systemPrompt = await loadSystemPrompt(
      "sentence.txt",
      "generate a sentence using the word the user has  provided",
    );

    //language locking the system prompt
    const localizedSystemPrompt = `${systemPrompt} \n   LANGUAGE LOCK RULES: \n1. Every "base" field MUST be  written entirely in ${targetLang}. DO not use any  english, pinyin, or phonetic guides here.\n 2. Every "translated" field MUST be written entirely in ${homeLang}.`;

    // if the meta prompt is successful in generation we  will use it otherwise we dont
    const prompt = `Generate a sentence in ${targetLang}  that MUST include the word: ${word}`;
    const mUserPrompt = await metaUserPrompt(prompt);
    const optimizedPrompt = mUserPrompt.success ? mUserPrompt.data : prompt;

    console.log(optimizedPrompt);
    console.log(localizedSystemPrompt);

    const sentences = await ollama.chat({
      model,
      options: {
        temperature: 0.4,
      },
      format: SCENTENCE_SCHEMA(targetLang, homeLang, word),
      messages: [
        {
          role: "system",
          content: localizedSystemPrompt,
        },
        {
          role: "user",
          content: optimizedPrompt,
        },
      ],
    });
    console.log(sentences);
    return { success: true, data: sentences };
  } catch (error) {
    return { success: false, data: error };
  }
}

module.exports = {
  metaUserPrompt,
  handleGenerateFlashcards,
  handleQuickGeneratePrompt,
  handleQuickGenerateFlashcards,
  handleSceneGeneration,
  handleQuickSceneGeneration,
  handleSentenceGeneration,
};
