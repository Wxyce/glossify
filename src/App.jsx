import { useState } from "react";
import { askWhySkyBlue } from "../script.js";
import "../styles.css";

const model = "gemma3:4b";

function App() {
  const [output, setOutput] = useState("hello");
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    setOutput("Thinking...");

    try {
      const response = await askWhySkyBlue();
      setOutput(response?.message?.content || "No response");
    } catch (error) {
      setOutput(`Ollama error: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <p>Test app</p>
      <button id="testBtn" type="button" onClick={handleClick} disabled={loading}>
        {loading ? "Thinking..." : "Button"}
      </button>
      <h1 id="output">{output}</h1>
    </div>
  );
}

export default App;
