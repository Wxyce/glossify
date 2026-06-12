import { useState } from "react";
import { generateFlashCards } from "../services/ollama.js";
import "./components/style.css";

import { Recording } from "./components/Recording.jsx";
import { LanguageSelect } from "./components/LanguageSelect.jsx";
import { Card } from "./components/card.jsx"

function App() {
  const [loading, setLoading] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("english");

  const handleClick = async () => {
    setLoading(true);

    try {
      const response = await generateFlashCards();
      const content = response?.message?.content;

      if (!content) {
        console.log("No response");
        return;
      }

      try {
        console.log(content);
      } catch {
        console.log(content);
      }
    } catch (error) {
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCurrentCard = (value) => {
    console.log(value);
  }

  return (
    <div className="app">
      <div>
        <p>Test app</p>
        <button id="testBtn" type="button" onClick={handleClick} disabled={loading}>
          {loading ? "Thinking..." : "Button"}
        </button>

        <LanguageSelect
          selectedLanguage={selectedLanguage}
          onChange={setSelectedLanguage}
        />

        <Recording selectedLanguage={selectedLanguage} />
      </div>

      <Card front="hello" back="bye" cardStep={handleCurrentCard}/>
    </div>
  );
}

export default App;
