import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CardsGenerator } from "./components/cards/cardsGenerator";
import { DataTable } from "./components/editcards/table";
import { columns } from "./components/editcards/columns";

export function Cards() {
  const navigate = useNavigate();
  const { deckid } = useParams();

  const [data, setData] = useState([]);

  const getData = async (id) => {
    const data = await window.api.getCardsFromDeck(id);
    if (data) {
      setData(data);
      console.log(data);
    } else {
      console.error("couldn't get cards", data);
    }
  };

  //updating titlebar
  useEffect(() => {
    if (window.api) {
      window.api.updateTitle("Cards");
    }
    getData(deckid);
  }, []);

  return (
    <div className="p-4">
      <button
        onClick={() => {
          navigate("/");
        }}
      >
        deck
      </button>
      <DataTable columns={columns} data={data}></DataTable>
    </div>
  );
}
