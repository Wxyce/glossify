import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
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
import { toast } from "@/components/ui/toast";
import { useDeckTransfer } from "./components/editcards/deckTransferContext";

export function Cards() {
  const { deckid } = useParams();
  const { setActiveId, revision } = useDeckTransfer();

  const [data, setData] = useState([]);
  const [chatVisibility, setChatVisibility] = useState(false);
  const [animatingChat, setAnimatingChat] = useState(false);
  const chatPanelRef = useRef(null);
  const chatAnimationTimeout = useRef(null);

  //for the table selection
  const [rowSelection, setRowSelection] = useState({});
  const selectedIds = Object.keys(rowSelection);
  const hasSelection = selectedIds.length > 0;

  //langauge
  const [homeLanguage] = useState("English");
  const [selectedLanguage, setSelectedLanguage] = useState(null);

  const getDeckData = async (id, isStale = () => false) => {
    const deck = await window.api.selectDeck(id);

    if (isStale()) return;

    //setting the data
    if (!deck) {
      setSelectedLanguage(null);
      return;
    }

    const matchedLanguage = LANGUAGES.find(
      (lang) => lang.code == deck.language,
    );
    setSelectedLanguage(matchedLanguage?.name ?? null);
  };

  const getCardData = async (id, isStale = () => false) => {
    let data;

    try {
      data = await window.api.getCardsFromDeck(id);
    } catch (error) {
      if (isStale()) return;

      console.error("couldn't get cards", error);
      toast.add({
        title: "Could not load card data",
        description: error?.message ?? String(error),
        type: "error",
      });
    }

    //deck changed or component unmounted while waiting
    if (isStale()) return;

    if (data) {
      setData(data);
      console.log(data);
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
    if (!hasSelection) return;

    try {
      await window.api.deleteCards(selectedIds);

      setRowSelection({});
    } catch (error) {
      console.warn(error);
      toast.add({
        title: "Error deleting cards.",
        description: error?.message ?? String(error),
        type: "error",
      });
    } finally {
      await getCardData(deckid);
    }
  };

  const handleCancelSelection = () => {
    setRowSelection({});
  };

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Exit card editing");
      window.api.updateTitleType("cards");
    }

    let cancelled = false;

    //do not reuse the previous deck's language while the new one loads
    setSelectedLanguage(null);

    const loadData = async () => {
      try {
        await Promise.all([getCardData(deckid), getDeckData(deckid)]);
      } catch (error) {
        if (cancelled) return;
        console.warn(error);
        toast.add({
          title: "Error loading data.",
          description: error?.message ?? String(error),
          type: "error",
        });
      }
    };

    loadData();
    setActiveId(deckid);

    return () => {
      cancelled = true;
      setActiveId(null);
    };
  }, [deckid]);

  //an import bumps revision, so refetch the cards to show the new rows
  useEffect(() => {
    let cancelled = false;
    getCardData(deckid, () => cancelled);

    return () => {
      cancelled = true;
    };
  }, [revision]);

  //keep the resizable chat panel in sync with the toggle state.
  //useLayoutEffect avoids a flash of the open chat on the first render.
  useLayoutEffect(() => {
    const panel = chatPanelRef.current;
    if (!panel) return;

    if (chatVisibility) {
      panel.expand();
    } else {
      panel.collapse();
    }
  }, [chatVisibility]);

  //only enable the flex-grow transition while the toggle is animating so
  //dragging the handle still feels immediate.
  useEffect(() => {
    return () => clearTimeout(chatAnimationTimeout.current);
  }, []);

  //chat visibility toggle
  const toggleChatVisibility = () => {
    setAnimatingChat(true);
    clearTimeout(chatAnimationTimeout.current);
    chatAnimationTimeout.current = setTimeout(() => {
      setAnimatingChat(false);
    }, 350);
    setChatVisibility((prev) => !prev);
  };

  //manual additions of card
  const addCard = async (newCard) => {
    try {
      await createCard({
        id: deckid,
        word: newCard.word,
        translation: newCard.translation,
        difficulty: 1,
      });
      return true;
    } catch (error) {
      console.error("error creating card manually", error);
      toast.add({
        title: "Error adding card",
        description: error?.message ?? String(error),
        type: "error",
      });
      return false;
    }
  };

  return (
    <ResizablePanelGroup
      orientation="horizontal"
      className={
        animatingChat
          ? "[&>[data-panel]]:transition-[flex-grow] [&>[data-panel]]:duration-300 [&>[data-panel]]:ease-[cubic-bezier(0.22,1,0.36,1)]"
          : undefined
      }
    >
      <ResizablePanel
        className={`relative flex flex-col transition-[padding] duration-300 ${
          chatVisibility ? "p-4" : "py-4 px-32"
        }`}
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

        <div className="flex flex-row absolute inset-x-4 bottom-4 z-10 items-center justify-center">
          <CardsBottomControls
            onAdd={addCard}
            onDelete={handleProcessSelected}
            onCancel={handleCancelSelection}
            chatVisibility={toggleChatVisibility}
            chatOpen={chatVisibility}
            hasSelection={hasSelection}
            amountSelected={selectedIds.length}
          ></CardsBottomControls>
        </div>
      </ResizablePanel>

      <ResizableHandle
        withHandle
        className={`transition-opacity duration-300 ${
          chatVisibility ? "opacity-100" : "pointer-events-none opacity-0"
        } ${animatingChat ? "pointer-events-none" : ""}`}
      />

      <ResizablePanel
        panelRef={chatPanelRef}
        collapsible
        collapsedSize="0%"
        className={`relative flex flex-col ${chatVisibility ? "p-4" : "p-0"}`}
        defaultSize="50%"
        minSize="30%"
        onResize={({ asPercentage }) => {
          //dragging the handle all the way closed should update the toggle icon
          if (asPercentage === 0) {
            setChatVisibility(false);
          }
        }}
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <motion.div
            initial={false}
            animate={{
              opacity: chatVisibility ? 1 : 0,
              x: chatVisibility ? 0 : 24,
            }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden={!chatVisibility}
            className="flex min-h-0 flex-1 flex-col"
          >
            <Chat
              deckId={deckid}
              selectedLanguage={selectedLanguage}
              homeLanguage={homeLanguage}
              onCardsAdded={() => getCardData(deckid)}
            ></Chat>
          </motion.div>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
