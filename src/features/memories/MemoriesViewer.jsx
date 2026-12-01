import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchLoveCards } from "../../lib/firebase";
import LoveCard from "./LoveCard";

function sortLoveCards(cards) {
  return [...cards].sort((a, b) => {
    const matchA = a.id.match(/^card-(\d+)$/);
    const matchB = b.id.match(/^card-(\d+)$/);
    const indexA = matchA ? parseInt(matchA[1], 10) : 0;
    const indexB = matchB ? parseInt(matchB[1], 10) : 0;
    return indexA - indexB;
  });
}

export default function MemoriesViewer({ userId }) {
  const navigate = useNavigate();
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [clickedMap, setClickedMap] = useState({});

  useEffect(() => {
    let cancelled = false;

    const loadCards = async () => {
      if (!userId) {
        if (!cancelled) {
          setError("No gift link found.");
          setLoading(false);
        }
        return;
      }

      try {
        const data = await fetchLoveCards(userId);
        if (!cancelled) {
          setCards(sortLoveCards(data));
        }
      } catch (err) {
        console.error("Error fetching love cards:", err);
        if (!cancelled) {
          setError(err?.message || "Failed to load memories");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadCards();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleCardFlip = (index) => {
    setClickedMap((prev) => (prev[index] ? prev : { ...prev, [index]: true }));
  };

  const allClicked =
    cards.length > 0 && cards.every((_, index) => clickedMap[index]);

  if (loading) {
    return (
      <section className="bg-gradient-to-br from-primary-soft to-secondary-soft py-2 px-6 flex justify-center items-center min-h-screen">
        <div className="text-white text-xl">Loading memories...</div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-gradient-to-br from-primary-soft to-secondary-soft py-2 px-6 flex justify-center items-center min-h-screen">
        <div className="text-error text-xl">Error: {error}</div>
      </section>
    );
  }

  if (cards.length === 0) {
    return (
      <section className="bg-gradient-to-br from-primary-soft to-secondary-soft py-2 px-6 flex justify-center items-center min-h-screen">
        <div className="text-primary-text text-lg">
          No picture memories have been created yet.
        </div>
      </section>
    );
  }

  return (
    <section className="bg-gradient-to-br from-primary-soft to-secondary-soft p-6 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-semibold text-primary-text mb-6">
          Click the pictures
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {cards.map((card, index) => (
            <LoveCard
              key={card.id || index}
              index={index}
              mode="view"
              imageUrl={card.image}
              messageText={card.value}
              onFlip={handleCardFlip}
            />
          ))}
        </div>

        {allClicked && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => navigate("../game3")}
              className="px-8 py-4 rounded-xl bg-primary text-white hover:bg-primary-hover transition font-semibold text-lg shadow-lg"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
