import { useEffect, useState } from "react";

import { LanguageSelect } from "../../../components/LanguageSelect";
import { create } from "motion/react-m";

export default function CreateDeckModal({ isOpen, onClose }) {
  const [selectedLanguage, setSelectedLanguage] = useState();
  const [nameFill, setNameFill] = useState("");

  const isFilled = nameFill.trim() !== "";

  if (!isOpen) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!isFilled) {
      console.log("fill the choices");
      return;
    }
    onClose(nameFill, selectedLanguage);
  };

  useEffect(() => {
    window.api.getSelectedLanguage().then(setSelectedLanguage);
  }, []);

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
