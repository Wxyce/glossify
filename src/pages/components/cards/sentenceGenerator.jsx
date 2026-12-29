import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Captions } from "lucide-react";
import { useState } from "react";

function parseModelJson(content) {
  if (content && typeof content === "object") return content;
  if (typeof content !== "string") return null;
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

function getErrorDescription(error, fallback = "Please try again.") {
  if (typeof error === "string" && error.trim()) return error;
  if (error?.message) return String(error.message);
  return fallback;
}

export function SentenceGenerator({ selectedLang, word, onGenerated }) {
  const [generating, setGenerating] = useState(false);

  const createSentence = async () => {
    setGenerating(true);
    try {
      const response = await window.api.handleSentenceGeneration({
        word: word,
        targetLang: selectedLang,
      });

      //if its unsuccessful return and toast
      if (!response?.success) {
        console.error("sentence generation failed", response?.data);
        toast.add({
          title: "Error generating response. Try again.",
          description: getErrorDescription(response?.data),
          type: "error",
        });
        return;
      }

      const content = response.data?.message?.content;
      const parsed = parseModelJson(content);
      const sentence = parsed?.sentences;

      //check if shema is correct
      if (
        !sentence ||
        typeof sentence !== "object" ||
        typeof sentence.base !== "string" ||
        typeof sentence.translated !== "string"
      ) {
        toast.add({
          title: "Error parsing sentence.",
          description: "Could not parse AI sentence. Try again",
          type: "error",
        });
        return;
      }

      onGenerated(sentence);
    } catch (error) {
      console.log("error generating sentence", error.message);
      toast.add({
        title: "Error generating sentence.",
        description: getErrorDescription(error),
        type: "error",
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={createSentence}
      disabled={generating}
    >
      {generating ? <Spinner /> : <Captions />}
    </Button>
  );
}
