import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { fetchLoveCards, fetchSenderProfile } from "../../lib/firebase";
import LoveCard from "./LoveCard";
import { getMemoryPrompts, sortLoveCards } from "./memoriesUtils";

const nextGameLabel = "Continue to Next Game 🐍 →";
const primaryButton = "vg-btn-primary min-h-11 rounded-full px-5 py-2.5 text-sm font-semibold text-white";

function ReceiverState({ children, preview }) {
  return (
    <section className={`grid place-items-center px-4 py-12 ${preview ? "min-h-[55vh]" : "min-h-[calc(100dvh-1.5rem)] bg-linear-to-br from-primary-soft to-secondary-soft"}`}>
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-border-soft bg-white/85 p-6 text-center text-secondary-text shadow-soft backdrop-blur-md">
        {children}
      </div>
    </section>
  );
}

function UnlockProgress({ count, total, className }) {
  const complete = count === total;
  return (
    <div className={`rounded-2xl border border-border-soft bg-blush-surface/95 px-3.5 py-2.5 backdrop-blur-md ${className}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-rose-950" role="status">
        <span>Memories unlocked</span>
        <span className={`tabular-nums ${complete ? "text-green-800" : "text-primary-hover"}`}>{count} / {total}</span>
      </div>
      <div role="progressbar" aria-label="Memories unlocked" aria-valuemin={0} aria-valuemax={total} aria-valuenow={count} className="h-2 overflow-hidden rounded-full bg-secondary-soft">
        <div
          className={`h-full rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${complete ? "bg-success" : "bg-primary"}`}
          style={{ width: `${100 * count / total}%` }}
        />
      </div>
    </div>
  );
}

function MemoriesExperience({ records, occasion, onExitPreview }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const [flippedMap, setFlippedMap] = useState({});
  const [openedMap, setOpenedMap] = useState({});
  const preview = Boolean(onExitPreview);
  const prompts = getMemoryPrompts(occasion);
  const cards = sortLoveCards(records).filter(({ image, imageFile, value }) => image || imageFile || value?.trim());
  const openedCount = cards.filter((card, index) => openedMap[card.id || index]).length;
  const remaining = cards.length - openedCount;
  const allOpened = cards.length > 0 && remaining === 0;
  const continueLabel = preview ? "Back to Editing" : nextGameLabel;

  function continueFlow() {
    if (preview) onExitPreview();
    else navigate("../game3");
  }

  function flipCard(id) {
    setFlippedMap((previous) => ({ ...previous, [id]: !previous[id] }));
    setOpenedMap((previous) => previous[id] ? previous : { ...previous, [id]: true });
  }

  if (!cards.length) {
    return (
      <ReceiverState preview={preview}>
        <span className="text-3xl" aria-hidden="true">📷</span>
        <p className="font-letter text-2xl text-rose-950">No picture memories have been added yet.</p>
        <button type="button" className={primaryButton} onClick={continueFlow}>
          {preview ? "← Back to Editor" : "Continue to Next Game →"}
        </button>
      </ReceiverState>
    );
  }

  return (
    <section className={`min-h-[calc(100dvh-1.5rem)] pb-24 sm:pb-12 ${preview ? "" : "bg-linear-to-br from-primary-soft to-secondary-soft px-4 sm:px-6"}`}>
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {preview && <button type="button" className="vg-letter-button sm:mr-auto" onClick={onExitPreview}>← Back to Editor</button>}
          <span className="order-first basis-full text-center sm:order-none sm:basis-auto">
            <span className="inline-flex rounded-full border border-white/90 bg-white/75 px-3 py-1 text-xs font-semibold text-rose-900">📸 Step 5 of 7 · Picture Memories</span>
          </span>
          {preview && (
            <button
              type="button"
              className="vg-letter-button sm:ml-auto"
              onClick={() => {
                setFlippedMap({});
                setOpenedMap({});
              }}
            >
              ↻ Reset Flips
            </button>
          )}
        </div>

        <header className="grid gap-4 rounded-3xl border border-border-soft bg-white/88 p-5 shadow-soft backdrop-blur-md sm:grid-cols-[1fr_minmax(11rem,14rem)] sm:items-center sm:p-6">
          <div>
            <h1 className="flex items-center gap-2 font-letter text-3xl leading-none text-rose-950 sm:text-5xl">
              {prompts.receiverTitle}
              <img src="/letterStar.png" alt="" className="size-7 shrink-0 rotate-12 object-contain" />
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-secondary-text">{prompts.receiverSubtitle}</p>
          </div>
          <UnlockProgress count={openedCount} total={cards.length} className="hidden sm:block" />
        </header>

        <UnlockProgress
          count={openedCount}
          total={cards.length}
          className={`sticky z-20 shadow-sm sm:hidden ${preview ? "top-20" : "top-3"}`}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {cards.map((card, index) => {
            const id = card.id || index;
            const slot = /^card-(\d+)$/.exec(card.id)?.[1];
            return (
              <LoveCard
                key={id}
                index={slot === undefined ? index : Number(slot)}
                mode="view"
                imageUrl={card.image}
                imageFile={card.imageFile}
                messageText={card.value}
                isFlipped={Boolean(flippedMap[id])}
                isOpened={Boolean(openedMap[id])}
                onFlip={() => flipCard(id)}
              />
            );
          })}
        </div>

        {allOpened ? (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
            className="vg-gingham vg-stationery-focused relative rounded-[26px] p-2.5 text-center"
          >
            <div className="relative space-y-3 rounded-[20px] border border-border-focus bg-letter-paper px-4 py-5 sm:py-7">
              <p className="text-sm font-semibold text-green-800">✨ All {cards.length} memories unlocked! 💕</p>
              <h2 className="font-letter text-3xl leading-tight text-rose-950 sm:text-4xl">Ready for the next little surprise?</h2>
              <button type="button" className={primaryButton} onClick={continueFlow}>{continueLabel}</button>
            </div>
          </motion.div>
        ) : (
          <p className="mx-auto w-fit rounded-full border border-border-soft bg-white/80 px-4 py-2 text-center text-xs font-semibold text-rose-950">
            💌 Flip {remaining} more {remaining === 1 ? "memory" : "memories"} to unlock the next stage
          </p>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-soft bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] text-center backdrop-blur-md sm:hidden">
        {allOpened ? (
          <button type="button" className={`${primaryButton} w-full`} onClick={continueFlow}>
            {preview ? "✨ All Unlocked · Back to Editing" : "✨ All Unlocked · Continue 🐍 →"}
          </button>
        ) : (
          <p className="py-1 text-xs font-semibold text-rose-950">Flip {remaining} more to unlock Continue</p>
        )}
      </div>
    </section>
  );
}

function SavedMemories({ userId, occasion }) {
  const [records, setRecords] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [savedOccasion, setSavedOccasion] = useState(null);

  useEffect(() => {
    let cancelled = false;

    if (userId) {
      fetchLoveCards(userId).then(
        (data) => { if (!cancelled) setRecords(data); },
        () => { if (!cancelled) setError("We couldn’t load the picture memories."); },
      );
    }

    return () => { cancelled = true; };
  }, [userId, attempt]);

  useEffect(() => {
    if (occasion || !userId) return;
    let cancelled = false;

    fetchSenderProfile(userId).then(
      (profile) => { if (!cancelled) setSavedOccasion(profile?.giftOccasion); },
      () => { /* Older gifts or signed-out profiles can use the default occasion copy. */ },
    );

    return () => { cancelled = true; };
  }, [userId, occasion]);

  if (!userId || error) {
    return (
      <ReceiverState>
        <span className="text-3xl" aria-hidden="true">💌</span>
        <p role="alert">{error || "No gift link found."}</p>
        {userId && (
          <button
            type="button"
            className={primaryButton}
            onClick={() => {
              setError(null);
              setAttempt((previous) => previous + 1);
            }}
          >
            Try Again
          </button>
        )}
      </ReceiverState>
    );
  }

  if (!records) {
    return (
      <ReceiverState>
        <span className="text-3xl motion-safe:animate-pulse" aria-hidden="true">📸</span>
        <p role="status">Loading memories...</p>
      </ReceiverState>
    );
  }

  return <MemoriesExperience records={records} occasion={occasion || savedOccasion} />;
}

export default function MemoriesViewer({ userId, previewCards, occasion, onExitPreview }) {
  return previewCards
    ? <MemoriesExperience records={previewCards} occasion={occasion} onExitPreview={onExitPreview} />
    : <SavedMemories key={userId} userId={userId} occasion={occasion} />;
}
