import { useEffect, useState } from "react";
import { auth, fetchMessage, saveMessage } from "../../lib/firebase";
import Guide from "../../shared/Guide";
import LetterDecor from "./LetterDecor";
import { splitText } from "./letterUtils";

const CHARS_PER_PAGE = 300;
const LETTER_STORAGE_KEY = "letterSent";

function useLetter(initialText = "") {
  const [text, setText] = useState(initialText);
  const [requestedPage, setCurrentPage] = useState(0);

  const pages = splitText(text, CHARS_PER_PAGE);
  const currentPage = Math.min(requestedPage, pages.length - 1);

  const updatePage = (value) => {
    const before = text.slice(0, currentPage * CHARS_PER_PAGE);
    const after = text.slice((currentPage + 1) * CHARS_PER_PAGE);
    setText(before + value + after);
  };

  const nextPage = () =>
    setCurrentPage(Math.min(currentPage + 1, pages.length - 1));

  const prevPage = () => setCurrentPage(Math.max(currentPage - 1, 0));

  return {
    text,
    setText,
    pages,
    currentPage,
    updatePage,
    nextPage,
    prevPage,
  };
}

export default function LetterEditor() {
  const {
    text,
    setText,
    pages,
    currentPage,
    updatePage,
    nextPage,
    prevPage,
  } = useLetter("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadMessage = async () => {
      const userId = auth?.currentUser?.uid || null;
      const msg = await fetchMessage(userId);
      if (!cancelled) {
        setText(msg);
      }
    };

    loadMessage();
    return () => {
      cancelled = true;
    };
  }, [setText]);

  useEffect(() => {
    localStorage.setItem(LETTER_STORAGE_KEY, text);
  }, [text]);

  const handleSave = async () => {
    if (!auth.currentUser?.uid) return;

    setIsSaving(true);
    setSaveStatus(null);

    try {
      await saveMessage({
        userId: auth.currentUser.uid,
        message: text,
      });
      setSaveStatus("success");
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="w-full min-h-screen lg:flex flex-col items-center">
      <Guide topic="letter" />

      <div className="relative flex justify-center items-center">
        <img
          src="/letterBG.svg"
          alt="Letter Background"
          className="w-[400px] h-auto object-contain block pointer-events-none lg:w-[700px] lg:h-[650px]"
        />

        <LetterDecor styling="absolute inset-0 z-20 pointer-events-none flex justify-center" />

        <div className="absolute top-1 right-2 lg:right-40 md:right-45 text-sm text-gray-700 bg-white/70 px-3 py-1 rounded-full shadow">
          {currentPage + 1}/{pages.length}
        </div>

        <textarea
          value={pages[currentPage] || ""}
          onChange={(e) => updatePage(e.target.value)}
          className="z-40 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-screen md:w-[400px] p-16 mg:p-3 pt-16 md:pt-3 rounded-xl text-black outline-none font-[Patrick_Hand] text-lg leading-6 mg:leading-8 tracking-wide bg-transparent overflow-y-auto resize-none"
        />
      </div>

      <div className="flex gap-4 mt-5 relative md:bottom-15 md:justify-center md:z-30 lg:absolute lg:overflow-hidden lg:bottom-1">
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="px-4 py-2 bg-green-500 text-white rounded disabled:opacity-80"
        >
          {isSaving ? "Saving..." : "Save"}
        </button>

        {pages.length > 1 && (
          <div className="flex items-center gap-2 ml-4">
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
              disabled={currentPage === pages.length - 1}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {saveStatus === "success" && (
        <p className="mt-2 text-green-600 md:absolute md:bottom-20 md:right-90 lg:right-1/2 z-50">
          Saved successfully
        </p>
      )}
      {saveStatus === "error" && (
        <p className="mt-2 text-red-600 md:absolute md:bottom-20 md:right-90 lg:right-1/2 z-50">
          Save failed
        </p>
      )}
    </section>
  );
}
