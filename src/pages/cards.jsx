import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DataTable } from "./components/editcards/table";
import { columns } from "./components/editcards/columns";
import { CardsBottomControls } from "./components/editcards/bottomControls";

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Chat } from "./components/editcards/chat";
import { LANGUAGES } from "@/constants/languages";

export function Cards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  const [data, setData] = useState([]);
  const [chatVisibility, setChatVisibility] = useState(false);

  //for the table selection
  const [rowSelection, setRowSelection] = useState({});
  const selectedIds = Object.keys(rowSelection);
  const hasSelection = selectedIds.length > 0;

  //langauge
  const [homeLanguage, setHomeLanguage] = useState("English");
  const [selectedLanguage, setSelectedLanguage] = useState("");

  const getDeckData = async (id) => {
    const deck = await window.api.selectDeck(id);
    //setting the data
    if (deck) {
      const matchedLanguage = LANGUAGES.find(
        (lang) => lang.code == deck.language,
      );
      setSelectedLanguage(matchedLanguage?.name ?? "unknown");
    }
  };

  const getCardData = async (id) => {
    const data = await window.api.getCardsFromDeck(id);
    if (data) {
      setData(data);
      console.log(data);
    } else {
      console.error("couldn't get cards", data);
    }
  };

  const createCard = async ({ id, word, translation, difficulty }) => {
    //manual creation only have difficulty one
    await window.api.createCard({
      deck_id: id,
      front: word,
      back: translation,
      difficulty: difficulty,
    });

    //update the table by getting data again
    await getCardData(id);
  };

  const handleProcessSelected = async () => {
    console.log("ids to process", selectedIds);
    await deleteCards(selectedIds);
    await getCardData(deckid);
    setRowSelection({});
  };

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Cards");
    }
    getCardData(deckid);
    getDeckData(deckid);
  }, []);

  //manual additions of card
  const addCard = async (newCard) => {
    console.log(newCard);

    try {
      await createCard({
        id: deckid,
        word: newCard.word,
        translation: newCard.translation,
        difficulty: 1,
      });
    } catch (error) {
      console.error("error creating card manually");
    }
  };

  const deleteCard = async (cardId) => {
    console.log("deleting card with id:", cardId);
    await window.api.deleteCard(cardId);
  };

  const deleteCards = async (cards) => {
    try {
      for (const cardId of cards) {
        await deleteCard(Number(cardId));
      }
    } catch (error) {
      console.error("error deleting cards");
    }
  };

  return (
    <ResizablePanelGroup orientation="horizontal">
      <ResizablePanel
        className="relative flex flex-col p-4"
        defaultSize="50%"
        minSize="50%"
      >
        <div className="min-h-0 flex-1 overflow-auto scroll-fade scrollbar-none">
          <div className="pb-20">
            <DataTable
              columns={columns}
              data={data}
              rowSelection={rowSelection}
              setRowSelection={setRowSelection}
            ></DataTable>
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-4 z-10">
          {hasSelection && (
            <div>
              <p>{selectedIds.length} selected</p>
              <button onClick={handleProcessSelected}>print selected</button>
            </div>
          )}
          <CardsBottomControls
            onAdd={addCard}
            chatVisibility={setChatVisibility}
            hasSelection={hasSelection}
          ></CardsBottomControls>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel
        className="relative flex flex-col p-4"
        defaultSize="50%"
        minSize="30%"
      >
        <Chat
          deckId={deckid}
          selectedLanguage={selectedLanguage}
          homeLanguage={homeLanguage}
        ></Chat>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
