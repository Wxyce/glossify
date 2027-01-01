import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import lightAnimation from "@/lottie/application.lottie?animation";
import { recolorAnimation, useIsDark } from "./lottieTheme";

const DARK_COLOR_MAP = [
  {
    from: [0, 0, 0],
    to: [250 / 255, 250 / 255, 250 / 255],
    layer: "Text",
  },
  {
    from: [0.1176, 0.1176, 0.1176],
    to: [250 / 255, 250 / 255, 250 / 255],
  },
  {
    from: [0.9804, 0.9804, 0.9804],
    to: [30 / 255, 30 / 255, 30 / 255],
  },
];

const darkAnimation = recolorAnimation(lightAnimation, DARK_COLOR_MAP);

export function ApplicationLottie(props) {
  const isDark = useIsDark();

  return (
    <DotLottieReact
      data={isDark ? darkAnimation : lightAnimation}
      autoplay
      loop
      aria-label="Application"
      {...props}
    />
  );
}
