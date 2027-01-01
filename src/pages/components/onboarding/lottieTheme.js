import { useEffect, useState } from "react";
import { setWasmUrl } from "@lottiefiles/dotlottie-react";
import dotLottieWasmUrl from "@lottiefiles/dotlottie-web/dotlottie-player.wasm?url&inline";

setWasmUrl(dotLottieWasmUrl);

export function useIsDark() {
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

function matchesColor(from, color) {
  return from.every((value, index) => Math.abs(value - color[index]) < 0.002);
}

function recolorNode(node, layerName, rules) {
  if (Array.isArray(node)) {
    node.forEach((child) => recolorNode(child, layerName, rules));
    return;
  }
  if (!node || typeof node !== "object") return;

  if (
    (node.ty === "fl" || node.ty === "st") &&
    node.c &&
    Array.isArray(node.c.k) &&
    node.c.k.length === 3 &&
    node.c.k.every((value) => typeof value === "number")
  ) {
    const match = rules.find(
      (rule) =>
        (!rule.layer || rule.layer === layerName) &&
        matchesColor(rule.from, node.c.k),
    );
    if (match) node.c.k = [...match.to];
  }

  Object.values(node).forEach((child) => recolorNode(child, layerName, rules));
}

export function recolorAnimation(animation, rules) {
  const clone = structuredClone(animation);

  for (const layer of clone.layers ?? []) {
    recolorNode(layer, layer.nm, rules);
  }
  for (const asset of clone.assets ?? []) {
    for (const layer of asset.layers ?? []) {
      recolorNode(layer, layer.nm, rules);
    }
  }

  return clone;
}
