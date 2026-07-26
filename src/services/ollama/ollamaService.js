import fs from "fs/promises";
import path from "path";
import ollama from "ollama";
import { app } from "electron";
import { fileURLToPath } from "url";

const model = "gemma3:4b";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getPromptPath(fileName) {
  return app.isPackaged
    ? path.join(process.resourcesPath, "prompts", fileName)
    : path.join(__dirname, "prompts", fileName);
}

export async function metaUserPrompt(userPrompt) {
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
            "You are a prompt rewriter. Your task is to rewrite the user's request into an optimized prompt for a language learning AI Assistance. ##Rules - Preserve the users intent - Remove ambiguity - Do NOT explain your changes - Do NOT include any headings, markdowns, XML, JSON, or code blocks - Add missing context when it can be reasonably inferred - Do not invent facts - Keep the rewritten prompt concise - Return only the optimized prompt",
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

export async function handleGenerateFlashcards({
  prompt,
  count,
  targetLang,
  homeLang,
  existingWords = [],
}) {
  const promptPath = getPromptPath("flashcard.txt");
  let systemPrompt = "Generate vocabulary based off users request.";

  try {
    systemPrompt = await fs.readFile(promptPath, "utf-8");
  } catch (error) {
    console.error("could not load flashcard file properly:", error);
  }

  const cardCount = parseInt(count, 10) || 2;
  const target = targetLang || "Spanish";
  const home = homeLang || "English";

  console.log("########### TARGET LANGUAGE IS:", target);

  //language locking the system prompt
  const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "front" field MUST be written entirely in ${target}. DO not use any english, pinyin, or phonetic guides here \n2. Every "back" field MUST be written in ${home}. It must be the direct translation of the "front" word \n3. You must out put exactly ${cardCount} flashcards.`;

  let userContent = `Generate ${cardCount} flashcards based on this topic: "${prompt}".`;

  const mUserPrompt = await metaUserPrompt(prompt);
  if (mUserPrompt.success) {
    userContent = mUserPrompt.data;
  }

  if (existingWords.length > 0) {
    userContent += `\nIMPORTANT: do not generate any of the following vocabulary: ${existingWords.join(", ")}.`;
  }
  userContent += `Strictly remember: "front" must be in ${target}, "back" must be in ${home}.`;

  console.log("****** system prompt: ", systemPrompt);
  console.log("****** user prompt: ", userContent);

  const response = await ollama.chat({
    model,
    options: {
      temperature: 0.4,
    },
    format: {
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
    },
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

export async function handleSceneGeneration({
  prompt,
  count,
  targetLang,
  homeLang,
  existingWords = [],
}) {
  try {
    const promptPath = getPromptPath("scene.txt");
    let systemPrompt = "Generate a movie-like script based off users request.";

    try {
      systemPrompt = await fs.readFile(promptPath, "utf-8");
    } catch (error) {
      console.error("could not load scene file properly:", error);
    }

    const dialogueCount = parseInt(count, 10) || 10;
    const target = targetLang || "Spanish";
    const home = homeLang || "English";

    console.log("########### TARGET LANGUAGE IS:", target);

    //language locking the system prompt
    const localizedSystemPrompt = `${systemPrompt} \n LANGUAGE LOCK RULES: \n1. Every "person1","person2" field MUST be written entirely in ${target}. DO not use any english, pinyin, or phonetic guides here.\n You must out put exactly ${dialogueCount} lines of dialogue.`;

    //base line user prompt.
    let userContent = prompt;

    // if the meta prompt is successful in generation we will use it otherwise we dont
    const mUserPrompt = await metaUserPrompt(prompt);
    if (mUserPrompt.success) {
      console.log("hey systempropt here: ", mUserPrompt);
      userContent = `Generate an approximately ${dialogueCount}-line dialogue based on this senario: "${mUserPrompt.data}".`;
    } else {
      userContent = `Generate an approximately ${dialogueCount}-line dialogue based on this senario: "${prompt}".`;
    }

    if (existingWords.length > 0) {
      userContent += `\nIMPORTANT: you must use these vocabulary words naturally. Do NOT force vocabulary that would make the conversation unnatural: ${existingWords.join(", ")}.`;
    }

    console.log("****** system prompt: ", systemPrompt);

    //generate the names
    const names = await ollama.chat({
      model,
      options: {
        temperature: 0.3,
      },
      format: {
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
                    description: "only the first persons name",
                  },
                  role: {
                    type: "string",
                    description: "the role the first person will play",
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
                    description: "only the first persons name",
                  },
                  role: {
                    type: "string",
                    description: "the role the first person will play",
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
      },
      messages: [
        {
          role: "system",
          content: `Generate ONLY the names and roles of people who will fit for the senario, it must be written in ${target}. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.`,
        },
        {
          role: "user",
          content: mUserPrompt.data,
        },
      ],
    });

    console.log("########################", names);

    const generatedNames =
      typeof names?.message?.content === "string"
        ? JSON.parse(names.message.content)
        : names?.message?.content;

    userContent += `IMPORTANT: include the names of the speakers, make sure they play their roles: [Name: ${generatedNames.names.person1.name}, role: ${generatedNames.names.person1.role}], [Name: ${generatedNames.names.person2.name}, role: ${generatedNames.names.person2.role}]`;

    console.log("****** user prompt: ", userContent);

    //generating the dialogue
    const response = await ollama.chat({
      model,
      options: {
        temperature: 0.7,
      },
      format: {
        type: "object",
        properties: {
          dialogue: {
            type: "array",
            minItems: 5,
            maxItems: dialogueCount,
            items: {
              type: "object",
              properties: {
                person1: {
                  type: "object",
                  properties: {
                    speaker: {
                      type: "string",
                      description: "ONLY the name of the first speaker",
                    },
                    text: {
                      type: "string",
                      description: `Only spoken dialogue written in ${target}. Do not include speaker names, labels, colons, or prefixes.`,
                    },
                  },
                  required: ["speaker", "text"],
                  additionalProperties: false,
                },
                person2: {
                  type: "object",
                  properties: {
                    speaker: {
                      type: "string",
                      description: "ONLY the name of the second speaker.",
                    },
                    text: {
                      type: "string",
                      description: `Only spoken dialogue written in ${target}. Do not include speaker names, labels, colons, or prefixes.`,
                    },
                  },
                  required: ["speaker", "text"],
                  additionalProperties: false,
                },
              },
              required: ["person1", "person2"],
              additionalProperties: false,
            },
          },
        },
        required: ["dialogue"],
        additionalProperties: false,
      },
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

    return { success: true, data: response };
  } catch (error) {
    return { success: false, data: error };
  }
}
