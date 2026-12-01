import { useState } from "react";
import { splitText } from "./letter.utils";

const CHARS_PER_PAGE = 300;

// FUNCTIONALITY: manage letter state and pagination
export function useLetter(initialText = "") {
  const [text, setText] = useState(initialText);
  const [requestedPage, setCurrentPage] = useState(0);
  const pages = splitText(text, CHARS_PER_PAGE);
  const currentPage = Math.min(requestedPage, pages.length - 1);

  // FUNCTIONALITY: recompute pages when text changes
  if (requestedPage !== currentPage) {
    setCurrentPage(currentPage);
  }
  

  // FUNCTIONALITY: update current page text
  const updatePage = (value) => {
    const before = text.slice(0, currentPage * CHARS_PER_PAGE);
    const after = text.slice((currentPage + 1) * CHARS_PER_PAGE);

    setText(before + value + after);
  };

  // FUNCTIONALITY: navigation
  const nextPage = () =>
    setCurrentPage((p) => Math.min(p + 1, pages.length - 1));

  const prevPage = () =>
    setCurrentPage((p) => Math.max(p - 1, 0));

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
