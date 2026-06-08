const model = "gemma3:4b";
const button = document.getElementById("testBtn");
const output = document.getElementById("output");

button.addEventListener("click", async () => {
  output.textContent = "Thinking...";

  try {
    const response = await window.api.ollamaChat({
      model,
      messages: [{ role: "user", content: "Why is the sky blue?" }]
    });

    output.textContent = response.message.content;
  } catch (error) {
    output.textContent = `Ollama error: ${error.message}`;
    console.error(error);
  }
});
