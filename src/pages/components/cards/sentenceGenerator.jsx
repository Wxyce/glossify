import { parseJSON } from "ollama/src/utils.js";

export function SentenceGenerator({ selectedLang, word }) {
  const createSentence = async () => {
    try {
      const response = await window.api.handleSentenceGeneration({
        word: word,
        targetLang: selectedLang,
      });
      let content = response.data;

      console.log(content);
    } catch (error) {
      console.log("error generating sentence", error.message);
    }
  };

  return <button onClick={createSentence}>Generate Sentence</button>;
}
