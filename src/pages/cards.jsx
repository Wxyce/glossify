import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export function Cards() {
  const navigate = useNavigate();
  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Cards");
    }
  }, []);

  return (
    <>
      <button
        onClick={() => {
          navigate("/");
        }}
      >
        werwe
      </button>
      <h1>cards</h1>
    </>
  );
}
