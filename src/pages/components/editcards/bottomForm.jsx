import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import { useState } from "react";

export function CardsAddControls({ onAdd }) {
  const [word, setWord] = useState("");
  const [translation, setTranslation] = useState("");
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();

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
    onAdd({ word, translation });
    //reset the word and translation on add
    setWord("");
    setTranslation("");
  };

  return (
    <form className="w-full max-w-xl">
      <FieldGroup className="flex flex-row items-start justify-center gap-4">
        <Field className="relative flex-1 backdrop-blur-md">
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
        <Field className="relative flex-1 backdrop-blur-md">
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
        <Button size="icon" onClick={handleSubmit}>
          <Plus />
        </Button>
      </FieldGroup>
    </form>
  );
}
