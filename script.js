const model = "gemma3:4b";

export async function askWhySkyBlue() {
  return window.api.ollamaChat({
    model,
    messages: [{ role: "user", content: "Why is the sky blue?" }]
  });
}
