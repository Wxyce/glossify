import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { Plus } from "lucide-react";
import { useState } from "react";

export function CardsAddControls({ onAdd }) {
  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    //validation
    const newErrors = {};

    if (!word.trim()) {
      newErrors.word = "Missing word.";
    }

    if (!translation.trim()) {
      newErrors.translation = "Missing translation.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const added = await onAdd({ word, translation });

      if (added === false) return;

      //reset word on success
      setWord("");
      setTranslation("");
    } catch (error) {
      console.error("error adding card", error);
      toast.add({
        title: "Error adding card",
        description: error?.message ?? String(error),
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="w-full max-w-xl" onSubmit={handleSubmit}>
      <FieldGroup className="flex flex-row items-start justify-center gap-4">
        <Field className="relative flex-1 backdrop-blur-sm">
          {errors.word && (
            <FieldError className="absolute bottom-full left-2 mb-1">
              {errors.word}
            </FieldError>
          )}
          <Input
            name="word"
            placeholder="Word"
            value={word}
            onChange={(e) => setWord(e.target.value)}
          ></Input>
        </Field>
        <Field className="relative flex-1 backdrop-blur-sm">
          {errors.translation && (
            <FieldError className="absolute bottom-full left-2 mb-1">
              {errors.translation}
            </FieldError>
          )}
          <Input
            name="translation"
            placeholder="Translation"
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
          ></Input>
        </Field>
        <Button type="submit" size="icon" disabled={isSubmitting}>
          <Plus />
        </Button>
      </FieldGroup>
    </form>
  );
}
