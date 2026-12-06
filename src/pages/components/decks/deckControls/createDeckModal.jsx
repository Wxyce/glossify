import { useEffect, useState } from "react";

import { LanguageSelect } from "../../../../components/LanguageSelect";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export default function CreateDeckModal({ isOpen, onClose }) {
  const [selectedLanguage, setSelectedLanguage] = useState();
  const [nameFill, setNameFill] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    //clear old errors whenever the modal is reopened
    setErrors({});
  }, [isOpen]);

  if (!isOpen) return null;

  //the select can hand back the item or just its value, so handle both
  const languageCode = selectedLanguage?.code ?? selectedLanguage;

  const handleSubmit = (event) => {
    event.preventDefault();

    const newErrors = {};

    if (!nameFill.trim()) {
      newErrors.name = "Deck name is required.";
    }

    if (!languageCode) {
      newErrors.language = "Please select a language.";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      return;
    }

    onClose(nameFill.trim(), languageCode);
  };

  const handleNameChange = (event) => {
    setNameFill(event.target.value);

    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: undefined }));
    }
  };

  const handleSelectedLanguage = (value) => {
    setSelectedLanguage(value);

    if (errors.language) {
      setErrors((prev) => ({ ...prev, language: undefined }));
    }
  };

  return (
    <>
      <Dialog>
        <form onSubmit={handleSubmit} noValidate>
          <FieldSet>
            <FieldGroup>
              <Field data-invalid={errors.name ? true : undefined}>
                <FieldLabel htmlFor="deck-name">Deck Name</FieldLabel>
                <Input
                  id="deck-name"
                  value={nameFill}
                  onChange={handleNameChange}
                  placeholder="Name"
                  autoComplete="off"
                  required
                  aria-invalid={errors.name ? true : undefined}
                ></Input>
                <FieldError>{errors.name}</FieldError>
              </Field>
              <Field data-invalid={errors.language ? true : undefined}>
                <FieldLabel>Language</FieldLabel>
                <LanguageSelect
                  onChange={handleSelectedLanguage}
                  invalid={Boolean(errors.language)}
                  required
                />
                <FieldError>{errors.language}</FieldError>
              </Field>
              <Field orientation="horizontal">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onClose()}
                >
                  Cancel
                </Button>
                <Button type="submit">Create</Button>
              </Field>
            </FieldGroup>
          </FieldSet>
        </form>
      </Dialog>
    </>
  );
}
