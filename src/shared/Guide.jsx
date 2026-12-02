import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const DEFAULT_GUIDE_TEXT =
  "You should put the reason why you send the link. This should not be boring, I recommend to make your message funny or romantic --better if both--.".toUpperCase();

const GUIDE_COPY = {
  letter: DEFAULT_GUIDE_TEXT,
  memories: DEFAULT_GUIDE_TEXT,
  invitation: DEFAULT_GUIDE_TEXT,
  share: DEFAULT_GUIDE_TEXT,
};

function GuideTrigger({ onClick, className = "" }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      aria-label="Open guide"
      className={`
        w-11 h-11
        rounded-full
        bg-primary
        text-white
        shadow-lg
        border border-rose-300/60
        flex items-center justify-center
        text-lg font-bold
        backdrop-blur-sm
        hover:bg-primary-hover
        ${className}
      `}
    >
      ?
    </motion.button>
  );
}

function GuideModal({ isOpen, onClose, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleEsc = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="pointer-events-auto bg-white rounded-xl shadow-xl p-6 max-w-md w-[90%] text-center"
            >
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default function Guide({ topic = "letter", guideText }) {
  const [isOpen, setIsOpen] = useState(false);

  const openGuide = useCallback(() => setIsOpen(true), []);
  const closeGuide = useCallback(() => setIsOpen(false), []);

  const resolvedText = guideText ?? GUIDE_COPY[topic] ?? DEFAULT_GUIDE_TEXT;

  return (
    <>
      <GuideTrigger onClick={openGuide} className="guide" />

      <GuideModal isOpen={isOpen} onClose={closeGuide}>
        <p className="text-green-500">{resolvedText}</p>
      </GuideModal>
    </>
  );
}
