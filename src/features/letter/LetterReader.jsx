import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { subscribeToMessage } from "../../lib/firebase";
import LetterDecor from "./LetterDecor";

const MAX_PAGE_HEIGHT = 500;
const TYPING_INTERVAL_MS = 60;

function measurePages(rawText, measureEl) {
  if (!rawText) return [];
  if (!measureEl) return [rawText];

  const tokens = rawText.split(/(\s+)/);
  const newPages = [];
  let buffer = "";

  tokens.forEach((token) => {
    const candidate = buffer + token;
    measureEl.innerText = candidate;

    if (measureEl.scrollHeight > MAX_PAGE_HEIGHT) {
      if (!buffer.trim()) {
        let partial = "";
        for (let i = 0; i < token.length; i += 1) {
          const next = partial + token[i];
          measureEl.innerText = `${next}-`;

          if (measureEl.scrollHeight > MAX_PAGE_HEIGHT) {
            newPages.push(`${partial}-`);
            buffer = token.slice(i);
            return;
          }
          partial = next;
        }
      } else {
        newPages.push(buffer);
        buffer = token;
      }
    } else {
      buffer = candidate;
    }
  });

  if (buffer) newPages.push(buffer);
  return newPages;
}

export default function LetterReader({ userId }) {
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [typing, setTyping] = useState({
    pageKey: "",
    charCount: 0,
    skipped: false,
  });

  const typingIntervalRef = useRef(null);
  const measureRef = useRef(null);
  const navigate = useNavigate();

  const currentText = pages[currentPage] || "";
  const pageKey = `${currentPage}:${currentText}`;
  const isCurrentTyping = typing.pageKey === pageKey;
  const hasSkipped = isCurrentTyping && typing.skipped;
  const charCount = isCurrentTyping ? typing.charCount : 0;
  const animatedText = hasSkipped
    ? currentText
    : currentText.slice(0, charCount);
  const canNavigate =
    hasSkipped || (currentText.length > 0 && animatedText.length >= currentText.length);

  // Subscribe to the sender's letter in Firestore and paginate on update.
  useEffect(() => {
    if (!userId) return undefined;

    const unsubscribe = subscribeToMessage(
      userId,
      (value) => {
        const nextPages = measurePages(value, measureRef.current);
        setPages(nextPages);
        setCurrentPage(0);
      },
      (error) => console.error("Failed to subscribe to message:", error)
    );

    return () => {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
      unsubscribe();
    };
  }, [userId]);

  // Type out the active page character by character.
  useEffect(() => {
    if (!currentText) return undefined;

    let index = 0;

    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current);
    }

    typingIntervalRef.current = setInterval(() => {
      index += 1;
      setTyping((prev) => {
        if (prev.pageKey === pageKey && prev.skipped) {
          return prev;
        }
        return { pageKey, charCount: index, skipped: false };
      });

      if (index >= currentText.length) {
        clearInterval(typingIntervalRef.current);
      }
    }, TYPING_INTERVAL_MS);

    return () => {
      if (typingIntervalRef.current) {
        clearInterval(typingIntervalRef.current);
      }
    };
  }, [pageKey, currentText]);

  const handleSkip = () => {
    if (hasSkipped) return;

    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current);
    }

    setTyping({ pageKey, charCount: currentText.length, skipped: true });
  };

  const nextPage = () => {
    if (currentPage < pages.length - 1) {
      setCurrentPage((prev) => prev + 1);
    } else {
      navigate("../game2");
    }
  };

  const prevPage = () => {
    if (currentPage > 0) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  return (
    <section className="w-full min-h-screen md:flex flex-col items-center">
      <div className="block lg:flex justify-center items-center relative">
        <img
          src="/letterBG.svg"
          alt="Letter Background"
          className="w-[400px] h-auto object-contain block lg:w-[700px] lg:h-[650px]"
        />

        <LetterDecor styling="absolute inset-0 z-20 pointer-events-none flex justify-center" />

        {pages.length > 0 && (
          <div className="absolute top-6 right-8 text-sm text-gray-700 bg-white/70 px-3 py-1 rounded-full shadow">
            {currentPage + 1}/{pages.length}
          </div>
        )}

        {/* Hidden measurement element with matching typography and dimensions */}
        <div
          ref={measureRef}
          aria-hidden="true"
          className="invisible pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-screen md:w-[400px] p-16 mg:p-8 pt-16 md:pt-3 font-[Patrick_Hand] text-lg leading-6 mg:leading-8 tracking-wide whitespace-pre-wrap"
        />

        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-screen md:w-[400px] p-16 mg:p-8 pt-16 md:pt-3 font-[Patrick_Hand] text-lg leading-6 mg:leading-8 tracking-wide text-black whitespace-pre-wrap">
          {animatedText}
        </div>
      </div>

      <div className="flex gap-4 mt-10 overflow-scroll relative md:absolute md:bottom-1 md:overflow-hidden">
        <button
          type="button"
          onClick={handleSkip}
          disabled={canNavigate || pages.length === 0}
          className="px-3 py-2 bg-gray-300 rounded disabled:hidden"
        >
          Skip
        </button>

        {canNavigate && (
          <>
            <button
              type="button"
              onClick={prevPage}
              className="px-3 py-2 bg-gray-300 rounded disabled:opacity-50"
              disabled={currentPage === 0}
            >
              Prev
            </button>
            <button
              type="button"
              onClick={nextPage}
              className="px-3 py-2 bg-gray-300 rounded disabled:opacity-50"
            >
              Next
            </button>
          </>
        )}
      </div>
    </section>
  );
}
