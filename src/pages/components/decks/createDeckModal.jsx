import { useEffect, useState } from "react";

import { LanguageSelect } from "../../../components/LanguageSelect";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useDecksRefresh } from "./decksRefreshContext";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";

import { toast } from "@/components/ui/toast";

export default function CreateDeckModal() {
  const [open, setOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState();
  const [nameFill, setNameFill] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  //used to remount the uncontrolled select after a successful create
  const [formKey, setFormKey] = useState(0);

  const { refreshDecks } = useDecksRefresh();

  useEffect(() => {
    //clear old errors whenever the modal is reopened
    if (!open) return;
    setErrors({});
  }, [open]);

  //the select can hand back the item or just its value, so handle both
  const languageCode = selectedLanguage?.code ?? selectedLanguage;

  const handleOpenChange = (nextOpen) => {
    if (saving) return;
    setOpen(nextOpen);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    const newErrors = {};

    if (!nameFill.trim()) {
      newErrors.name = "Deck name is required.";
    }

    if (!languageCode) {
      newErrors.language = "Please select a language.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);

    try {
      await window.api.createDeck({
        name: nameFill.trim(),
        language: languageCode,
      });

      //let the deck grid know it should fetch the new deck
      refreshDecks();

      //reset the form so the next open starts blank
      setNameFill("");
      setSelectedLanguage(undefined);
      setErrors({});
      setFormKey((key) => key + 1);
      setOpen(false);

      //success toast
      toast.add({
        type: "success",
        description: `Successfully created ${nameFill.trim()}.`,
      });
    } catch (error) {
      toast.add({
        type: "error",
        description: "Error creating deck. Please try again.",
      });
      console.error("error creating deck", error);
      setErrors({
        save: "Could not create the deck. Please try again.",
      });
    } finally {
      setSaving(false);
    }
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="[-webkit-app-region:no-drag]"
            disabled={saving}
          >
            Create Deck
          </Button>
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Deck</DialogTitle>
          <DialogDescription>Create a new deck here.</DialogDescription>
        </DialogHeader>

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
                  key={formKey}
                  onChange={handleSelectedLanguage}
                  invalid={Boolean(errors.language)}
                  required
                />
                <FieldError>{errors.language}</FieldError>
              </Field>
            </FieldGroup>
          </FieldSet>

          <FieldError className="mt-4">{errors.save}</FieldError>

          <DialogFooter className="mt-6">
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={saving}>
                  Cancel
                </Button>
              }
            />
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
