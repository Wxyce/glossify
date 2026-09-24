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
  const [language, setLanguage] = useState(0);
  const [time, setTime] = useState(0);

  //automatically starting the confetti
  useEffect(() => {
    ConfettiSideCannons();
  }, []);

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Wrap Up");
    }
  }, []);

  //automatically loading session info
  useEffect(() => {
    sessionWrapUp(sessionId);
  }, []);

  const sessionWrapUp = async (sessionId) => {
    //if the session has not ended before just end it here
    await window.api.endSession(sessionId);
    const session = await window.api.getSession(sessionId);
    console.log(session);

    //updating data
    const [{ correct, total, ended_at, language }] = session;
    setCorrect(correct);
    setTotal(total);
    setLanguage(language);
    setTime(ended_at);
  };

  //parsing the time into a readable format
  const parseTime = (time) => {
    const date = new Date(time * 1000);
    return date.toLocaleDateString();
  };

  //parse accuracy
  const parseAccuracy = (correct, total) => {
    const newTotal = Math.max(total, 1);
    return `${(correct / newTotal) * 100}%`;
  };

  return (
    <>
      <button onClick={() => navigate("/")}>Decks</button>
      <h1>session id: {sessionId}</h1>
      <h1>deck id: {deckid}</h1>
      <h1>
        {correct} {total} {parseAccuracy(correct, total)} {language}{" "}
        {parseTime(time)}
      </h1>
      <button onClick={() => navigate(`/practice/${deckid}`)}>Redo</button>
    </>
  );
}
