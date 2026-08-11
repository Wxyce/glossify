import { parseJSON } from "ollama/src/utils.js";

export function SentenceGenerator({ selectedLang, word, onGenerated }) {
  const createSentence = async () => {
    try {
      const response = await window.api.handleSentenceGeneration({
        word: word,
        targetLang: selectedLang,
      });
      const content = response.data?.message?.content;
      const cleaned = content.replace(/^```json|```$/g, "").trim();
      const parsed = JSON.parse(cleaned);
      console.log(parsed);
      onGenerated(parsed.sentences);
    } catch (error) {
      console.log("error generating sentence", error.message);
    }
  };

  return <button onClick={createSentence}>Generate Sentence</button>;
}
