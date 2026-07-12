import ollama from "ollama";

const model = "gemma3:4b";

export async function generateFlashCards(prompt, systemPrompt, cardCount) {
  console.log("i am ollama my prompt is:", prompt);
  console.log("my system prompt is", systemPrompt);
  
  const count = parseInt(cardCount, 10) || 2;
  
  try {
  const response = await ollama.chat({
      model,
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
                front: { type: "string" },
                back: { type: "string" },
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