const model = "gemma3:4b";

export async function generateFlashCards(prompt, systemPrompt) {
  console.log("i am ollama my prompt is:", prompt);
  return window.api.ollamaChat({
    model,
    format: {
      type: "object",
      properties: {
        flashcards: {
          type: "array",
          items: {
            type: "object",
            properties: {
              front: { type: "string" },
              back: { type: "string" }
            },
            required: ["front", "back"],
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
  });
}
