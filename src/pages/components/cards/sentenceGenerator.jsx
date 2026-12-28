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
        toast.add({
          title: "Error generating response. Try again.",
          type: "error",
        });
        return;
      }

      const content = response.data?.message?.content;
      const parsed = parseModelJson(content);
      console.log(parsed);
      onGenerated(parsed.sentences);
    } catch (error) {
      setGenerating(false);
      console.log("error generating sentence", error.message);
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
