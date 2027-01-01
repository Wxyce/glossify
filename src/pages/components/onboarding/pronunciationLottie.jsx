import { useCallback, useEffect, useRef, useState } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { VoiceBeam } from "voice-glow";
import lightAnimation from "@/lottie/pronunciation.lottie?animation";
import { recolorAnimation, useIsDark } from "./lottieTheme";

const DARK_COLOR_MAP = [
  {
    from: [0.8235, 0.8235, 0.8235],
    to: [56 / 255, 56 / 255, 56 / 255],
  },
  {
    from: [0.1176, 0.1176, 0.1176],
    to: [250 / 255, 250 / 255, 250 / 255],
  },
];

const darkAnimation = recolorAnimation(lightAnimation, DARK_COLOR_MAP);

const SPEAK_FRAME = 45;

export function PronunciationLottie(props) {
  const isDark = useIsDark();
  const [instance, setInstance] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const speakingRef = useRef(false);
  const levelRef = useRef(0);

  useEffect(() => {
    if (!instance) {
      speakingRef.current = false;
      setIsSpeaking(false);
      return;
    }

    const onFrame = ({ currentFrame }) => {
      const speaking = currentFrame >= SPEAK_FRAME;
      if (speaking === speakingRef.current) return;
      speakingRef.current = speaking;
      setIsSpeaking(speaking);
    };

    instance.addEventListener("frame", onFrame);
    return () => instance.removeEventListener("frame", onFrame);
  }, [instance]);

  useEffect(() => {
    if (!isSpeaking) {
      levelRef.current = 0;
      return;
    }

    let frame = 0;
    let nextChange = 0;
    let target = 0;
    let peaking = false;

    const tick = (now) => {
      if (now >= nextChange) {
        peaking = !peaking;
        if (peaking) {
          target =
            Math.random() < 0.15
              ? 0.25 + Math.random() * 0.2
              : 0.55 + Math.random() * 0.45;
          nextChange = now + 100 + Math.random() * 120;
        } else {
          target = Math.random() < 0.2 ? 0.15 + Math.random() * 0.15 : 0;
          nextChange = now + 55 + Math.random() * 75;
        }
      }
      levelRef.current = target;
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      levelRef.current = 0;
    };
  }, [isSpeaking]);

  const getLevel = useCallback(() => levelRef.current, []);

  return (
    <VoiceBeam
      className="h-full w-full"
      active={isSpeaking}
      idle={0}
      level={getLevel}
      theme={isDark ? "dark" : "light"}
      attack={0.05}
      release={0.14}
    >
      <DotLottieReact
        data={isDark ? darkAnimation : lightAnimation}
        dotLottieRefCallback={setInstance}
        autoplay
        loop
        aria-label="Pronunciation"
        {...props}
      />
    </VoiceBeam>
  );
}
