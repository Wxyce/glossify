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
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";

export function Chat({ deckId, selectedLanguage, homeLanguage }) {
  //messages in format of array,
  //array has dictionary {user, output}
  const [messages, setMessages] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [numCards, setNumCards] = useState(10);
  const [existingWords, setExistingWords] = useState([]);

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

  const generateCards = async (userPrompt) => {
    setGenerating(true);

    try {
      const cards = await window.api.getCardsFromDeck(deckId);
      setExistingWords(cards);
      const blackListWords = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("blacklissted words:", blackListWords);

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

  const quickGenerate = async () => {
    setGenerating(true);
    try {
      const cards = await window.api.getCardsFromDeck(deckId);
      setExistingWords(cards);

      //blacklisting words
      const blackListWords = Array.isArray(cards)
        ? cards.map((card) => card.word).filter(Boolean)
        : [];
      console.log("blacklissted words:", blackListWords);

      //using existing cards to generate cards based off them
      const response = await window.api.handleQuickGenerateFlashcards({
        count: numCards,
        targetLang: selectedLanguage,
        homeLang: homeLanguage,
        existingWords: blackListWords,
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

  const submitMessage = async (message) => {
    //adds a message to the messages
    //checks for ai output before allowing user to send another message
    let newMessage = { role: "user", message: message };
    addMessage(newMessage);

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

  return (
    <>
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport className="scrollbar-thin">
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
                        <MessageFooter>
                          <Button>
                            <Check data-icon="inline-start" /> Accept
                          </Button>
                          <Button>
                            <X data-icon="inline-start" /> Decline
                          </Button>
                        </MessageFooter>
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
          generating={generating}
        ></PromptInput>
      </MessageScrollerProvider>
    </>
  );
}
