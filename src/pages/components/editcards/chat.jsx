import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { PromptInput } from "./promptInput";
import {
  Message,
  MessageContent,
  MessageFooter,
} from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Badge } from "@/components/ui/badge";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { Spinner } from "@/components/ui/spinner";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

export function Chat({ deckId, selectedLanguage, homeLanguage, onCardsAdded }) {
  //messages in format of array,
  //array has dictionary {user, output}
  const [messages, setMessages] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [numCards, setNumCards] = useState(10);
  const [existingWords, setExistingWords] = useState([]);
  const [handledMessages, setHandledMessages] = useState({});
  const [savingIndex, setSavingIndex] = useState(null);
  const savingRef = useRef(false);

  const addMessage = (message) => {
    setMessages((prevMessages) => [...prevMessages, message]);
  };

  const parseCards = (outputJson) => {
    if (typeof outputJson !== "string") return null;

    //cleaning model outputs
    const cleaned = outputJson
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");

    try {
      const responseData = JSON.parse(cleaned);
      return Array.isArray(responseData?.flashcards)
        ? responseData.flashcards
        : null;
    } catch {
      return null;
    }
  };

  const getBlacklist = async () => {
    const cards = await window.api.getCardsFromDeck(deckId);
    setExistingWords(cards);
    const blackListWords = Array.isArray(cards)
      ? cards.map((card) => card.word).filter(Boolean)
      : [];
    console.log("blacklissted words:", blackListWords);

    return blackListWords;
  };

  const generateCards = async (userPrompt) => {
    setGenerating(true);

    try {
      const blackListWords = await getBlacklist();

      const response = await window.api.generateFlashCards({
        prompt: userPrompt,
        count: numCards,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: blackListWords,
      });
      const content = response?.message?.content;

      //no content returns a no response in the chatmessage
      if (!content) {
        return "No response from Ollama.";
      }

      //if there is content then return the content normally
      console.log(content);
      return content;
    } catch (error) {
      //if there is an error just return that error in the chatmessage
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
      return `Error generating response, ${error.message}`;
    } finally {
      setGenerating(false);
    }
  };

  const generateQuickPrompt = async () => {
    const blackListWords = await getBlacklist();

    //create a user message first then pass that through the quick generation of flashcards
    const quickPrompt = await window.api.handleQuickGeneratePrompt({
      existingWords: blackListWords,
    });
    const quickPromptContent =
      typeof quickPrompt === "string"
        ? quickPrompt
        : quickPrompt?.message?.content;

    if (!quickPromptContent) {
      throw new Error("Quick prompt generation returned no content");
    }

    return quickPromptContent;
  };

  const quickGenerateCards = async (quickPrompt) => {
    setGenerating(true);
    try {
      const blackListWords = await getBlacklist();

      //using existing cards to generate cards based off them
      const response = await window.api.handleQuickGenerateFlashcards({
        count: numCards,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: blackListWords,
        quickPrompt: quickPrompt,
      });
      const content = response?.message?.content;

      if (!content) {
        return "No response from Ollama.";
      }

      console.log(content);
      return content;
    } catch (error) {
      console.log(`Ollama error: ${error.message}`);
      console.error(error);
      return `Error generating response, ${error.message}`;
    } finally {
      setGenerating(false);
    }
  };

  const quickGenerate = async () => {
    const prompt = await generateQuickPrompt();

    if (!prompt) {
      return "error quick generating prompt";
    }

    addUserMessage(prompt);

    const cards = await quickGenerateCards(prompt);
    const cardsMessage = parseCards(cards);

    let outputMessage = {
      role: "output",
      message: cards,
      cards: cardsMessage,
    };

    addMessage(outputMessage);
  };

  const acceptCards = async (index) => {
    const message = messages[index];
    const generatedCards = Array.isArray(message?.cards)
      ? message.cards.filter((card) => card?.front && card?.back)
      : [];

    if (
      generatedCards.length === 0 ||
      handledMessages[index] ||
      savingRef.current
    ) {
      return;
    }

    savingRef.current = true;
    setSavingIndex(index);

    try {
      for (const card of generatedCards) {
        await window.api.createCard({
          deck_id: deckId,
          front: card.front,
          back: card.back,
          difficulty: card.difficulty ?? 1,
        });
      }

      setHandledMessages((prev) => ({ ...prev, [index]: "accepted" }));

      if (typeof onCardsAdded === "function") {
        await onCardsAdded();
      }
    } catch (error) {
      console.error("failed to save generated cards", error);
    } finally {
      savingRef.current = false;
      setSavingIndex(null);
    }
  };

  const declineCards = (index) => {
    setHandledMessages((prev) => ({ ...prev, [index]: "declined" }));
  };

  const addUserMessage = (message) => {
    let newMessage = { role: "user", message: message };
    addMessage(newMessage);
  };

  const submitMessage = async (message) => {
    //adds a message to the messages
    //checks for ai output before allowing user to send another message
    addUserMessage(message);

    //call ollama
    const cards = await generateCards(message);
    const cardsMessage = parseCards(cards);

    let outputMessage = {
      role: "output",
      message: cards,
      cards: cardsMessage,
    };

    addMessage(outputMessage);
  };

  //quick generation function

  return (
    <>
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport className="scrollbar-thin pb-8">
            <MessageScrollerContent>
              {messages.map((message, index) => {
                if (message.role == "user")
                  return (
                    <MessageScrollerItem
                      key={index}
                      messageId={String(index)}
                      scrollAnchor={
                        index === messages.length - 1 && !generating
                      }
                    >
                      <Message align="end">
                        <MessageContent>
                          <Bubble align="end" variant="muted">
                            <BubbleContent>{message.message}</BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  );

                return (
                  <MessageScrollerItem
                    key={index}
                    messageId={String(index)}
                    scrollAnchor={index === messages.length - 1 && !generating}
                  >
                    <Message align="start">
                      <MessageContent>
                        {message.cards?.length ? (
                          <>
                            <div className="flex flex-col gap-2">
                              {message.cards.map((card, cardIndex) => (
                                <div
                                  key={cardIndex}
                                  className="flex items-center gap-2"
                                >
                                  <Badge variant="secondary">
                                    {card.front}
                                  </Badge>
                                  <p>{card.back}</p>
                                </div>
                              ))}
                            </div>
                          </>
                        ) : (
                          <p>{message.message}</p>
                        )}
                        {message.cards?.length ? (
                          <MessageFooter>
                            {handledMessages[index] === "accepted" ? (
                              <p className="text-sm text-muted-foreground">
                                Added {message.cards.length} cards
                              </p>
                            ) : handledMessages[index] === "declined" ? (
                              <p className="text-sm text-muted-foreground">
                                Declined
                              </p>
                            ) : (
                              <div className="flex gap-2">
                                <Button
                                  size="xs"
                                  onClick={() => acceptCards(index)}
                                  disabled={savingIndex !== null}
                                >
                                  <Check data-icon="inline-start" />
                                  {savingIndex === index
                                    ? "Saving..."
                                    : "Accept"}
                                </Button>
                                <Button
                                  size="xs"
                                  variant="outline"
                                  onClick={() => declineCards(index)}
                                  disabled={savingIndex !== null}
                                >
                                  <X data-icon="inline-start" /> Decline
                                </Button>
                              </div>
                            )}
                          </MessageFooter>
                        ) : null}
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                );
              })}
              {generating && (
                <MessageScrollerItem scrollAnchor>
                  <Message align="start">
                    <MessageContent>
                      <Marker role="status">
                        <MarkerIcon>
                          <Spinner />
                        </MarkerIcon>
                        <MarkerContent className="shimmer">
                          <span>Generating...</span>
                        </MarkerContent>
                      </Marker>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
        <PromptInput
          onSubmit={submitMessage}
          onQuick={quickGenerate}
          generating={generating}
          cardAmount={numCards}
          onAmount={setNumCards}
        ></PromptInput>
      </MessageScrollerProvider>
    </>
  );
}
