import ollama from "ollama";

const model = "gemma3:4b";

export async function generateFlashCards({prompt, cardCount, targetLang, homeLang}) {
  console.log("i am ollama my prompt is:", prompt);
  
  const count = parseInt(cardCount, 10) || 2;
  const target = targetLang || "null";
  const home = homeLang || "English";

  let systemPrompt = "follow users instructions"

  if (typeof window !== "undefined" && window.api && window.api.readFlashcardPrompt) {
    try {
      const fetchSystemPrompt = await window.api.readFlashcardPrompt();
      if (fetchSystemPrompt.success) {
        systemPrompt = fetchSystemPrompt.data;
      }
    } catch (err) {
      console.error("Failed to read flashcard prompt via IPC:", err);
    }
  }

  console.log(systemPrompt);
  
  try {
  const response = await ollama.chat({
      model,
      options: {
        temperature: 0.1,
      },
      format: {
        type: "object",
        properties: {
          flashcards: {
            type: "array",
            minItems: count,
            maxItems: count,
            items: {
              type: "object",
              properties: {
                front: { 
                  type: "string",
                  description: `Exactly one word written in ${target}. Do NOT include any pinyin, romanization, phonetics, or pronounciation guides.`
                 },
                back: { 
                  type: "string", 
                  description: `Direct translation of the front word written in ${home}` },
                difficulty: {type: "integer", minimum: 1, maximum: 5},
              },
              required: ["front", "back", "difficulty"],
              additionalProperties: false
            }
          }
        },
        required: ["flashcards"],
        additionalProperties: false
      },
      messages: [
        {
          role: "system",
          content: systemPrompt
        },
        {
          role: "user",
          content: prompt
        }
      ]
    })

    return response;
  } catch(error) {
    console.error("ollama package failed for flash  cards.: ", error);
    throw error;
  } 
}
