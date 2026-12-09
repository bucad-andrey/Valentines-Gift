import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { auth, fetchMessage, saveMessage } from "../../lib/firebase";
import LetterStationeryFrame from "./LetterDecor";
import {
  CHARS_PER_PAGE, MAX_PAGES, getLetterPrompts, getLetterStats, insertTextAtSelection,
  isNearPageLimit, shouldTriggerTypingReaction, splitEditableLetter,
} from "./letterUtils";

const STORAGE_KEY = "letterSent";
const button = "vg-letter-button";
const draftPages = (text) => splitEditableLetter(text).map((value) => ({ value, separator: "" }));
const letterText = (pages) => pages.map(({ value, separator }) => value ? separator + value : "").join("");

function useKeyboardDock(focused) {
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (!focused) return undefined;
    const viewport = window.visualViewport;
    const update = () => setOffset(viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0);
    update();
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [focused]);

  return offset;
}

function WritingTips({ dialog, birthday }) {
  return (
    <dialog
      ref={dialog}
      aria-labelledby="letter-tips"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="m-auto w-[min(90vw,28rem)] rounded-2xl border border-border-soft bg-letter-paper p-0 shadow-2xl backdrop:bg-rose-950/35 backdrop:backdrop-blur-sm"
    >
      <div className="space-y-4 p-6">
        <h2 id="letter-tips" className="font-heading text-lg font-semibold text-rose-950">Writing Tips</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-text">
          <li>Start with a small moment you remember sharing.</li>
          <li>Tell them what made that moment stick with you.</li>
          <li>{birthday ? "End with a wish for their year ahead." : "End with a simple invitation to spend time together."}</li>
        </ul>
        <form method="dialog"><button className="vg-btn-primary px-5 py-2">Back to writing</button></form>
      </div>
    </dialog>
  );
}

export default function LetterEditor({ occasion }) {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = auth.currentUser?.uid;
  const [returnedDraft] = useState(() => location.state?.letterDraft?.userId === userId ? location.state?.letterDraft : null);
  const [pages, setPages] = useState(() => returnedDraft?.pages ?? draftPages(""));
  const [pageIndex, setPageIndex] = useState(returnedDraft?.pageIndex ?? 0);
  const [pageTurn, setPageTurn] = useState({ id: 0, direction: 1 });
  const [savedText, setSavedText] = useState(returnedDraft?.savedText ?? null);
  const [loading, setLoading] = useState(!returnedDraft);
  const [saveStatus, setSaveStatus] = useState(returnedDraft?.saveStatus ?? "ready");
  const [focused, setFocused] = useState(false);
  const [reactionPulse, setReactionPulse] = useState(0);
  const reducedMotion = useReducedMotion();
  const textarea = useRef(null);
  const tips = useRef(null);
  const keystrokes = useRef(0);
  const saving = useRef(false);
  const mounted = useRef(false);
  const dockOffset = useKeyboardDock(focused);

  const pageText = pages[pageIndex].value;
  const text = letterText(pages);
  const stats = getLetterStats(text);
  const full = pageText.length >= CHARS_PER_PAGE;
  const nearLimit = isNearPageLimit(pageText);
  const canAdd = pages.length < MAX_PAGES;
  const hasNext = pageIndex < pages.length - 1;
  const birthday = occasion === "birthday";
  const kind = birthday ? "Birthday Letter" : "Love Letter";
  const { starters, warmth } = getLetterPrompts(occasion);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (returnedDraft && location.state?.letterDraft) {
      navigate("/letter", { replace: true, state: null });
    }
  }, [location.state, navigate, returnedDraft]);

  useEffect(() => {
    if (returnedDraft) return undefined;
    let cancelled = false;

    fetchMessage(userId)
      .then((message) => {
        if (cancelled) return;
        setPages(draftPages(message));
        if (message && localStorage.getItem(STORAGE_KEY) === message) setSaveStatus("idle");
      })
      .catch(() => { /* Browser storage can be unavailable. */ })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [returnedDraft, userId]);

  function updatePage(value, react = false) {
    const nextPages = pages.map((page, index) => index === pageIndex ? { ...page, value } : page);
    setPages(nextPages);
    try {
      localStorage.setItem(STORAGE_KEY, letterText(nextPages));
      setSaveStatus((status) => status === "error" || status === "saving" ? status : "idle");
    } catch {
      setSaveStatus((status) => status === "error" || status === "saving" ? status : "storage");
    }

    const reaction = shouldTriggerTypingReaction(pageText, value, keystrokes.current);
    keystrokes.current = react ? 0 : reaction.nextCount;
    if (react || reaction.trigger) setReactionPulse((pulse) => pulse + 1);
  }

  function turnPage(index) {
    if (index === pageIndex || index < 0 || index >= pages.length) return;
    setPageTurn(({ id }) => ({ id: id + 1, direction: Math.sign(index - pageIndex) }));
    setPageIndex(index);
    keystrokes.current = 0;
    if (textarea.current) textarea.current.scrollTop = 0;
  }

  function addPage() {
    if (!canAdd) return;
    setPages([...pages, { value: "", separator: "\n" }]);
    setPageTurn(({ id }) => ({ id: id + 1, direction: 1 }));
    setPageIndex(pages.length);
    keystrokes.current = 0;
    if (textarea.current) textarea.current.scrollTop = 0;
  }

  function insertChip(value, starter = false) {
    const field = textarea.current;
    if (!field || loading) return;
    const { selectionStart, selectionEnd } = field;
    const before = pageText.slice(0, selectionStart);
    const after = pageText.slice(selectionEnd);
    const prefix = before && !/\s$/u.test(before) ? " " : "";
    const suffix = starter || (after && !/^\s/u.test(after)) ? " " : "";
    const { nextText, nextCaret } = insertTextAtSelection(pageText, prefix + value + suffix, selectionStart, selectionEnd);
    if (nextText !== pageText && nextCaret > selectionStart + prefix.length) {
      updatePage(nextText, true);
      // The field stays mounted during page turns and chip insertion.
      field.value = nextText;
      field.setSelectionRange(nextCaret, nextCaret);
    }
    field.focus({ preventScroll: true });
  }

  async function handleSave() {
    if (saving.current || loading) return;
    saving.current = true;
    setSaveStatus("saving");

    try {
      await saveMessage({ userId, message: text });
      if (mounted.current) {
        setSavedText(text);
        setSaveStatus("idle");
        setReactionPulse((pulse) => pulse + 1);
      }
    } catch {
      if (mounted.current) setSaveStatus("error");
    } finally {
      saving.current = false;
    }
  }

  function openPreview(event) {
    event.preventDefault();
    navigate("/preview", { state: { letterDraft: { userId, pages, pageIndex, savedText, saveStatus, text } } });
  }

  function keepWriting(event) {
    if (focused) event.preventDefault();
  }

  const isSaving = saveStatus === "saving";
  const isSaved = savedText === text;
  const status = isSaving ? "⏳ Saving..." : saveStatus === "error" ? "Save failed · Retry" : isSaved
    ? "✓ Saved to gift" : loading ? "Loading letter…" : saveStatus === "storage" ? "Local draft unavailable"
    : saveStatus === "ready" ? "Ready to edit" : "◯ Draft saved locally";

  return (
    <section className="mx-auto w-full max-w-5xl pb-10 pt-1 sm:pt-5">
      <header className="mb-5 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-1.5 sm:mb-6 sm:gap-x-3">
        <div className="col-start-1 row-start-1">
          <p className="mb-1 hidden w-fit rounded-full border border-border-soft bg-white/65 px-3 py-1 text-xs font-semibold text-rose-900 sm:block">
            {birthday ? "🎂" : "💌"} Step 1 · {kind}
          </p>
          <h1 className="font-letter text-[28px] leading-none text-rose-950 min-[365px]:text-[32px] sm:text-5xl">
            <span className="hidden sm:inline">Write Your </span>{kind}
          </h1>
        </div>
        <div className="col-start-3 row-start-1 flex items-center gap-1.5">
          <Link to="/preview" onClick={loading || isSaving ? (event) => event.preventDefault() : openPreview} aria-disabled={loading || isSaving} className={button}>
            👁 <span>Preview<span className="hidden sm:inline"> Reveal</span></span>
          </Link>
          <button type="button" className={`${button} sm:hidden`} aria-label="Writing Tips" onClick={() => tips.current?.showModal()}>?</button>
        </div>
        <div className={`col-span-full row-start-2 grid overflow-hidden transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none sm:grid-rows-[1fr] sm:opacity-100 ${focused ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}>
          <p className="min-h-0 text-sm leading-7 text-muted-text sm:text-base">{birthday ? "Celebrate them with a memory and a wish." : "Start with a memory, a feeling, or a question you’ve wanted to ask."}</p>
        </div>
        <div className="col-span-full row-start-3 mt-1 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mt-0">
          <SaveStatus status={status} failed={saveStatus === "error"} saved={isSaved && !isSaving} onRetry={handleSave} />
        </div>
      </header>

      <LetterStationeryFrame focused={focused} reactionPulse={reactionPulse}>
        <div className="px-4 py-3 sm:px-10 sm:py-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-letter-rule pb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blush-surface px-2 py-1 text-xs font-semibold text-rose-900 sm:px-3">
              <span className={`size-2 rounded-full ${focused ? "bg-primary motion-safe:animate-pulse" : "bg-rose-300"}`} />
              {focused ? "Writing..." : "Ready"}
            </span>
            <div aria-label="Letter pages" className="vg-paper-scroll hidden min-w-0 flex-1 items-center justify-center-safe gap-1 overflow-x-auto sm:flex">
              {pages.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-current={index === pageIndex ? "page" : undefined}
                  className="shrink-0 rounded-full px-2.5 py-1.5 text-xs font-semibold text-rose-900 hover:bg-primary-soft aria-[current=page]:bg-primary-soft"
                  onClick={() => turnPage(index)}
                >Page {index + 1}</button>
              ))}
              {canAdd && <button type="button" disabled={loading} className={button} onClick={addPage}>+ Page</button>}
            </div>
            <div className={`flex items-center gap-2 text-xs font-semibold tabular-nums ${full ? "text-error" : nearLimit ? "text-letter-amber" : "text-rose-900"}`}>
              <progress aria-label="Page character capacity" value={pageText.length} max={CHARS_PER_PAGE} className="vg-letter-capacity h-2 w-14 sm:w-20" />
              {pageText.length} / {CHARS_PER_PAGE}
            </div>
          </div>

          {nearLimit && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-letter-amber-soft px-3 py-2 text-xs text-letter-amber">
              <p>{full && !hasNext && !canAdd ? "This sheet is full. You can edit any of your pages." : "✨ This page is almost full — keep your thought flowing on the next sheet!"}</p>
              {(hasNext || canAdd) && (
                <button type="button" onPointerDown={keepWriting} onClick={() => hasNext ? turnPage(pageIndex + 1) : addPage()} className="font-bold underline underline-offset-2">
                  {hasNext ? `Go to Page ${pageIndex + 2} →` : "Turn to New Page →"}
                </button>
              )}
            </div>
          )}

          <div className="relative mt-2 overflow-hidden rounded-md">
            <textarea
              ref={textarea}
              aria-label={`Letter page ${pageIndex + 1}`}
              value={pageText}
              disabled={loading}
              maxLength={CHARS_PER_PAGE}
              placeholder={loading ? "Opening your letter…" : "Start writing here…"}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(event) => updatePage(event.target.value)}
              rows={9}
              className={`vg-letter-handwriting vg-ruled-mobile vg-paper-scroll block w-full resize-none bg-transparent outline-none placeholder:text-rose-900/45 sm:h-[306px] ${focused ? "h-[220px]" : "h-[252px]"}`}
            />
            <AnimatePresence initial={false} mode="wait">
              {!reducedMotion && <motion.div
                key={pageTurn.id}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-letter-paper"
                initial={{ opacity: 0.7, x: pageTurn.direction * 12 }}
                animate={{ opacity: 0, x: 0 }}
                exit={{ opacity: 0.24, x: -pageTurn.direction * 8 }}
                transition={{ duration: 0.13 }}
              />}
            </AnimatePresence>
          </div>
          <p className="mt-2 text-xs tabular-nums text-muted-text">{stats.wordCount} {stats.wordCount === 1 ? "word" : "words"} · ~{stats.estimatedRevealSeconds}s receiver reveal</p>

          <div className="vg-paper-scroll -mx-1 mt-3 flex items-center gap-2 overflow-x-auto border-t border-letter-rule px-1 py-2">
            <span className="shrink-0 text-xs font-semibold text-rose-950">Spark ideas:</span>
            {[...warmth, ...starters].map((value, index) => (
              <button type="button" key={value} disabled={loading} onPointerDown={keepWriting} onClick={() => insertChip(value, index >= warmth.length)} className={`${button} shrink-0 whitespace-nowrap`}>
                {value}
              </button>
            ))}
          </div>
        </div>
      </LetterStationeryFrame>

      <div className={`vg-letter-dock mt-7 items-center gap-2 !p-2 ${focused ? "hidden sm:flex" : "flex"} flex-wrap sm:justify-between sm:!p-3`}>
        <div className="flex w-full items-center justify-between gap-1 sm:w-auto">
          <button type="button" className={button} onClick={() => turnPage(pageIndex - 1)} disabled={pageIndex === 0}>‹ Prev</button>
          <span className="whitespace-nowrap px-1 text-xs font-medium text-rose-950">Page {pageIndex + 1} of {pages.length}</span>
          <button type="button" className={button} onClick={() => turnPage(pageIndex + 1)} disabled={!hasNext}>Next ›</button>
          {canAdd && <button type="button" className={`${button} sm:hidden`} onClick={addPage} disabled={loading} aria-label="Add page">+</button>}
        </div>
        <button type="button" className={`${button} hidden sm:inline-flex`} onClick={() => tips.current?.showModal()}>? Writing Tips</button>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Link to="/preview" onClick={loading || isSaving ? (event) => event.preventDefault() : openPreview} aria-disabled={loading || isSaving} className={`${button} hidden sm:inline-flex`}>Preview</Link>
          <button type="button" className="vg-btn-primary min-h-10 w-full px-4 py-2 text-sm disabled:opacity-50 sm:w-auto" onClick={handleSave} disabled={loading || isSaving}>Save Letter ✓</button>
        </div>
      </div>

      {focused && (
        <div className="vg-letter-dock fixed inset-x-3 z-50 flex items-center justify-between gap-1 !p-1.5 sm:hidden" style={{ bottom: `calc(${dockOffset}px + max(8px, env(safe-area-inset-bottom)))` }}>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous page" className={button} disabled={pageIndex === 0} onPointerDown={keepWriting} onClick={() => turnPage(pageIndex - 1)}>‹</button>
            <span className="px-1 text-xs font-semibold tabular-nums text-rose-950">{pageIndex + 1}/{pages.length}</span>
            <button type="button" aria-label="Next page" className={button} disabled={!hasNext} onPointerDown={keepWriting} onClick={() => turnPage(pageIndex + 1)}>›</button>
            <button type="button" aria-label="Add page" className={button} disabled={!canAdd} onPointerDown={keepWriting} onClick={addPage}>+</button>
          </div>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Insert hearts" className={button} onPointerDown={keepWriting} onClick={() => insertChip("💕")}>💕</button>
            <button type="button" className="vg-btn-primary min-h-9 px-3 text-sm disabled:opacity-50" onPointerDown={keepWriting} onClick={handleSave} disabled={isSaving}>{isSaving ? "Saving…" : "Save"}</button>
          </div>
        </div>
      )}
      <WritingTips dialog={tips} birthday={birthday} />
    </section>
  );
}

function SaveStatus({ status, failed, saved, onRetry }) {
  const styling = "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold";
  return (
    <span role="status">
      {failed
        ? <button type="button" onClick={onRetry} className={`${styling} bg-red-50 text-error`}>{status}</button>
        : <span className={`${styling} ${saved ? "bg-letter-saved-soft text-green-800" : "bg-white/65 text-rose-900"}`}>{status}</span>}
    </span>
  );
}
