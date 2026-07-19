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
  if (existingWords.length > 0) {
    userContent += `\nIMPORTANT: do not generate any of the following vocabulary: ${existingWords.join(", ")}.`;
  }
  userContent += `Strictly remember: "front" must be in ${target}, "back" must be in ${home}.`;

  console.log("system prompt: ", systemPrompt);
  console.log("user prompt: ", userContent);

  const response = await ollama.chat({
    model,
    options: {
      temperature: 0.3,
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
        content: systemPrompt,
      },
      {
        role: "user",
        content: userContent,
      },
    ],
  });

  return response;
}
