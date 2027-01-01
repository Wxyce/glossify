import { Button } from "@/components/ui/button";
import { Check, X } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import { ConfettiSideCannons } from "./components/confetti";
import { PronunciationLottie } from "./components/onboarding/pronunciationLottie";
import { MemorizationLottie } from "./components/onboarding/memorizationLottie";
import { ApplicationLottie } from "./components/onboarding/applicationLottie";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { AnimatePresence, motion } from "motion/react";

const OnboardingContext = createContext(() => {});

export function OnboardingProvider({ onReplay, children }) {
  return (
    <OnboardingContext.Provider value={onReplay}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useReplayOnboarding() {
  return useContext(OnboardingContext);
}

const DIRECTION = Object.freeze({
  NEXT: "next",
  PREV: "prev",
});

function BottomControls({ onPrev, onNext, screen, screens }) {
  return (
    <div className="flex flex-row justify-center items-center gap-8 p-4">
      <Button variant="outline" onClick={onPrev}>
        Prev
      </Button>
      <h1 className="text-secondary-foreground">{`${screen}/${screens}`}</h1>
      <Button onClick={onNext}>Next</Button>
    </div>
  );
}

function Screen0({ changeScene }) {
  return (
    <div className="flex flex-col w-full h-full justify-center items-center gap-4">
      <h1 className="text-xl">Welcome to Glossify</h1>
      <Button
        onClick={() => {
          changeScene(DIRECTION.NEXT);
        }}
      >
        Get started
      </Button>
    </div>
  );
}

function Screen1() {
  return (
    <div className="flex flex-col w-full h-full justify-center items-center gap-8">
      <h1 className="text-xl">What we can help with:</h1>
      <Carousel className="w-64">
        <CarouselContent className="ml-0 items-center">
          <CarouselItem className="flex flex-col justify-center items-center pl-0">
            <AspectRatio
              ratio={1 / 1}
              className="w-full max-w-[12rem] overflow-hidden rounded-2xl bg-muted border border-border"
            >
              <PronunciationLottie />
            </AspectRatio>
            <h1 className="text-sm text-secondary-foreground">Pronunciation</h1>
          </CarouselItem>
          <CarouselItem className="flex flex-col justify-center items-center pl-0">
            <AspectRatio
              ratio={1 / 1}
              className="w-full max-w-[12rem] overflow-hidden rounded-2xl bg-muted border border-border"
            >
              <MemorizationLottie />
            </AspectRatio>
            <h1 className="text-sm text-secondary-foreground">Memorization</h1>
          </CarouselItem>
          <CarouselItem className="flex flex-col justify-center items-center pl-0">
            <AspectRatio
              ratio={1 / 1}
              className="w-full max-w-[12rem] overflow-hidden rounded-2xl bg-muted border border-border"
            >
              <ApplicationLottie />
            </AspectRatio>
            <h1 className="text-sm text-secondary-foreground">Application</h1>
          </CarouselItem>
        </CarouselContent>
        <CarouselNext />
        <CarouselPrevious />
      </Carousel>
    </div>
  );
}

function Screen2() {
  const [hasVersion, setHasVersion] = useState(false);
  const [ollamaVersion, setOllamaVersion] = useState();

  const [loading, setLoading] = useState(false);

  const getOllamaVersion = async () => {
    setLoading(true);
    let version = null;

    try {
      version = await window.api.getOllamaVersion();
    } catch (error) {
      console.warn(error);
    } finally {
      setLoading(false);
    }

    if (version) {
      setOllamaVersion(version);
      setHasVersion(true);
    }

    if (!version) {
      setHasVersion(false);
    }
  };

  useEffect(() => {
    getOllamaVersion();
  }, [hasVersion, ollamaVersion]);

  return (
    <div className="flex flex-col w-full h-full justify-center items-center gap-2">
      <h1 className="text-xl">Let's check your dependencys:</h1>
      <div className="flex flex-col justify-center items-center">
        <div className="flex flex-row justify-center items-center gap-2">
          <h1>Ollama {ollamaVersion}</h1>
          {hasVersion ? (
            <Check />
          ) : (
            <div className="flex flex-row justify-center items-center gap-2">
              <X />
              <Button
                variant="ghost"
                onClick={getOllamaVersion}
                disabled={loading}
                className="underline"
              >
                Reload
              </Button>
            </div>
          )}
        </div>
        <p className="text-secondary-foreground">
          *It is not required for the app to run.
        </p>
      </div>
    </div>
  );
}

function Screen3({ changeScene }) {
  useEffect(() => {
    return ConfettiSideCannons();
  }, []);

  return (
    <div className="flex flex-col w-full h-full justify-center items-center gap-2">
      <h1>You're all set!</h1>
      <Button
        onClick={() => {
          changeScene(DIRECTION.NEXT);
        }}
      >
        Let's study.
      </Button>
    </div>
  );
}

const SCREENS = [Screen0, Screen1, Screen2, Screen3];

export function Onboarding({ onComplete = () => {} }) {
  const [screenIndex, setScreenIndex] = useState(0);

  const isFirstScreen = screenIndex === 0;
  const isLastScreen = screenIndex === SCREENS.length - 1;

  const changeScene = (direction) => {
    if (direction === DIRECTION.NEXT && isLastScreen) {
      onComplete();
      return;
    }

    setScreenIndex((current) => {
      if (direction === DIRECTION.NEXT) {
        return Math.min(current + 1, SCREENS.length - 1);
      }

      if (direction === DIRECTION.PREV) {
        return Math.max(current - 1, 0);
      }

      return current;
    });
  };

  const CurrentScreen = SCREENS[screenIndex];

  return (
    <div className="flex flex-col w-full h-full">
      <AnimatePresence mode="wait">
        <motion.div
          key={screenIndex}
          className="flex flex-col w-full h-full"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <div className="flex-1 min-h-0">
            <CurrentScreen changeScene={changeScene} />
          </div>
          {!isFirstScreen && !isLastScreen && (
            <BottomControls
              onPrev={() => changeScene(DIRECTION.PREV)}
              onNext={() => changeScene(DIRECTION.NEXT)}
              screen={screenIndex}
              screens={SCREENS.length - 1}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
