import { useState } from "react";
import { askWhySkyBlue } from "../services/ollama.js";
import "../styles.css";

import { Recording } from "./components/Recording.jsx";
import { LanguageSelect } from "./components/LanguageSelect.jsx";

const model = "gemma3:4b";

function App() {
  const [output, setOutput] = useState("hello");
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("english");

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

      <LanguageSelect
        selectedLanguage={selectedLanguage}
        onChange={setSelectedLanguage}
      />
      <Recording selectedLanguage={selectedLanguage} />
    </div>
  );
}

export default App;
