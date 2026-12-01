import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

const ChaseMyHeart = lazy(() => import("../games/ChaseMyHeart"));
const LetterReader = lazy(() => import("../letter/LetterReader"));
const PuzzleGame = lazy(() => import("../games/PuzzleGame"));
const MemoriesViewer = lazy(() => import("../memories/MemoriesViewer"));
const EatMeGame = lazy(() => import("../games/EatMeGame"));
const InvitationViewer = lazy(() => import("../invitation/InvitationViewer"));

const ENVELOPE_SECRET = "i";
const ENDING_TEXT = "Thank you so much, see you later! 😘";

function RouteFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center text-primary-text text-lg">
      Loading...
    </div>
  );
}

function EnvelopeGate() {
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const unlockTimerRef = useRef(null);
  const errorTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    };
  }, []);

  const openEnvelope = () => {
    if (!isOpen) setIsOpen(true);
  };

  const submitPassword = () => {
    if (password === ENVELOPE_SECRET) {
      setError(false);
      setUnlocked(true);
      if (unlockTimerRef.current) clearTimeout(unlockTimerRef.current);
      unlockTimerRef.current = setTimeout(() => setShowNext(true), 1200);
    } else {
      setError(true);
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
      errorTimerRef.current = setTimeout(() => setError(false), 600);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-200 via-rose-100 to-pink-300 overflow-hidden">
      <AnimatePresence>
        {!showNext && (
          <motion.div
            animate={
              unlocked
                ? { y: -500, opacity: 0, scale: 0.8 }
                : { y: 0, opacity: 1 }
            }
            transition={{ duration: 1.2, ease: "easeInOut" }}
          >
            <motion.div
              onClick={openEnvelope}
              whileHover={{ rotateX: 8, rotateY: -8, scale: 1.03 }}
              className="relative w-72 h-48 cursor-pointer perspective-[1200px]"
            >
              {/* Body */}
              <div className="absolute inset-0 bg-white rounded-xl shadow-xl border border-pink-300 pointer-events-none" />

              {/* Left Fold */}
              <div
                className="absolute inset-y-0 left-0 w-1/2 bg-pink-100 rounded-l-xl pointer-events-none"
                style={{ clipPath: "polygon(0 0, 100% 50%, 0 100%)" }}
              />

              {/* Right Fold */}
              <div
                className="absolute inset-y-0 right-0 w-1/2 bg-pink-100 rounded-r-xl pointer-events-none"
                style={{ clipPath: "polygon(100% 0, 0 50%, 100% 100%)" }}
              />

              {/* Top Flap */}
              <motion.div
                animate={{ rotateX: isOpen ? -160 : 0 }}
                transition={{ duration: 0.8, ease: "easeInOut" }}
                className="absolute top-0 left-0 w-full h-1/2 bg-pink-200 shadow-md pointer-events-none"
                style={{
                  clipPath: "polygon(0 0, 50% 100%, 100% 0)",
                  transformOrigin: "top",
                }}
              />

              {/* Heart Seal */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-10 h-10 bg-pink-500 rotate-45 rounded-sm shadow-lg flex items-center justify-center">
                  <span className="-rotate-45 text-white text-lg">❤</span>
                </div>
              </div>

              {/* Password Content */}
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={(event) => event.stopPropagation()}
                  className="absolute inset-0 flex flex-col items-center justify-center px-6 z-20"
                >
                  <p className="text-pink-600 font-semibold mb-2 text-sm">
                    Enter the secret 💕
                  </p>

                  <div className="relative w-full">
                    <motion.input
                      animate={error ? { x: [-8, 8, -6, 6, 0] } : {}}
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") submitPassword();
                      }}
                      className={`w-full px-3 py-2 pr-10 rounded-md text-sm bg-white text-pink-700 border outline-none ${
                        error ? "border-red-400" : "border-pink-300"
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide secret" : "Show secret"}
                      className="absolute inset-y-0 right-2 flex items-center text-pink-500 text-sm bg-transparent border-0 p-0"
                    >
                      {showPassword ? "🙈" : "👁️"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={submitPassword}
                    className="mt-3 px-4 py-1.5 text-sm rounded-full bg-pink-500 text-white hover:bg-pink-600 transition"
                  >
                    Open 💗
                  </button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showNext && (
          <Suspense fallback={<RouteFallback />}>
            <ChaseMyHeart />
          </Suspense>
        )}
      </AnimatePresence>
    </div>
  );
}

function EndingScreen() {
  const [displayedText, setDisplayedText] = useState("");
  const isTyping = displayedText.length < ENDING_TEXT.length;

  useEffect(() => {
    let currentIndex = 0;

    const timer = setInterval(() => {
      currentIndex += 1;
      setDisplayedText(ENDING_TEXT.slice(0, currentIndex));

      if (currentIndex >= ENDING_TEXT.length) {
        clearInterval(timer);
      }
    }, 30);

    return () => clearInterval(timer);
  }, []);

  return (
    <section className="bg-gradient-to-br from-primary-soft to-secondary-soft py-2 px-6 flex justify-center items-center min-h-screen">
      <div className="w-full md:w-200 md:text-7xl min-h-50 text-2xl md:min-h-150 p-6 rounded-2xl bg-surface-main border border-secondary-soft text-primary-text text-center flex justify-center items-center">
        <p className="whitespace-pre-wrap">
          {displayedText}
          {isTyping && <span className="animate-pulse">|</span>}
        </p>
      </div>
    </section>
  );
}

export default function ReceiverFlow() {
  const { giftId } = useParams();

  return (
    <main className="pt-6 md:px-6 bg-gradient-to-br from-primary-soft to-secondary-soft">
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<EnvelopeGate />} />
          <Route path="game1" element={<ChaseMyHeart />} />
          <Route path="introduction" element={<LetterReader userId={giftId} />} />
          <Route path="game2" element={<PuzzleGame userId={giftId} />} />
          <Route path="pictureMessage" element={<MemoriesViewer userId={giftId} />} />
          <Route path="game3" element={<EatMeGame />} />
          <Route path="finalMessage" element={<InvitationViewer userId={giftId} />} />
          <Route path="ending" element={<EndingScreen />} />
          <Route path="*" element={<Navigate to="." replace />} />
        </Routes>
      </Suspense>
    </main>
  );
}
