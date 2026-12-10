import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchInvitation, fetchSenderProfile, saveReceiverResponse } from "../../lib/firebase";
import {
  formatWhen,
  getCountdownLabel,
  getInvitationConfig,
  parseSoundtrackUrl,
  resolveInitialInvitationType,
} from "./invitationUtils";

const primaryButton = "vg-btn-primary rounded-[14px] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";
const secondaryButton = "rounded-[14px] border border-border-soft bg-white px-3.5 py-2.5 text-sm font-semibold text-primary-hover hover:bg-blush-surface";
const pill = "inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold";
const autoplayHint = "If your browser paused autoplay on first load, tap play inside the player.";
const declineMinimum = 10;

export function InvitationCountdown({ label }) {
  if (!label) return null;
  return <span className={pill + " shrink-0 bg-letter-amber-soft text-letter-amber"}>{label}</span>;
}

export function InvitationHero({ image, title, when, compact = false, countdown }) {
  const height = compact ? "h-52" : "h-56 sm:h-72 lg:h-[420px] lg:rounded-[22px]";
  return (
    <div className={height + " relative isolate overflow-hidden bg-linear-to-br from-[#683456] via-[#44264e] to-[#30162e]"}>
      {image && <img src={image} alt="Invitation location" className="absolute inset-0 size-full object-cover" />}
      {!image && <span aria-hidden="true" className="absolute right-6 top-6 text-5xl text-white/65">✦</span>}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#1a0816]/80 via-[#1a0816]/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 max-h-full overflow-auto px-4 py-5 text-white sm:px-6 sm:py-6">
        <p className="text-xs font-semibold sm:text-sm">✨ You&apos;re invited to</p>
        {compact ? (
          <p className="mt-1 wrap-anywhere font-letter text-[36px] leading-none">{title}</p>
        ) : (
          <h1 className="mt-1 wrap-anywhere font-letter text-[36px] leading-none sm:text-[40px]">{title}</h1>
        )}
        {when && <p className="mt-2 wrap-anywhere text-xs sm:text-sm">{when}</p>}
        {countdown && <div className="mt-2"><InvitationCountdown label={countdown} /></div>}
      </div>
    </div>
  );
}

export function InvitationDetails({ when, dressCode, compact = false }) {
  if (!when && !dressCode) return null;
  const tile = "min-w-0 rounded-[14px] border border-border-soft bg-blush-surface px-3 py-2.5";
  return (
    <dl className={"grid gap-2.5 " + (compact ? "grid-cols-2" : "sm:grid-cols-2")}>
      {when && (
        <div className={tile}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-primary-hover">🗓️ When</dt>
          <dd className="mt-0.5 wrap-anywhere text-xs font-semibold sm:text-sm">{when}</dd>
        </div>
      )}
      {dressCode && (
        <div className={tile}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-primary-hover">👗 Dress code</dt>
          <dd className="mt-0.5 wrap-anywhere text-xs font-semibold sm:text-sm">{dressCode}</dd>
        </div>
      )}
    </dl>
  );
}

function Soundtrack({ url, autoplay }) {
  const [playing, setPlaying] = useState(autoplay);
  const { kind, embedUrl, openUrl } = parseSoundtrackUrl(url, { autoplay: true });
  if (!openUrl) return null;

  const isSpotify = kind === "spotify";
  const provider = isSpotify ? "Spotify" : "YouTube";
  const playerSize = isSpotify ? "h-[152px]" : "aspect-video";
  return (
    <section aria-label="Soundtrack for this moment" className="space-y-2.5 rounded-[18px] border border-border-soft bg-white/85 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-sm font-semibold">🎵 Soundtrack for this moment</h2>
          {embedUrl && (
            <span className="mt-1 inline-block rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary-hover">
              🎵 Soundtrack{autoplay ? " · Autoplay" : ""}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {embedUrl && (
            <button
              type="button"
              onClick={() => setPlaying(!playing)}
              className="rounded-full border border-border-soft bg-blush-surface px-2.5 py-1.5 text-xs font-semibold hover:border-border-focus"
            >
              {playing ? "⏹ Stop Audio" : "▶ Play Audio"}
            </button>
          )}
          <a
            href={openUrl}
            target="_blank"
            rel="noreferrer"
            className={pill + " " + (isSpotify ? "bg-letter-saved-soft text-green-800" : "bg-primary-soft text-primary-hover")}
          >
            {embedUrl ? "Open in " + provider + " ↗" : "Open link ↗"}
          </a>
        </div>
      </div>
      {embedUrl && (
        <>
          <div className="overflow-hidden rounded-xl bg-blush-surface">
            {playing ? (
              <iframe
                className={playerSize + " block w-full"}
                src={embedUrl}
                title={provider + " soundtrack"}
                allow={isSpotify
                  ? "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  : "autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"}
                allowFullScreen={!isSpotify}
              />
            ) : (
              <div className={playerSize + " grid place-items-center text-xs text-secondary-text"}>Soundtrack paused</div>
            )}
          </div>
          <p className="text-xs text-muted-text">{autoplayHint}</p>
        </>
      )}
    </section>
  );
}

function RSVP({ heading, userId, isPreview }) {
  const navigate = useNavigate();
  const [choice, setChoice] = useState(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);

  const trimmedReply = reply.trim();
  const isDeclining = choice === false;
  const tooShort = isDeclining && trimmedReply.length < declineMinimum;

  async function submit(event) {
    event.preventDefault();
    if (choice === null || tooShort || isSubmitting) return;
    if (isPreview) {
      setConfirmed(true);
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await saveReceiverResponse({ userId, attending: choice, message: trimmedReply });
      if (active.current) navigate("../ending");
    } catch {
      if (active.current) setError("We couldn’t send your response. Please try again.");
    } finally {
      if (active.current) setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-[20px] border border-border-soft bg-blush-surface p-3.5 sm:p-4">
      <fieldset disabled={isSubmitting} className="min-w-0 space-y-3">
        <legend className="font-heading text-sm font-semibold sm:text-base">{heading}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {[true, false].map((attending) => (
            <button
              key={String(attending)}
              type="button"
              aria-pressed={choice === attending}
              onClick={() => {
                setChoice(attending);
                setConfirmed(false);
                setError("");
              }}
              className={"min-h-11 rounded-[14px] border px-2 py-2.5 text-xs font-semibold transition sm:text-sm " + (
                choice === attending
                  ? attending ? "border-success bg-success text-white" : "border-primary bg-primary text-white"
                  : "border-border-soft bg-white text-primary-hover hover:border-border-focus"
              )}
            >
              {attending ? "💕 Yes, I'd love to!" : "🥺 I can't make it"}
            </button>
          ))}
        </div>
        {choice !== null && (
          <div>
            <label htmlFor="invitation-reply" className="sr-only">Your reply</label>
            <textarea
              id="invitation-reply"
              value={reply}
              onChange={(event) => {
                setReply(event.target.value);
                setConfirmed(false);
                setError("");
              }}
              placeholder={isDeclining ? "Leave a little note to let them know why…" : "Add a note if you’d like…"}
              aria-describedby={isDeclining ? "invitation-reply-length" : undefined}
              className="block min-h-20 w-full rounded-[14px] border border-border-focus bg-white px-3 py-2.5 text-base focus:outline-2 focus:outline-border-focus sm:text-sm"
            />
            {isDeclining && (
              <p
                id="invitation-reply-length"
                className={"mt-2 text-xs font-semibold " + (tooShort ? "text-letter-amber" : "text-green-800")}
              >
                {tooShort ? trimmedReply.length + " / 10 characters minimum" : "✓ Ready to send"}
              </p>
            )}
          </div>
        )}
      </fieldset>
      {confirmed && (
        <p role="status" className="rounded-xl bg-letter-saved-soft px-3 py-2 text-sm text-green-900">
          Preview mode — in the real gift link this saves their RSVP and opens the Ending screen.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="flex justify-end">
        <button type="submit" disabled={choice === null || tooShort || isSubmitting} className={primaryButton + " w-full sm:w-auto"}>
          {isSubmitting ? "Sending…" : "Send My Response 💌 →"}
        </button>
      </div>
    </form>
  );
}

function InvitationExperience({ data, userId, occasion, isPreview, onExitPreview, autoplaySoundtrack }) {
  const config = getInvitationConfig(occasion);
  const [selectedSpot, setSelectedSpot] = useState(null);
  const when = formatWhen(data.when);
  const countdown = getCountdownLabel(data.when);
  const images = data.where?.images || [];
  const coverIndex = data.where?.selectedIndex;
  const defaultSpot = images[coverIndex] ? coverIndex : images.findIndex(Boolean);
  const activeSpot = images[selectedSpot] ? selectedSpot : defaultSpot;

  return (
    <section className={"mx-auto max-w-5xl space-y-4 text-letter-ink " + (isPreview ? "pb-10" : "min-h-[calc(100dvh-1.5rem)] px-4 pb-10 sm:px-6")}>
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 lg:grid-cols-[1fr_auto_1fr]">
        <div className={onExitPreview ? "" : "hidden lg:block"}>
          {onExitPreview && (
            <button type="button" onClick={onExitPreview} className={secondaryButton + " hidden lg:inline-flex"}>
              ← Back to Editor
            </button>
          )}
        </div>
        <span className={pill + " justify-self-start border border-border-soft bg-primary-soft text-primary-hover"}>{config.stageLabel}</span>
        {countdown && <div className="justify-self-end"><InvitationCountdown label={countdown} /></div>}
      </header>

      <div className="vg-gingham vg-stationery-focused relative rounded-[24px] p-3 sm:rounded-[28px] sm:p-5">
        <div className="relative grid min-w-0 overflow-hidden rounded-[18px] border border-border-focus bg-letter-paper sm:rounded-[20px] lg:grid-cols-12">
          <div className="min-w-0 bg-blush-surface lg:col-span-5 lg:p-5">
            <InvitationHero image={images[activeSpot]} title={data.invitationType || "a special moment"} when={when} />
            {images.filter(Boolean).length > 1 && (
              <div className="space-y-2 px-3 pt-3 lg:px-0 lg:pt-4">
                <p className="text-xs font-semibold sm:text-sm">Location spots</p>
                <div className="flex flex-wrap gap-2">
                  {images.map((url, index) => url && (
                    <button
                      key={index}
                      type="button"
                      aria-pressed={index === activeSpot}
                      onClick={() => setSelectedSpot(index)}
                      className={"flex items-center gap-1.5 rounded-[14px] border bg-letter-paper p-1 pr-2 text-[11px] font-semibold sm:block sm:p-1.5 " + (
                        index === activeSpot ? "border-border-focus text-primary-hover ring-1 ring-border-focus" : "border-border-soft text-secondary-text hover:border-border-focus"
                      )}
                    >
                      <img src={url} alt="" className="h-7 w-8 rounded-md object-cover sm:mb-1 sm:h-14 sm:w-20" />
                      Spot #{index + 1}{index === coverIndex && " ★"}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <p className="px-3 py-3 text-xs text-secondary-text lg:px-0 lg:pt-4">Made with love — and a little bit of courage. 💕</p>
          </div>

          <div className="min-w-0 space-y-4 px-3 py-4 sm:p-6 lg:col-span-7">
            <div>
              <h2 className="font-letter text-[28px] leading-tight sm:text-[30px]">A little note for you</h2>
              <p className="mt-0.5 text-xs text-secondary-text sm:text-sm">Please read this slowly… it&apos;s meant to be felt.</p>
            </div>
            <p className="vg-ruled-card min-h-20 rounded-2xl border border-letter-rule bg-letter-paper px-3.5 py-2.5 font-letter text-xl leading-7 wrap-anywhere whitespace-pre-wrap sm:px-4">
              {data.message || (isPreview ? "Your invitation note will appear here." : "")}
            </p>
            <InvitationDetails when={when} dressCode={data.dressCode} />
            <Soundtrack key={data.soundtrackUrl} url={data.soundtrackUrl} autoplay={autoplaySoundtrack} />
            <RSVP heading={config.rsvpHeading} userId={userId} isPreview={isPreview} />
          </div>
        </div>
      </div>
    </section>
  );
}

function SavedInvitation({ userId, occasion, autoplaySoundtrack }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [savedOccasion, setSavedOccasion] = useState(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchInvitation(userId).then(
      (data) => { if (!cancelled) setResult({ data }); },
      () => { if (!cancelled) setResult({ error: true }); }
    );
    return () => { cancelled = true; };
  }, [userId, attempt]);

  useEffect(() => {
    if (!userId || occasion) return;
    let cancelled = false;
    fetchSenderProfile(userId).then(
      (profile) => { if (!cancelled) setSavedOccasion(profile?.giftOccasion); },
      () => { /* The invitation can be public even when the sender profile is private. */ }
    );
    return () => { cancelled = true; };
  }, [userId, occasion]);

  if (result?.data) {
    const birthdayType = resolveInitialInvitationType(result.data.invitationType, "birthday");
    const fallbackOccasion = birthdayType.invitationType && birthdayType.invitationType !== "custom" ? "birthday" : "date";
    return (
      <InvitationExperience
        data={result.data}
        userId={userId}
        occasion={occasion || savedOccasion || fallbackOccasion}
        autoplaySoundtrack={autoplaySoundtrack}
      />
    );
  }

  return (
    <section className="grid min-h-[calc(100dvh-1.5rem)] place-items-center px-4 pb-6">
      <div className="w-full max-w-md space-y-3 rounded-3xl border border-border-soft bg-white/85 p-6 text-center shadow-(--box-shadow-card) backdrop-blur-md">
        <span aria-hidden="true" className="inline-block text-3xl">💌</span>
        {userId && !result ? (
          <h1 role="status" className="font-letter text-3xl">Loading your invitation…</h1>
        ) : (
          <>
            <h1 className="font-letter text-3xl">{result?.error ? "We couldn’t open your invitation" : "No invitation yet"}</h1>
            <p role={result?.error ? "alert" : undefined} className="text-sm text-secondary-text">
              {result?.error ? "Try loading it again in a moment." : userId ? "Your sender’s invitation hasn’t arrived yet." : "Open the link your sender shared with you."}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {userId && (
                <button
                  type="button"
                  className={primaryButton}
                  onClick={() => {
                    setResult(null);
                    setAttempt((count) => count + 1);
                  }}
                >
                  Try Again
                </button>
              )}
              <Link to={userId ? ".." : "/"} className={secondaryButton}>{userId ? "Back to Gift" : "Back Home"}</Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default function InvitationViewer({ userId, previewData, occasion, onExitPreview, autoplaySoundtrack = true }) {
  return previewData ? (
    <InvitationExperience
      data={previewData}
      occasion={occasion}
      isPreview
      onExitPreview={onExitPreview}
      autoplaySoundtrack={autoplaySoundtrack}
    />
  ) : (
    <SavedInvitation key={userId} userId={userId} occasion={occasion} autoplaySoundtrack={autoplaySoundtrack} />
  );
}
