import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import lightAnimation from "@/lottie/memorization.lottie?animation";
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

export function MemorizationLottie(props) {
  const isDark = useIsDark();

  return (
    <DotLottieReact
      data={isDark ? darkAnimation : lightAnimation}
      autoplay
      loop
      aria-label="Memorization"
      {...props}
    />
  );
}
