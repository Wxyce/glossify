import { useEffect, useState } from "react";

export function TitleBar() {
  const [title, setTitle] = useState("Hello");

  useEffect(() => {
    window.api.onTitleChanged((newTitle) => {
      setTitle(newTitle);
    });
  }, []);

  return (
    <header id="titlebar">
      <div id="title">{title}</div>
    </header>
  );
}
