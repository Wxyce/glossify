//shadcn reads the theme from the `dark` class on <html>, not from prefers-color-scheme
let mediaQuery = null;
let mediaListener = null;

function setDarkClass(isDark) {
  document.documentElement.classList.toggle("dark", isDark);
}

export function applyTheme(theme) {
  const resolved =
    theme === "light" || theme === "dark" || theme === "system"
      ? theme
      : "system";

  //stop listening to the old system query before switching modes
  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener("change", mediaListener);
    mediaQuery = null;
    mediaListener = null;
  }

  if (resolved === "system") {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setDarkClass(mediaQuery.matches);

    //follow OS light/dark changes while the system theme is selected
    mediaListener = (event) => setDarkClass(event.matches);
    mediaQuery.addEventListener("change", mediaListener);
  } else {
    setDarkClass(resolved === "dark");
  }
}
