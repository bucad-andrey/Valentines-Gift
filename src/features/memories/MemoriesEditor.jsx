import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { auth, fetchLoveCards, saveLoveCard } from "../../lib/firebase";
import LoveCard from "./LoveCard";
import MemoriesViewer from "./MemoriesViewer";
import {
  MEMORY_CARD_COUNT,
  getMemoriesProgress,
  getMemoryCardStatus,
  getMemoryPrompts,
  validateMemoryImageFile,
} from "./memoriesUtils";

function createCards(records = []) {
  const byId = new Map(records.map((record) => [record.id, record]));
  return Array.from({ length: MEMORY_CARD_COUNT }, (_, index) => {
    const id = `card-${index}`;
    const message = byId.get(id)?.value ?? "";
    return {
      id,
      message,
      imageUrl: byId.get(id)?.image ?? null,
      imageFile: null,
      savedImageFile: null,
      savedSnapshot: { message },
      side: "front",
      dirty: false,
      error: null,
    };
  });
}

function getCardContent(card) {
  return getMemoryCardStatus({
    message: card.message,
    imageUrl: card.imageUrl,
    localPreview: card.imageFile || card.savedImageFile,
  });
}

function useLoveCards(userId) {
  const [cards, setCards] = useState(() => createCards());
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadStatus, setLoadStatus] = useState("loading");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const saving = useRef(false);

  useEffect(() => {
    let cancelled = false;
    fetchLoveCards(userId).then(
      (records) => {
        if (cancelled) return;
        setCards(createCards(records));
        setLoadStatus("ready");
      },
      () => {
        if (!cancelled) setLoadStatus("error");
      },
    );
    return () => { cancelled = true; };
  }, [userId, loadAttempt]);

  function retryLoad() {
    setLoadStatus("loading");
    setLoadAttempt((attempt) => attempt + 1);
  }

  function updateCard(index, changes) {
    setCards((previous) => previous.map((card, slot) => {
      if (slot !== index) return card;
      const next = { ...card, ...changes };
      const savedMessage = next.savedSnapshot.message;
      next.dirty = Boolean(next.imageFile) || (
        next.message !== savedMessage && Boolean(next.message.trim() || savedMessage.trim())
      );
      return next;
    }));
  }

  function pickFile(index, file) {
    const { valid, error } = validateMemoryImageFile(file);
    updateCard(index, valid ? { imageFile: file, error: null } : { error });
  }

  function showAll(side) {
    setCards((previous) => previous.map((card) => ({ ...card, side })));
  }

  async function saveAllCards() {
    if (!userId || saving.current || loadStatus !== "ready") return;

    const dirtyCards = cards.filter((card) => card.dirty);
    const writableCards = dirtyCards.filter((card) => {
      const { hasImage, hasStory } = getCardContent(card);
      return hasImage || hasStory;
    });

    saving.current = true;
    setIsSaving(true);
    setSaveError(null);
    try {
      const results = await Promise.allSettled(writableCards.map((card) => saveLoveCard({
        userId,
        cardId: card.id,
        message: card.message,
        imageFile: card.imageFile,
      })));
      const savedById = new Map(writableCards
        .filter((_, index) => results[index].status === "fulfilled")
        .map((card) => [card.id, card]));
      const failed = savedById.size < writableCards.length;
      const needsRefresh = cards.some((card) => card.savedImageFile || savedById.get(card.id)?.imageFile);
      let imageUrls;
      let refreshFailed = false;

      if (needsRefresh) {
        try {
          const records = await fetchLoveCards(userId);
          imageUrls = new Map(records.map(({ id, image }) => [id, image]));
          refreshFailed = cards.some((card) => (
            (card.savedImageFile || savedById.get(card.id)?.imageFile) && !imageUrls.get(card.id)
          ));
        } catch {
          refreshFailed = true;
        }
      }

      setCards((previous) => previous.map((card) => {
        const saved = savedById.get(card.id);
        const savedFile = saved?.imageFile || card.savedImageFile;
        const refreshedUrl = savedFile ? imageUrls?.get(card.id) : null;
        return {
          ...card,
          imageUrl: refreshedUrl || card.imageUrl,
          savedImageFile: refreshedUrl ? null : savedFile,
          imageFile: saved ? null : card.imageFile,
          savedSnapshot: saved ? { message: saved.message } : card.savedSnapshot,
          dirty: saved ? false : card.dirty,
        };
      }));

      const errors = [];
      if (failed) errors.push("Some cards couldn’t be saved. Your edits are still here. Try again.");
      if (refreshFailed) errors.push("Your photos saved, but their links couldn’t be refreshed. Try again.");
      if (writableCards.length < dirtyCards.length) {
        errors.push("A saved story-only card needs a story or a photo before you can save changes to it.");
      }
      setSaveError(errors.join(" ") || null);
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  return { cards, loadStatus, retryLoad, isSaving, saveError, updateCard, pickFile, showAll, saveAllCards };
}

function MemoryTips({ dialog, birthday }) {
  return (
    <dialog
      ref={dialog}
      aria-labelledby="memory-tips-heading"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="m-auto w-[min(90vw,28rem)] rounded-2xl border border-border-soft bg-letter-paper p-0 shadow-2xl backdrop:bg-rose-950/35 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-6">
        <h2 id="memory-tips-heading" className="font-heading text-lg font-semibold text-rose-950">Memory Tips</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-text">
          <li>Pick a photo that reminds you of a specific moment together.</li>
          <li>{birthday ? "Write down a favorite birthday moment or add a wish for their year ahead." : "Tell them what made you laugh or why you still think about that day."}</li>
          <li>Preview the cards to see how they’ll flip and unlock for the receiver.</li>
        </ul>
        <form method="dialog">
          <button className="vg-btn-primary px-5 py-2 font-semibold text-white">Back to memories</button>
        </form>
      </div>
    </dialog>
  );
}

export default function MemoriesEditor({ occasion }) {
  const { cards, loadStatus, retryLoad, isSaving, saveError, updateCard, pickFile, showAll, saveAllCards } = useLoveCards(auth.currentUser?.uid);
  const [activeIndex, setActiveIndex] = useState(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const editorScroll = useRef(null);
  const memoryTips = useRef(null);
  const previewButton = useRef(null);
  const reducedMotion = useReducedMotion();
  const prompts = getMemoryPrompts(occasion);
  const previewCards = cards.map((card) => ({
    id: card.id,
    value: card.message,
    image: card.imageUrl,
    imageFile: card.imageFile || card.savedImageFile,
  }));
  const { totalSlots, filledCount, completeCount, dirtyCount, percent } = getMemoriesProgress(cards.map((card) => ({
    ...card,
    localPreview: card.imageFile || card.savedImageFile,
  })));
  const allStories = cards.every(({ side }) => side === "back");
  const status = isSaving ? "⏳ Saving cards..." : dirtyCount ? "○ Unsaved changes" : "✓ All cards saved";
  const shortStatus = isSaving ? "⏳ Saving..." : dirtyCount ? "● Unsaved changes" : "✓ All saved";
  const statusColors = dirtyCount || isSaving ? "bg-letter-amber-soft text-letter-amber" : "bg-letter-saved-soft text-green-800";
  const ready = loadStatus === "ready";

  useLayoutEffect(() => {
    if (isPreviewMode) {
      window.scrollTo(0, 0);
    } else if (editorScroll.current !== null) {
      window.scrollTo(0, editorScroll.current);
      previewButton.current?.focus({ preventScroll: true });
      editorScroll.current = null;
    }
  }, [isPreviewMode]);

  function openPreview() {
    editorScroll.current = window.scrollY;
    setIsPreviewMode(true);
  }

  if (isPreviewMode) {
    return (
      <motion.div initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.24 }}>
        <MemoriesViewer
          previewCards={previewCards}
          occasion={occasion}
          onExitPreview={() => setIsPreviewMode(false)}
        />
      </motion.div>
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-4 pb-28 sm:space-y-5 sm:pb-12">
      <header className="flex flex-wrap items-start justify-between gap-2.5 sm:items-center sm:gap-4">
        <div className="min-w-0">
          <span className="mb-2 hidden rounded-full border border-white/90 bg-white/65 px-3 py-1 text-xs font-semibold text-rose-900 sm:inline-flex">{prompts.eyebrow}</span>
          <h1 className="flex items-center gap-2 font-letter text-[1.85rem] leading-none text-rose-950 sm:text-5xl">
            <span className="sm:hidden">{prompts.mobileTitle}</span>
            <span className="hidden sm:inline">{prompts.title}</span>
            <img src="/letterHeart.png" alt="" className="h-7 w-8 shrink-0 rotate-6 object-contain" />
          </h1>
          <p className="mt-1.5 text-xs text-secondary-text sm:hidden">Tap 📷 Photo or ✍️ Story on any card</p>
          <p className="mt-2 hidden text-sm text-secondary-text sm:block">{prompts.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {ready && <span role="status" className={`hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex ${statusColors}`}>{status}</span>}
          <button
            ref={previewButton}
            type="button"
            disabled={!ready}
            className="vg-letter-button"
            onClick={openPreview}
          >
            <span className="sm:hidden">👁 Preview</span>
            <span className="hidden sm:inline">👁 Preview Receiver</span>
          </button>
          <button type="button" aria-label="Memory Tips" className="vg-letter-button aspect-square sm:hidden" onClick={() => memoryTips.current.showModal()}>?</button>
          <button
            type="button"
            onClick={saveAllCards}
            disabled={!ready || isSaving}
            className="vg-btn-primary hidden min-h-10 rounded-full px-4 text-sm font-semibold text-white disabled:opacity-50 sm:block"
          >
            Save All Cards ✓
          </button>
        </div>
      </header>

      {ready && (
        <div className="vg-letter-dock flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <div className="flex min-w-40 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs">
              <strong className="text-rose-950">{filledCount} / {totalSlots} memories added</strong>
              <span className="text-muted-text">{completeCount} photo + story complete</span>
            </div>
            <div role="progressbar" aria-label="Memories added" aria-valuemin={0} aria-valuemax={totalSlots} aria-valuenow={filledCount} className="h-2 overflow-hidden rounded-full bg-secondary-soft">
              <div className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="vg-letter-button"
              onClick={() => showAll(allStories ? "front" : "back")}
            >
              {allStories ? "📷 Show All Photos" : "✍️ Flip All to Stories"}
            </button>
            <button type="button" className="vg-letter-button hidden sm:inline-flex" onClick={() => memoryTips.current.showModal()}>? Memory Tips</button>
          </div>
        </div>
      )}

      {loadStatus === "error" && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-error">
          <p>We couldn’t load your memories. Try again to open your saved cards.</p>
          <button type="button" className="vg-letter-button" onClick={retryLoad}>Try Again</button>
        </div>
      )}
      {saveError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-error">
          <p>{saveError}</p>
          <button type="button" className="vg-letter-button" onClick={saveAllCards} disabled={isSaving}>Try Again</button>
        </div>
      )}

      {loadStatus !== "error" && (
        <div aria-busy={!ready} className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {!ready && <p role="status" className="sr-only">Loading your memories...</p>}
          {cards.map((card, index) => ready ? (
            <LoveCard
              key={card.id || index}
              mode="edit"
              index={index}
              card={card}
              starters={prompts.starters}
              isActive={activeIndex === index}
              isSaving={isSaving}
              onActivate={() => setActiveIndex(index)}
              onSideChange={(side) => updateCard(index, { side })}
              onMessageChange={(message) => updateCard(index, { message })}
              onPickFile={(file) => pickFile(index, file)}
              onDiscard={() => updateCard(index, { imageFile: null, error: null })}
              onDismissError={() => updateCard(index, { error: null })}
            />
          ) : (
            <div key={card.id} aria-hidden="true" className="space-y-3 rounded-[26px] border border-border-soft bg-letter-paper/80 p-4 motion-safe:animate-pulse">
              <div className="h-7 w-1/2 rounded-full bg-primary-soft" />
              <div className="h-[286px] rounded-2xl bg-linear-to-br from-blush-surface via-primary-soft to-secondary-soft sm:h-[300px]" />
            </div>
          ))}
        </div>
      )}

      {ready && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-border-soft bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
          <div className="text-xs">
            <p className="font-semibold text-rose-950">{filledCount} / {totalSlots} memories</p>
            <p role="status" className={isSaving || dirtyCount ? "text-letter-amber" : "text-green-800"}>{shortStatus}</p>
          </div>
          <button type="button" className="vg-btn-primary min-h-11 rounded-full px-5 text-sm font-semibold text-white disabled:opacity-50" onClick={saveAllCards} disabled={isSaving}>
            Save All ✓
          </button>
        </div>
      )}

      <MemoryTips dialog={memoryTips} birthday={occasion === "birthday"} />
    </section>
  );
}
