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

export function Cards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  const [data, setData] = useState([]);
  const [chatVisibility, setChatVisibility] = useState(false);

  const getData = async (id) => {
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
    await getData(id);
  };

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Cards");
    }
    getData(deckid);
  }, []);

  const addCard = (newCard) => {
    console.log(newCard);
    createCard({
      id: deckid,
      word: newCard.word,
      translation: newCard.translation,
      difficulty: 1,
    });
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
            <DataTable columns={columns} data={data}></DataTable>
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-2 z-10">
          <CardsBottomControls
            onAdd={addCard}
            chatVisibility={setChatVisibility}
          ></CardsBottomControls>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle />
      <ResizablePanel defaultSize="50%" minSize="30%">
        <Chat></Chat>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
