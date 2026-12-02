import { useState } from "react";
import { motion } from "framer-motion";
import { createAmbientEmojis } from "../auth/authUtils";
import { OCCASIONS } from "./studioUtils";

const ONBOARDING_EMOJIS = createAmbientEmojis(7);
const CHOICE_LIST = [OCCASIONS.date, OCCASIONS.birthday];

export default function OccasionOnboarding({
  displayName,
  onConfirm,
  onLogout,
  saving = false,
  error = "",
}) {
  const [selected, setSelected] = useState("date");
  const activeConfig = OCCASIONS[selected];

  const handleContinue = () => {
    if (saving) return;
    onConfirm(selected);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-primary-soft via-blush-surface to-secondary-soft text-primary-text flex flex-col">
      {/* Subtle floating ambient emojis */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none z-0"
        aria-hidden="true"
      >
        {ONBOARDING_EMOJIS.map((item) => (
          <span
            key={item.id}
            className="ambient-emoji"
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              fontSize: `${item.size}px`,
              "--emoji-opacity": item.opacity,
              "--emoji-duration": `${item.duration}s`,
              "--emoji-delay": `${item.delay}s`,
              "--emoji-drift": `${item.drift}px`,
            }}
          >
            {item.char}
          </span>
        ))}
      </div>

      {/* Minimal Top Bar — focused onboarding without full nav yet */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden="true">
            💕
          </span>
          <span className="font-[Patrick_Hand] text-2xl sm:text-3xl font-bold text-primary-text">
            Valentine&apos;s Gift
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="px-4 py-2 rounded-xl bg-white/85 border border-border-soft text-xs sm:text-sm font-semibold text-primary-hover hover:bg-primary-soft/60 transition shadow-xs"
        >
          Log Out
        </button>
      </header>

      {/* Main Centered Greeting & Choice Cards */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 pb-12 pt-2">
        <div className="w-full max-w-4xl text-center space-y-7 sm:space-y-9">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-3"
          >
            <span className="inline-block px-3.5 py-1 rounded-full bg-white/80 border border-border-soft text-[11px] font-semibold tracking-widest uppercase text-primary-hover">
              ✨ First-Time Setup
            </span>
            <h1 className="font-[Patrick_Hand] text-4xl sm:text-5xl md:text-[54px] font-bold text-primary-text leading-tight">
              Welcome, {displayName}!
            </h1>
            <p className="text-sm sm:text-base text-secondary-text max-w-xl mx-auto">
              What special surprise would you like to create today? Choose an
              occasion to personalize your studio.
            </p>
          </motion.div>

          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6"
            role="radiogroup"
            aria-label="Choose your gift occasion"
          >
            {CHOICE_LIST.map((option) => {
              const isSelected = selected === option.id;

              return (
                <motion.button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => setSelected(option.id)}
                  className={`text-left rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-4 border-2 transition ${
                    isSelected
                      ? "bg-white/95 border-primary shadow-[0_14px_34px_rgba(244,63,94,0.16)]"
                      : "bg-white/75 border-border-soft hover:bg-white/90"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl border border-border-soft ${
                        isSelected ? "bg-primary-soft" : "bg-blush-surface"
                      }`}
                      aria-hidden="true"
                    >
                      {option.emoji}
                    </span>

                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
                        isSelected
                          ? "border-primary bg-primary-soft"
                          : "border-border-soft bg-white"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-3 h-3 rounded-full bg-primary" />
                      )}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg sm:text-xl font-bold font-[Poppins] text-primary-text">
                      {option.label}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-text mt-1.5 leading-relaxed">
                      {option.onboardingDesc}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {option.onboardingTags.map((tag) => (
                      <span
                        key={tag}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          isSelected
                            ? "bg-primary-soft text-primary-hover"
                            : "bg-blush-surface text-secondary-text"
                        }`}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </motion.button>
              );
            })}
          </div>

          {error && (
            <p
              role="alert"
              className="max-w-md mx-auto text-xs sm:text-sm text-error bg-red-50 border border-red-200 rounded-xl px-4 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={handleContinue}
              disabled={saving}
              className="w-full sm:w-auto sm:min-w-[280px] px-8 py-3.5 rounded-2xl text-sm sm:text-base font-semibold text-white vg-btn-primary disabled:opacity-60"
            >
              {saving
                ? "Personalizing your studio..."
                : `Continue with ${activeConfig.label} →`}
            </button>
            <p className="text-xs text-muted-text">
              Don&apos;t worry — you can switch occasions anytime from your Home
              dashboard.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
