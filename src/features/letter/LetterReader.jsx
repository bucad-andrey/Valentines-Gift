import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { subscribeToMessage } from "../../lib/firebase";
import LetterStationeryFrame from "./LetterDecor";
import { CHARS_PER_PAGE, REVEAL_INTERVAL_MS } from "./letterUtils";

const handwriting = "vg-letter-handwriting h-[224px] whitespace-pre-wrap wrap-anywhere sm:h-[306px]";
const graphemes = new Intl.Segmenter();
const trailingLineMarker = "\u200b";

function measurePages(text, element, height) {
  if (!text.trim()) return [];

  const boundaries = Array.from(graphemes.segment(text), ({ index }) => index);
  boundaries.push(text.length);
  const pages = [];
  const lastBoundary = boundaries.length - 1;
  let start = 0;

  while (start < lastBoundary) {
    const fits = (end) => {
      element.textContent = text.slice(boundaries[start], boundaries[end]) + trailingLineMarker;
      return element.scrollHeight <= height;
    };
    let low = start + 1;
    let high = Math.min(start + CHARS_PER_PAGE, lastBoundary);

    while (high < lastBoundary && fits(high)) {
      low = high + 1;
      high = Math.min(start + 2 * (high - start), lastBoundary);
    }

    while (low <= high) {
      const middle = Math.floor((low + high) / 2);
      if (fits(middle)) low = middle + 1;
      else high = middle - 1;
    }

    let end = Math.max(start + 1, high);
    const candidate = text.slice(boundaries[start], boundaries[end]);
    if (end < lastBoundary && /\S/u.test(candidate.at(-1)) && /\S/u.test(text[boundaries[end]])) {
      // Prefer a nearby word boundary while still filling pages of long unbroken text.
      const wordStart = candidate.search(/\S+$/u);
      if (wordStart > candidate.length * 0.8) end = boundaries.indexOf(boundaries[start] + wordStart);
    }

    pages.push({ offset: boundaries[start], text: text.slice(boundaries[start], boundaries[end]) });
    start = end;
  }

  element.textContent = "";
  return pages;
}

function useMeasuredPages(text, canvas, measurement) {
  const [pages, setPages] = useState([]);

  useLayoutEffect(() => {
    const paper = canvas.current;
    const element = measurement.current;
    if (!paper || !element) return undefined;

    let active = true;
    const paginate = () => {
      if (active && paper.clientWidth && paper.clientHeight) {
        const next = measurePages(text, element, paper.clientHeight);
        setPages((previous) => previous.length === next.length && previous.every((page, index) => page.text === next[index].text)
          ? previous : next);
      }
    };

    const observer = new ResizeObserver(paginate);
    observer.observe(paper);
    document.fonts?.addEventListener("loadingdone", paginate);
    document.fonts?.ready.then(paginate);

    return () => {
      active = false;
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", paginate);
    };
  }, [text, canvas, measurement]);

  return pages;
}

function useLetterReveal(text, pageKey) {
  const reducedMotion = useReducedMotion();
  const [playback, setPlayback] = useState({ pageKey: "", visibleLength: 0 });
  const [reactionPulse, setReactionPulse] = useState(0);
  const timer = useRef(null);
  const visibleLength = playback.pageKey === pageKey ? playback.visibleLength : 0;
  const isTyping = !reducedMotion && visibleLength < text.length;

  useEffect(() => {
    if (!text || reducedMotion) return undefined;
    const segments = graphemes.segment(text)[Symbol.iterator]();

    const interval = setInterval(() => {
      const { value } = segments.next();
      const length = value.index + value.segment.length;
      setPlayback({ pageKey, visibleLength: length });

      if (length === text.length) {
        clearInterval(interval);
        setReactionPulse((pulse) => pulse + 1);
      }
    }, REVEAL_INTERVAL_MS);
    timer.current = interval;

    return () => { clearInterval(interval); };
  }, [text, pageKey, reducedMotion]);

  function skip() {
    clearInterval(timer.current);
    setPlayback({ pageKey, visibleLength: text.length });
    setReactionPulse((pulse) => pulse + 1);
  }

  return { isTyping, skip, reactionPulse, visibleText: isTyping ? text.slice(0, visibleLength) : text };
}

export default function LetterReader({ userId, isPreview = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const draft = isPreview && location.state?.letterDraft?.userId === userId ? location.state?.letterDraft : null;
  const [message, setMessage] = useState({ userId: null, text: "" });
  const [offset, setOffset] = useState(0);
  const [replay, setReplay] = useState(0);
  const canvas = useRef(null);
  const measurement = useRef(null);
  const text = draft?.text ?? (message.userId === userId ? message.text : "");
  const loading = !draft && Boolean(userId) && message.userId !== userId;
  const pages = useMeasuredPages(text, canvas, measurement);
  const currentIndex = Math.max(0, pages.findLastIndex((page) => page.offset <= offset));
  const current = pages[currentIndex];
  const pageText = current?.text ?? "";
  const last = currentIndex >= pages.length - 1;
  const pending = loading || (!current && Boolean(text.trim()));
  const { isTyping, skip, reactionPulse, visibleText } = useLetterReveal(pageText, `${current?.offset ?? 0}:${pageText}:${replay}`);

  useEffect(() => {
    if (!userId || draft) return undefined;
    return subscribeToMessage(userId, (value) => {
      setMessage({ userId, text: value });
      setOffset(0);
    }, () => {
      setMessage({ userId, text: "" });
      setOffset(0);
    });
  }, [userId, draft]);

  function backToEditor(event) {
    event.preventDefault();
    navigate("/letter", { state: draft ? { letterDraft: draft } : undefined });
  }

  function movePage(index) {
    setOffset(pages[index].offset);
    setReplay((value) => value + 1);
  }

  return (
    <section className={`mx-auto w-full max-w-4xl px-4 pb-10 pt-2 sm:px-6 sm:pt-5 ${isPreview ? "min-h-[calc(100svh-6rem)]" : "min-h-[calc(100svh-1.5rem)]"}`}>
      <header className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:mb-6 sm:grid-cols-[1fr_auto_1fr]">
        {isPreview && <Link to="/letter" onClick={backToEditor} className="vg-letter-button col-start-1 row-start-1 justify-self-start">← Back to Editor</Link>}
        <h1 className={`justify-self-center rounded-full border border-border-soft bg-white/70 px-3 py-2 text-center text-xs font-semibold text-rose-950 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:px-5 sm:text-sm ${isPreview ? "col-span-2 row-start-2" : "col-start-1 row-start-1"}`}>
          💌 Step 3 of 7 · A Letter For You
        </h1>
        <span className="col-start-2 row-start-1 inline-flex items-center gap-2 justify-self-end rounded-full border border-border-soft bg-white/70 px-2.5 py-2 text-xs font-semibold tabular-nums text-rose-950 sm:col-start-3">
          <span aria-hidden="true" className="hidden max-w-14 truncate text-primary-hover min-[365px]:inline sm:max-w-24">{pages.map((_, index) => index === currentIndex ? "●" : "○").join(" ")}</span>
          <span aria-label={`Page ${currentIndex + 1} of ${Math.max(1, pages.length)}`}>{currentIndex + 1} / {Math.max(1, pages.length)}</span>
        </span>
      </header>

      <LetterStationeryFrame reactionPulse={reactionPulse}>
        <div className="px-4 pt-4 sm:px-12 sm:pt-6">
          <div ref={canvas} className="vg-ruled-mobile relative h-[224px] sm:h-[306px]">
            <div ref={measurement} aria-hidden="true" className={`${handwriting} invisible pointer-events-none absolute inset-0 overflow-hidden`} />
            <p aria-hidden={isTyping ? "true" : undefined} className={handwriting}>
              {visibleText}
              {isTyping && <span className="vg-caret" />}
              {pageText && trailingLineMarker}
              {!pageText && (pending ? "Opening your letter…" : "There’s no letter on this sheet yet. You can still keep exploring your gift.")}
            </p>
          </div>
          <p className="flex min-h-14 items-center border-t border-letter-rule text-xs font-medium leading-relaxed text-rose-900 sm:min-h-12 sm:text-sm">
            {isTyping ? "✨ Tap anywhere on the paper to reveal this page immediately" : pageText && (last
              ? isPreview ? "💕 End of letter preview" : "💕 End of letter — ready for the Puzzle mini-game!"
              : "✨ Ready for the next page")}
          </p>
          {isTyping && <button type="button" onClick={skip} aria-label="Reveal this page immediately" className="absolute inset-0 z-10 rounded-[inherit]" />}
        </div>
      </LetterStationeryFrame>
      <div className="vg-letter-dock mt-7 flex flex-wrap items-center justify-between gap-2">
        {isTyping ? (
          <button type="button" onClick={skip} className="vg-letter-button ml-auto">Skip Typing ⏩</button>
        ) : (
          <>
            <button type="button" onClick={() => movePage(currentIndex - 1)} disabled={currentIndex === 0} className="vg-letter-button">← Prev Page</button>
            {pageText && <button type="button" onClick={() => setReplay((value) => value + 1)} className="vg-letter-button">↻ Replay</button>}
            {last && isPreview
              ? <Link to="/letter" onClick={backToEditor} className="vg-letter-button">Back to Editor</Link>
              : <button
                type="button"
                disabled={pending}
                onClick={() => last ? navigate("../game2", { relative: "path" }) : movePage(currentIndex + 1)}
                className="vg-btn-primary min-h-10 px-4 py-2 text-sm disabled:opacity-50"
              >
                {last ? "Continue to Puzzle 🧩 →" : "Next Page →"}
              </button>}
          </>
        )}
      </div>
    </section>
  );
}
