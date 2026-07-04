import { useEffect, useState } from "react";

import { LanguageSelect } from "../../../components/LanguageSelect";

export default function CreateDeckModal({ isOpen, onClose }) {
  const [selectedLanguage, setSelectedLanguage] = useState();
  const [nameFill, setNameFill] = useState("");

  const isFilled = nameFill.trim() !== "";

  useEffect(() => {
    if (!isOpen) return;

    window.api.getSelectedLanguage().then(setSelectedLanguage);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isFilled || !selectedLanguage) {
      console.log("fill the choices");
      return;
    }
    onClose(nameFill, selectedLanguage.code);
  };

  const handleSelectedLanguage = (value) => {
    setSelectedLanguage(value);
    window.api.saveSelectedLanguage(value);
  };

  return (
    <>
      <div>
        <input
          type="text"
          value={nameFill}
          onChange={(event) => setNameFill(event.target.value)}
          placeholder="deck name"
        ></input>
        <LanguageSelect
          selectedLanguage={selectedLanguage}
          onChange={handleSelectedLanguage}
        />
        <button disabled={!isFilled} onClick={handleSubmit}>
          Make deck
        </button>
        <button onClick={() => onClose()}>Cancel</button>
      </div>
    </>
  );
}
