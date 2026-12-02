import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sendEmailVerification } from "firebase/auth";
import { auth, fetchGiftReadiness } from "../../lib/firebase";
import {
  computeGiftProgress,
  getOccasionConfig,
  OCCASIONS,
} from "./studioUtils";

function StatusBadge({ label, tone = "muted" }) {
  const toneClasses = {
    success: "bg-green-100 text-green-700",
    rose: "bg-primary-soft text-primary-hover",
    muted: "bg-blush-surface text-muted-text border border-border-soft",
  };

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
        toneClasses[tone] || toneClasses.muted
      }`}
    >
      {label}
    </span>
  );
}

function JourneyCard({
  emoji,
  title,
  badgeLabel,
  badgeTone,
  description,
  actionLabel,
  onClick,
  highlight = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-2xl p-5 flex flex-col justify-between gap-4 border transition hover:-translate-y-0.5 ${
        highlight
          ? "bg-blush-surface/95 border-primary shadow-[0_10px_28px_rgba(244,63,94,0.12)]"
          : "bg-white/90 border-border-soft shadow-[0_6px_22px_rgba(244,63,94,0.06)] hover:shadow-[0_10px_28px_rgba(244,63,94,0.10)]"
      }`}
    >
      <div className="flex items-center justify-between w-full gap-2">
        <span
          className="w-11 h-11 rounded-xl bg-primary-soft flex items-center justify-center text-xl shrink-0"
          aria-hidden="true"
        >
          {emoji}
        </span>
        <StatusBadge label={badgeLabel} tone={badgeTone} />
      </div>

      <div>
        <h3 className="font-[Poppins] font-semibold text-base sm:text-lg text-primary-text">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-muted-text mt-1 leading-relaxed">
          {description}
        </p>
      </div>

      <span className="text-xs sm:text-sm font-semibold text-primary-hover">
        {actionLabel} →
      </span>
    </button>
  );
}

export default function HomeDashboard({
  user,
  displayName,
  occasion,
  onSwitchOccasion,
  switchingOccasion = false,
}) {
  const navigate = useNavigate();
  const config = getOccasionConfig(occasion);

  const [readiness, setReadiness] = useState({
    hasLetter: false,
    memoryCount: 0,
    hasInvitation: false,
    hasPuzzle: false,
  });
  const [loadingReadiness, setLoadingReadiness] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState("");
  const [resendingVerify, setResendingVerify] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadReadiness = async () => {
      if (!user?.uid) {
        setLoadingReadiness(false);
        return;
      }

      try {
        const result = await fetchGiftReadiness(user.uid);
        if (!cancelled) {
          setReadiness(result);
        }
      } catch (err) {
        console.error("Failed to fetch gift readiness:", err);
      } finally {
        if (!cancelled) {
          setLoadingReadiness(false);
        }
      }
    };

    loadReadiness();
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const progress = computeGiftProgress(readiness);

  const nextCtaLabel = (() => {
    if (progress.isShareReady) return "Generate Share Link";
    if (progress.nextStepKey === "letter") return `Write ${config.letterTitle}`;
    if (progress.nextStepKey === "memories") return "Add Photo Memories";
    return config.invitationAction;
  })();

  const showVerifyBanner =
    Boolean(user) && !user.emailVerified && !bannerDismissed;

  const handleResendVerification = async () => {
    if (!auth.currentUser || resendingVerify) return;
    setResendingVerify(true);
    setVerifyStatus("");
    try {
      await sendEmailVerification(auth.currentUser);
      setVerifyStatus("Verification email sent! Check your inbox.");
    } catch {
      setVerifyStatus("Could not send right now. Please try again shortly.");
    } finally {
      setResendingVerify(false);
    }
  };

  const receiverStages = [
    "1 · Envelope",
    "2 · Heart Game",
    "3 · Letter",
    "4 · Puzzle",
    "5 · Memories",
    "6 · Snake Game",
    config.revealStageLabel,
  ];

  return (
    <div className="max-w-6xl mx-auto pb-14 space-y-5 sm:space-y-6 text-primary-text">
      {/* Dismissible Email Verification Reminder */}
      {showVerifyBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/80 backdrop-blur border border-border-focus/60 text-xs sm:text-sm text-secondary-text shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              ✉️ Please verify your email
              {user.email ? ` (${user.email})` : ""} to keep your studio secure.
            </span>
            {verifyStatus && (
              <span className="font-medium text-primary-hover">
                {verifyStatus}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resendingVerify}
              className="font-semibold text-primary-hover hover:underline disabled:opacity-60"
            >
              {resendingVerify ? "Sending..." : "Resend link"}
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss verification reminder"
              className="text-muted-text hover:text-primary-text px-1"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Hero Welcome & Live Gift Readiness Card */}
      <section className="bg-white/90 backdrop-blur-xl rounded-[28px] border border-border-soft shadow-[0_14px_36px_rgba(244,63,94,0.09)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-8">
        <div className="space-y-4 flex-1 min-w-0">
          {/* Live Occasion Switcher */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-full bg-primary-soft/90"
            role="group"
            aria-label="Switch gift occasion"
          >
            {[OCCASIONS.date, OCCASIONS.birthday].map((item) => {
              const isActive = item.id === config.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={switchingOccasion}
                  onClick={() => onSwitchOccasion(item.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                    isActive
                      ? "bg-white text-primary-hover shadow-xs"
                      : "text-muted-text hover:text-primary-hover"
                  }`}
                >
                  {item.emoji} {item.label}
                </button>
              );
            })}
          </div>

          <h1 className="font-[Patrick_Hand] text-3xl sm:text-4xl lg:text-[44px] font-bold text-primary-text leading-tight">
            {config.heroTitle(displayName)}
          </h1>

          <p className="text-sm sm:text-base text-muted-text max-w-xl leading-relaxed">
            {config.heroSubtitle}
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate(progress.nextRoute)}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl text-sm font-semibold text-white vg-btn-primary"
            >
              {nextCtaLabel} →
            </button>
            <button
              type="button"
              onClick={() => navigate("/preview")}
              className="w-full sm:w-auto px-5 py-3 rounded-2xl text-sm font-semibold text-primary-hover bg-white border border-border-soft hover:bg-primary-soft/40 transition"
            >
              Preview Letter
            </button>
          </div>
        </div>

        {/* Gift Readiness Progress Box */}
        <div className="w-full lg:w-88 shrink-0 rounded-2xl bg-blush-surface border border-border-soft p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-[Poppins] font-semibold text-sm text-primary-text">
              Gift Readiness
            </span>
            <StatusBadge
              label={
                loadingReadiness
                  ? "Checking..."
                  : `${progress.readyCount} / ${progress.totalRequired} Ready`
              }
              tone={progress.isShareReady ? "success" : "rose"}
            />
          </div>

          <div
            className="h-2.5 w-full rounded-full bg-primary-soft overflow-hidden"
            role="progressbar"
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Gift completion readiness"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${progress.percent}%` }}
            />
          </div>

          <ul className="space-y-2 text-xs sm:text-sm">
            <li className="flex items-center gap-2">
              <span
                className={
                  progress.hasLetter
                    ? "text-success font-bold"
                    : "text-muted-text"
                }
              >
                {progress.hasLetter ? "✓" : "○"}
              </span>
              <span
                className={
                  progress.hasLetter
                    ? "text-primary-text font-medium"
                    : "text-muted-text"
                }
              >
                {config.letterTitle}{" "}
                {progress.hasLetter ? "saved" : "not written yet"}
              </span>
            </li>

            <li className="flex items-center gap-2">
              <span
                className={
                  progress.hasMemories
                    ? "text-success font-bold"
                    : "text-muted-text"
                }
              >
                {progress.hasMemories ? "✓" : "○"}
              </span>
              <span
                className={
                  progress.hasMemories
                    ? "text-primary-text font-medium"
                    : "text-muted-text"
                }
              >
                {progress.hasMemories
                  ? `${progress.memoryCount} of 6 Photo Memories added`
                  : "Photo Memories pending"}
              </span>
            </li>

            <li className="flex items-center gap-2">
              <span
                className={
                  progress.hasInvitation
                    ? "text-success font-bold"
                    : "text-muted-text"
                }
              >
                {progress.hasInvitation ? "✓" : "○"}
              </span>
              <span
                className={
                  progress.hasInvitation
                    ? "text-primary-text font-medium"
                    : "text-muted-text"
                }
              >
                {config.invitationTitle}{" "}
                {progress.hasInvitation ? "saved" : "pending"}
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Builder Journey Cards Grid */}
      <section className="space-y-3.5">
        <h2 className="font-[Poppins] font-semibold text-lg text-primary-text px-1">
          Your Gift Pieces
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <JourneyCard
            emoji="💌"
            title={config.letterTitle}
            badgeLabel={progress.hasLetter ? "Saved" : "Required"}
            badgeTone={progress.hasLetter ? "success" : "muted"}
            description="Write a personal note that reveals smoothly page by page for your recipient."
            actionLabel={progress.hasLetter ? "Edit Letter" : "Write Letter"}
            onClick={() => navigate("/letter")}
          />

          <JourneyCard
            emoji="📸"
            title="Photo Memories"
            badgeLabel={
              progress.hasMemories
                ? `${progress.memoryCount} / 6 Cards`
                : "Required"
            }
            badgeTone={progress.hasMemories ? "rose" : "muted"}
            description="Add up to six favorite photos paired with romantic or funny captions."
            actionLabel="Manage Memories"
            onClick={() => navigate("/memories")}
          />

          <JourneyCard
            emoji={config.id === "birthday" ? "🎂" : "🗓️"}
            title={config.invitationTitle}
            badgeLabel={progress.hasInvitation ? "Saved" : "Required"}
            badgeTone={progress.hasInvitation ? "success" : "muted"}
            description={config.invitationDesc}
            actionLabel={config.invitationAction}
            onClick={() => navigate("/invitation")}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <JourneyCard
            emoji="🧩"
            title="Puzzle Mini-Game Photo"
            badgeLabel={progress.hasPuzzle ? "Custom Photo" : "Optional"}
            badgeTone={progress.hasPuzzle ? "success" : "muted"}
            description="Upload a special picture for the sliding puzzle mini-game, or keep the built-in romantic default."
            actionLabel="Customize Puzzle"
            onClick={() => navigate("/puzzle")}
          />

          <JourneyCard
            emoji="🔗"
            title="Generate Shareable Link"
            badgeLabel={
              progress.isShareReady
                ? "Ready to Share!"
                : `${progress.remainingCount} essential${
                    progress.remainingCount === 1 ? "" : "s"
                  } left`
            }
            badgeTone={progress.isShareReady ? "success" : "rose"}
            description="Verify your letter, memories, and final reveal to create your private link ready to send."
            actionLabel="Open Share Page"
            onClick={() => navigate("/generateUrl")}
            highlight
          />
        </div>
      </section>

      {/* Receiver Experience Preview Strip */}
      <section className="rounded-2xl bg-white/80 backdrop-blur border border-border-soft p-5 space-y-3">
        <p className="font-[Poppins] font-semibold text-xs sm:text-sm text-secondary-text">
          What your recipient experiences when they open your link
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {receiverStages.map((stage, index) => (
            <div key={stage} className="flex items-center gap-2">
              <span
                className={`px-3 py-1.5 rounded-full text-xs font-medium border border-border-soft ${
                  index === receiverStages.length - 1
                    ? "bg-primary-soft text-primary-hover font-semibold"
                    : "bg-white text-secondary-text"
                }`}
              >
                {stage}
              </span>
              {index < receiverStages.length - 1 && (
                <span className="text-rose-400 text-xs" aria-hidden="true">
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
