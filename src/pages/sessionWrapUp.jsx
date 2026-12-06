import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ConfettiSideCannons } from "./components/confetti";

export function WrapUp() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  //use location to get the sessionid state
  const location = useLocation();
  const { sessionId } = location.state || {};

  //storing data from session
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [language, setLanguage] = useState("");
  const [time, setTime] = useState(0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionId));

  //automatically starting the confetti once the session is loaded
  useEffect(() => {
    if (!loading && !error) {
      ConfettiSideCannons();
    }
  }, [loading, error]);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Exit wrap-up");
      window.api.updateTitleType("wrapup");
    }
  }, []);

  const sessionWrapUp = async (sessionId) => {
    setLoading(true);
    setError(null);

    try {
      //if the session has not ended before just end it here
      await window.api.endSession(sessionId);
      const session = await window.api.getSession(sessionId);

      if (!session) {
        setError("Could not load this study session.");
        return;
      }

      //updating data
      setCorrect(Number(session.correct) || 0);
      setTotal(Number(session.total) || 0);
      setLanguage(session.language || "");
      setTime(Number(session.ended_at) || Number(session.started_at) || 0);
    } catch (err) {
      console.error("failed to load session wrap up", err);
      setError("Could not load this study session.");
    } finally {
      setLoading(false);
    }
  };

  //automatically loading session info
  useEffect(() => {
    if (!sessionId) {
      setError("No study session was found for this wrap up.");
      setLoading(false);
      return;
    }

    sessionWrapUp(sessionId);
  }, [sessionId]);

  //parsing the time into a readable format
  const parseTime = (value) => {
    const seconds = Number(value);

    if (!Number.isFinite(seconds) || seconds <= 0) return "—";

    const date = new Date(seconds * 1000);
    return date.toLocaleDateString();
  };

  //parse accuracy
  const parseAccuracy = (correct, total) => {
    const safeTotal = Number(total) || 0;

    if (safeTotal <= 0) return "0.0%";

    return `${(((Number(correct) || 0) / safeTotal) * 100).toFixed(1)}%`;
  };

  return (
    <>
      <button onClick={() => navigate("/")}>Decks</button>
      {loading ? (
        <p>loading session...</p>
      ) : error ? (
        <p>{error}</p>
      ) : (
        <>
          <h1>session id: {sessionId}</h1>
          <h1>deck id: {deckid}</h1>
          <h1>
            {correct} / {total} correct · {parseAccuracy(correct, total)} ·{" "}
            {language} · {parseTime(time)}
          </h1>
        </>
      )}
      <button onClick={() => navigate(`/practice/${deckid}`)}>Redo</button>
    </>
  );
}
