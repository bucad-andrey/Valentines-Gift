import { useEffect, useState } from "react";
import { auth, fetchLoveCards, saveLoveCard } from "../../lib/firebase";
import Guide from "../../shared/Guide";
import LoveCard from "./LoveCard";

const CARD_COUNT = 6;

function createEmptyCards(count) {
  return Array.from({ length: count }, () => ({
    message: "",
    imageFile: null,
    imageUrl: null,
  }));
}

function useLoveCards(cardCount = CARD_COUNT) {
  const [cards, setCards] = useState(() => createEmptyCards(cardCount));
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadCards() {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      try {
        const existing = await fetchLoveCards(userId);
        if (cancelled) return;

        setCards((prev) => {
          const next = [...prev];
          existing.forEach((card) => {
            const match = card.id.match(/^card-(\d+)$/);
            const index = match ? parseInt(match[1], 10) : null;

            if (index !== null && next[index]) {
              next[index] = {
                ...next[index],
                message: card.value || "",
                imageUrl: card.image || null,
              };
            }
          });
          return next;
        });
      } catch (err) {
        console.error("Failed loading love cards:", err);
      }
    }

    loadCards();
    return () => {
      cancelled = true;
    };
  }, [cardCount]);

  const updateImage = (index, file) => {
    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], imageFile: file };
      return next;
    });
  };

  const updateMessage = (index, message) => {
    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], message };
      return next;
    });
  };

  const saveAllCards = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    setIsSaving(true);
    setSaveStatus(null);

    try {
      await Promise.all(
        cards.map((card, index) => {
          const hasContent =
            card.message?.trim() || card.imageFile || card.imageUrl;

          if (!hasContent) return Promise.resolve();

          return saveLoveCard({
            userId,
            cardId: `card-${index}`,
            message: card.message || "",
            imageFile: card.imageFile,
          });
        })
      );
      setSaveStatus("success");
    } catch (err) {
      console.error("Failed saving cards:", err);
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  return {
    cards,
    isSaving,
    saveStatus,
    updateImage,
    updateMessage,
    saveAllCards,
  };
}

export default function MemoriesEditor() {
  const {
    cards,
    isSaving,
    saveStatus,
    updateImage,
    updateMessage,
    saveAllCards,
  } = useLoveCards(CARD_COUNT);

  return (
    <section className="px-2 min-h-screen">
      <Guide topic="memories" />

      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-semibold text-primary-text">
            Your picture memories
          </h2>

          <button
            type="button"
            onClick={saveAllCards}
            disabled={isSaving}
            className={`px-6 py-3 rounded-xl font-semibold transition ${
              isSaving
                ? "bg-disabled text-error cursor-not-allowed"
                : "bg-primary text-white hover:bg-primary-hover"
            }`}
          >
            {isSaving ? "Saving..." : "Save all cards"}
          </button>
        </div>

        {saveStatus === "success" && (
          <p className="text-success font-medium">
            All cards have been saved.
          </p>
        )}
        {saveStatus === "error" && (
          <p className="text-error font-medium">
            Failed to save cards. Please try again.
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {cards.map((card, index) => (
            <LoveCard
              key={index}
              index={index}
              mode="edit"
              imageUrl={card.imageUrl}
              messageText={card.message}
              onImageFileChange={updateImage}
              onMessageChange={updateMessage}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
