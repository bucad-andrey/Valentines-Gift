import { useEffect, useRef, useState } from "react";
import { auth, fetchInvitation, saveInvitation } from "../../lib/firebase";
import InvitationViewer, { InvitationCountdown, InvitationDetails, InvitationHero } from "./InvitationViewer";
import {
  formatWhen,
  getCountdownLabel,
  getInvitationConfig,
  getInvitationReadiness,
  LOCATION_IMAGE_TYPES,
  LOCATION_SLOTS,
  parseSoundtrackUrl,
  resolveInitialInvitationType,
  validateLocationImageFile,
} from "./invitationUtils";

const DRAFT_KEY = "invitePage_draft";
const emptySlots = [null, null, null];
const emptyDraft = {
  invitationType: "", customType: "", when: "", dressCode: "", soundtrackUrl: "", message: "",
  selectedWhereIndex: null, whereImagePreviews: emptySlots, whereImageUrls: emptySlots,
  pendingWhereUploads: emptySlots,
};

const frostedCard = "min-w-0 space-y-3 rounded-3xl border border-border-soft bg-white/88 p-3.5 shadow-[0_12px_28px_rgb(244_63_94/0.10)] backdrop-blur-md sm:p-5";
const cardTitle = "font-heading text-sm font-semibold sm:text-base";
const fieldLabel = "font-heading text-[13px] font-semibold";
const inputStyle = "block min-h-11 w-full min-w-0 rounded-[14px] border border-border-soft bg-white px-3 py-2.5 text-base text-letter-ink focus:border-border-focus focus:outline-2 focus:outline-border-focus sm:text-sm";
const chip = "rounded-full border px-3.5 py-2 text-xs font-medium transition";
const softChip = chip + " border-border-soft bg-blush-surface hover:border-border-focus";
const pill = "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold";
const rosePill = pill + " border border-border-soft bg-primary-soft text-primary-hover";
const saveButton = "vg-btn-primary shrink-0 rounded-[14px] px-4 py-3 text-[13px] font-semibold text-white disabled:opacity-50";
const isDataImage = (value) => typeof value === "string" && value.startsWith("data:image/");

function toSlots(values) {
  return LOCATION_SLOTS.map((index) => values?.[index] || null);
}

function restoreDraft() {
  try {
    const stored = JSON.parse(localStorage.getItem(DRAFT_KEY));
    if (!stored) return emptyDraft;

    const whereImageUrls = toSlots(stored.whereImageUrls);
    const whereImagePreviews = LOCATION_SLOTS.map((index) => {
      const preview = stored.whereImagePreviews?.[index];
      return preview && !preview.startsWith("blob:") ? preview : whereImageUrls[index];
    });

    return {
      ...emptyDraft,
      ...stored,
      whereImageUrls,
      whereImagePreviews,
      pendingWhereUploads: whereImagePreviews.map((preview, index) =>
        isDataImage(preview) && (stored.pendingWhereUploads?.[index] || !whereImageUrls[index])
      ),
    };
  } catch {
    return emptyDraft;
  }
}

function draftFromInvitation(invitation) {
  const images = toSlots(invitation.where?.images);
  return {
    ...emptyDraft,
    invitationType: invitation.invitationType || "",
    customType: invitation.invitationType === "custom" ? "custom" : "",
    when: invitation.when || "",
    dressCode: invitation.dressCode || "",
    soundtrackUrl: invitation.soundtrackUrl || "",
    message: invitation.message || "",
    selectedWhereIndex: invitation.where?.selectedIndex ?? null,
    whereImagePreviews: images,
    whereImageUrls: images,
  };
}

function LocationSlot({ index, image, isCover, reading, onUseCover, onUpload }) {
  const input = useRef(null);
  const [dragging, setDragging] = useState(false);
  const spot = index + 1;

  return (
    <div
      className={"relative min-w-0 rounded-[14px] border p-1.5 " + (
        isCover || dragging ? "border-border-focus bg-letter-paper ring-2 ring-border-focus/35" : image ? "border-border-soft bg-letter-paper" : "border-dashed border-border-soft bg-blush-surface"
      )}
      onDragOver={(event) => {
        event.preventDefault();
        if (!event.currentTarget.closest("fieldset:disabled")) {
          event.dataTransfer.dropEffect = "copy";
          setDragging(true);
        }
      }}
      onDragLeave={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        onUpload(index, event.dataTransfer.files[0]);
      }}
    >
      <input
        ref={input}
        type="file"
        accept={LOCATION_IMAGE_TYPES.join(",")}
        aria-label={"Upload location photo for Spot #" + spot}
        hidden
        onChange={(event) => {
          onUpload(index, event.target.files[0]);
          event.target.value = "";
        }}
      />
      {image ? (
        <>
          <button
            type="button"
            className="relative block w-full overflow-hidden rounded-[9px]"
            aria-label={"Use Spot #" + spot + " as cover"}
            aria-pressed={isCover}
            onClick={() => onUseCover(index)}
          >
            <img src={image} alt={"Location spot " + spot} className="h-16 w-full object-cover sm:h-24" />
            {isCover && <span aria-hidden="true" className={pill + " absolute left-1 top-1 bg-primary px-1.5 text-white"}>★ Cover</span>}
          </button>
          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-1 text-[11px] font-semibold">
            {isCover ? <span className="py-1 text-primary-hover">Spot #{spot}</span> : (
              <button type="button" className="py-1 text-primary-hover hover:underline" onClick={() => onUseCover(index)}>Use Cover</button>
            )}
            <button
              type="button"
              className="py-1 text-secondary-text hover:underline"
              aria-label={"Replace Spot #" + spot}
              onClick={() => input.current.click()}
            >
              {reading ? "Reading…" : "🔄 Replace"}
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-[9px] px-0.5 text-xs font-semibold text-primary-hover hover:bg-primary-soft sm:min-h-[120px]"
          onClick={() => input.current.click()}
        >
          <span>{reading ? "Reading…" : "📷 + Spot #" + spot}</span>
          <span className="text-[10px] text-muted-text sm:text-[11px]">Up to 5 MB</span>
        </button>
      )}
    </div>
  );
}

function KeepsakePreview({ draft, soundtrack, countdown }) {
  const when = formatWhen(draft.when);
  return (
    <aside className="hidden min-w-0 lg:sticky lg:top-24 lg:col-span-5 lg:block lg:self-start" aria-label="Live keepsake preview">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <h2 className="font-semibold uppercase tracking-wide text-primary-hover">✨ Live Keepsake Preview</h2>
        <p className="text-secondary-text">Updates as you type</p>
      </div>
      <div className="vg-gingham vg-stationery-focused relative rounded-[26px] p-3.5">
        <div className="relative overflow-hidden rounded-[18px] border border-border-focus bg-letter-paper">
          <InvitationHero
            compact
            image={draft.where.images[draft.where.selectedIndex]}
            title={draft.invitationType || "Your special invitation"}
            countdown={countdown}
          />
          <div className="space-y-3 p-4">
            <InvitationDetails when={when} dressCode={draft.dressCode} compact />
            <p className="vg-ruled-card vg-paper-scroll max-h-[126px] min-h-20 overflow-auto rounded-[14px] border border-letter-rule bg-blush-surface px-3 py-2 font-letter text-xl leading-7 wrap-anywhere whitespace-pre-wrap">
              {draft.message || "Your invitation note will appear here."}
            </p>
            {soundtrack.openUrl && (
              <p className="rounded-[14px] border border-border-soft bg-white/85 px-3 py-2.5 text-xs font-semibold">
                {soundtrack.embedUrl ? soundtrack.helperLabel : soundtrack.badgeLabel}
              </p>
            )}
            <div className="grid grid-cols-2 gap-2.5 text-center text-xs font-semibold">
              <span className="rounded-[14px] bg-success px-2 py-2.5 text-white">💕 Yes, I&apos;d love to!</span>
              <span className="rounded-[14px] border border-border-soft bg-blush-surface px-2 py-2.5">🥺 I can&apos;t make it</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default function InvitationEditor({ occasion = "date" }) {
  const config = getInvitationConfig(occasion);
  const [draft, setDraft] = useState(emptyDraft);
  const [preview, setPreview] = useState(false);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [draftError, setDraftError] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [readingSpots, setReadingSpots] = useState([]);
  const readers = useRef(new Map());
  const previewReturnScroll = useRef(0);
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    const pendingReaders = readers.current;
    const userId = auth.currentUser?.uid;
    async function load() {
      try {
        const invitation = userId ? await fetchInvitation(userId) : null;
        if (!active.current || cancelled) return;
        setDraft(invitation ? draftFromInvitation(invitation) : restoreDraft());
        setSaved(Boolean(invitation));
      } catch {
        if (!active.current || cancelled) return;
        setDraft(restoreDraft());
        setLoadError(true);
      } finally {
        if (!cancelled) setBootstrapped(true);
      }
    }
    let cancelled = false;
    load();
    return () => {
      cancelled = true;
      active.current = false;
      pendingReaders.forEach((reader) => reader.abort());
      pendingReaders.clear();
    };
  }, []);

  useEffect(() => {
    if (!bootstrapped) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setDraftError(false);
      } catch {
        setDraftError(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [bootstrapped, draft]);

  const { invitationType, customType } = draft.invitationType === "custom"
    ? draft
    : resolveInitialInvitationType(draft.invitationType, occasion);
  const finalInvitationType = (invitationType === "custom" ? customType : invitationType).trim();
  const readiness = getInvitationReadiness({ ...draft, finalInvitationType });
  const soundtrack = parseSoundtrackUrl(draft.soundtrackUrl);
  const countdown = getCountdownLabel(draft.when);
  const liveDraft = {
    invitationType: finalInvitationType,
    when: draft.when,
    dressCode: draft.dressCode,
    message: draft.message,
    soundtrackUrl: draft.soundtrackUrl,
    where: { images: draft.whereImagePreviews, selectedIndex: draft.selectedWhereIndex },
  };
  const cover = draft.whereImagePreviews[draft.selectedWhereIndex] ? draft.selectedWhereIndex : null;
  const readinessLabel = readiness.readyCount + "/" + readiness.totalRequired + " ready";
  const syncLabel = saved ? "✓ Saved" : "○ Unsaved";
  const syncColor = saved ? "bg-letter-saved-soft text-green-800" : "bg-letter-amber-soft text-letter-amber";
  const disabled = !readiness.isComplete || saving || readingSpots.length > 0;

  function update(changes) {
    setDraft((current) => ({ ...current, ...changes }));
    setSaved(false);
    setSaveError("");
  }

  function chooseVibe(value) {
    if (value !== invitationType) update({ invitationType: value, customType });
  }

  function chooseCover(index) {
    if (index !== draft.selectedWhereIndex) update({ selectedWhereIndex: index });
  }

  function uploadLocation(index, file) {
    if (!file || saving) return;
    const error = validateLocationImageFile(file);
    setPhotoError(error ? "Spot #" + (index + 1) + " · " + error : "");
    if (error) return;

    readers.current.get(index)?.abort();
    const reader = new FileReader();
    readers.current.set(index, reader);
    setReadingSpots(Array.from(readers.current.keys()));

    reader.onload = () => {
      const previewUrl = reader.result;
      setDraft((current) => ({
        ...current,
        whereImagePreviews: current.whereImagePreviews.map((url, slot) => slot === index ? previewUrl : url),
        pendingWhereUploads: current.pendingWhereUploads.map((pending, slot) => slot === index || pending),
        selectedWhereIndex: current.whereImagePreviews[current.selectedWhereIndex] ? current.selectedWhereIndex : index,
      }));
      setSaved(false);
      setSaveError("");
    };
    reader.onerror = () => setPhotoError("Spot #" + (index + 1) + " couldn’t be read. Try another photo.");
    reader.onloadend = () => {
      if (!active.current || readers.current.get(index) !== reader) return;
      readers.current.delete(index);
      setReadingSpots(Array.from(readers.current.keys()));
    };
    reader.readAsDataURL(file);
  }

  async function save(event) {
    event.preventDefault();
    const userId = auth.currentUser?.uid;
    if (disabled || !userId) return;

    setSaving(true);
    setSaveError("");
    try {
      const whereImageFiles = await Promise.all(draft.pendingWhereUploads.map(async (pending, index) => {
        if (!pending) return null;
        const blob = await (await fetch(draft.whereImagePreviews[index])).blob();
        const extension = blob.type.split("/")[1];
        return new File([blob], "location-" + (index + 1) + "." + extension, { type: blob.type });
      }));
      const invitation = await saveInvitation({
        userId,
        invitationType: finalInvitationType,
        when: draft.when,
        whereImageFiles,
        existingWhereImages: draft.whereImageUrls,
        selectedWhereIndex: draft.selectedWhereIndex,
        dressCode: draft.dressCode,
        soundtrackUrl: draft.soundtrackUrl,
        message: draft.message,
      });
      if (!active.current) return;
      setDraft(draftFromInvitation(invitation));
      setSaved(true);
      setLoadError(false);
    } catch {
      if (active.current) setSaveError("We couldn’t save your invitation. Please try again.");
    } finally {
      if (active.current) setSaving(false);
    }
  }

  function switchView(showPreview) {
    if (showPreview === preview) return;
    if (showPreview) previewReturnScroll.current = window.scrollY;
    setPreview(showPreview);
  }

  const firstView = useRef(true);
  useEffect(() => {
    if (firstView.current && !preview) return;
    firstView.current = false;
    window.scrollTo({ top: preview ? 0 : previewReturnScroll.current, behavior: "instant" });
  }, [preview]);

  if (!bootstrapped) {
    return (
      <section className="mx-auto max-w-6xl pb-24 lg:pb-12">
        <p role="status" className={frostedCard + " text-center font-letter text-2xl"}>Loading your invitation…</p>
      </section>
    );
  }

  return (
    <section
      data-invitation-preview={preview ? "" : undefined}
      className={"mx-auto max-w-6xl text-letter-ink " + (preview ? "" : "pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-12")}
    >
      <div className={"mb-4 lg:mb-5 " + (preview ? "lg:hidden" : "")}>
        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          <span className={rosePill}>{config.studioLabel}</span>
          <span className="text-xs text-secondary-text">Playful &amp; Spontaneous</span>
        </div>
        <div className="flex items-center justify-between gap-2 lg:items-end lg:gap-4">
          <div>
            <h1 className="font-letter text-[28px] leading-tight lg:mt-1 lg:text-[38px]">
              <span className="lg:hidden">{config.mobileTitle}</span>
              <span className="hidden lg:inline">{config.title}</span>
            </h1>
            <p className="mt-0.5 hidden text-[13px] text-secondary-text lg:block">
              Pick a playful vibe, choose your favorite spot photos, and watch the keepsake update.
            </p>
          </div>
          <span className={pill + " shrink-0 lg:hidden " + syncColor}>{readinessLabel}</span>
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <span role="status" className={pill + " " + syncColor}>{syncLabel} · {readinessLabel}</span>
            <button
              type="button"
              onClick={() => switchView(true)}
              className="rounded-[14px] border border-border-soft bg-white px-3.5 py-3 text-[13px] font-semibold text-primary-hover hover:bg-blush-surface"
            >
              👁 Full Receiver Preview
            </button>
            <button type="submit" form="invitation-editor" disabled={disabled} className={saveButton}>
              {saving ? "Saving…" : "Save Invitation ✓"}
            </button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-1 rounded-full border border-border-soft bg-white/80 p-1 text-xs font-semibold lg:hidden">
          {["✍️ Edit Details", "👁 Live Preview"].map((label, index) => (
            <button
              key={label}
              type="button"
              aria-pressed={preview === Boolean(index)}
              onClick={() => switchView(Boolean(index))}
              className={"min-h-9 rounded-full px-2 " + (preview === Boolean(index) ? "bg-primary text-white" : "hover:bg-blush-surface")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {preview ? (
        <InvitationViewer previewData={liveDraft} occasion={occasion} onExitPreview={() => switchView(false)} autoplaySoundtrack />
      ) : (
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-7">
          <form id="invitation-editor" onSubmit={save} className="min-w-0 space-y-4 lg:col-span-7">
            {(loadError || draftError || saveError) && (
              <div role="alert" className="space-y-1 rounded-xl border border-border-soft bg-blush-surface px-4 py-3 text-sm text-primary-hover">
                {loadError && <p>We couldn’t load your saved invitation. Your local draft is shown here.</p>}
                {draftError && <p>This draft couldn’t be stored on this device. Save the invitation before leaving.</p>}
                {saveError && <p>{saveError}</p>}
              </div>
            )}
            <fieldset disabled={saving} className="min-w-0 space-y-4">
              <section className={frostedCard} aria-labelledby="invitation-vibe-heading">
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="invitation-vibe-heading" className={cardTitle}>1 · Pick the Vibe &amp; Timing</h2>
                  <span className={rosePill + " max-sm:hidden"}>Playful &amp; Spontaneous</span>
                </header>
                <div className="flex flex-wrap gap-2">
                  {config.presets.map(({ value, label }) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={value === invitationType}
                      onClick={() => chooseVibe(value)}
                      className={chip + " " + (invitationType === value ? "border-primary bg-primary text-white" : "border-border-soft bg-white hover:bg-blush-surface")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {invitationType === "custom" && (
                  <input
                    aria-label="Custom invitation vibe"
                    className={inputStyle}
                    value={customType}
                    placeholder="Write your own spontaneous plan..."
                    onChange={(event) => update({ invitationType: "custom", customType: event.target.value })}
                  />
                )}
                <div className="grid items-end gap-3 sm:grid-cols-2">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <label htmlFor="invitation-when" className={fieldLabel}>When</label>
                      <InvitationCountdown label={countdown} />
                    </div>
                    <input id="invitation-when" type="datetime-local" className={inputStyle} value={draft.when} onChange={(event) => update({ when: event.target.value })} />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <label htmlFor="invitation-dress" className={fieldLabel}>Dress Code (Optional)</label>
                    <input id="invitation-dress" className={inputStyle} value={draft.dressCode} placeholder="e.g. Matchy hoodies" onChange={(event) => update({ dressCode: event.target.value })} />
                  </div>
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
                  {config.dressCodes.map((label) => (
                    <button key={label} type="button" className={softChip + " shrink-0"} onClick={() => update({ dressCode: label })}>{label}</button>
                  ))}
                </div>
              </section>

              <section className={frostedCard} aria-labelledby="invitation-locations-heading">
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="invitation-locations-heading" className={cardTitle}>
                    2 · Location Spots <span className="hidden sm:inline">(up to 3 photos)</span>
                  </h2>
                  {cover !== null && <span className={rosePill}>★ Cover: Spot #{cover + 1}</span>}
                </header>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {LOCATION_SLOTS.map((index) => (
                    <LocationSlot
                      key={index}
                      index={index}
                      image={draft.whereImagePreviews[index]}
                      isCover={index === cover}
                      reading={readingSpots.includes(index)}
                      onUseCover={chooseCover}
                      onUpload={uploadLocation}
                    />
                  ))}
                </div>
                {photoError && <p role="alert" className="rounded-xl bg-primary-soft px-3 py-2 text-xs text-primary-hover">{photoError}</p>}
                <div className="space-y-1.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <label htmlFor="invitation-soundtrack" className={fieldLabel}>Soundtrack URL (Optional)</label>
                    {soundtrack.badgeLabel && (
                      <span role="status" className={pill + " " + (
                        soundtrack.kind === "spotify" ? "bg-letter-saved-soft text-green-800" : soundtrack.kind === "invalid" ? "bg-letter-amber-soft text-letter-amber" : "bg-primary-soft text-primary-hover"
                      )}>
                        {soundtrack.badgeLabel}
                      </span>
                    )}
                  </div>
                  <input
                    id="invitation-soundtrack"
                    type="text"
                    inputMode="url"
                    className={inputStyle}
                    value={draft.soundtrackUrl}
                    aria-invalid={soundtrack.kind === "invalid"}
                    aria-describedby={soundtrack.kind === "invalid" ? "invitation-soundtrack-help" : undefined}
                    placeholder="Paste a Spotify or YouTube link"
                    onChange={(event) => update({ soundtrackUrl: event.target.value })}
                  />
                  {soundtrack.kind === "invalid" && <p id="invitation-soundtrack-help" className="text-xs text-letter-amber">{soundtrack.helperLabel}</p>}
                </div>
              </section>

              <section className={frostedCard} aria-labelledby="invitation-note-heading">
                <header className="flex items-center justify-between gap-2">
                  <h2 id="invitation-note-heading" className={cardTitle}>
                    <label htmlFor="invitation-note">3 · Your Invitation Note <span className="hidden sm:inline">(Required)</span></label>
                  </h2>
                  <span className="shrink-0 text-xs text-secondary-text">{draft.message.length} chars</span>
                </header>
                <textarea
                  id="invitation-note"
                  className="vg-ruled-card vg-paper-scroll block min-h-28 w-full rounded-2xl border border-border-focus bg-letter-paper px-3.5 py-2.5 font-letter text-xl leading-7 focus:outline-2 focus:outline-border-focus"
                  placeholder="Would you like to spend this moment with me?"
                  value={draft.message}
                  onChange={(event) => update({ message: event.target.value })}
                />
                <div className="flex flex-wrap gap-1.5">
                  {config.noteStarters.map(({ label, text }) => (
                    <button
                      type="button"
                      key={label}
                      className={softChip}
                      onClick={() => update({ message: draft.message.trim() ? draft.message.trimEnd() + "\n" + text : text })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>
            </fieldset>
          </form>
          <KeepsakePreview draft={liveDraft} soundtrack={soundtrack} countdown={countdown} />
        </div>
      )}

      {!preview && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-soft bg-white/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
          {saveError && <p role="alert" className="mb-2 text-xs text-error">{saveError}</p>}
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2">
            <div role="status" className="text-xs">
              <p className="font-semibold text-primary-text">{readiness.readyCount}/{readiness.totalRequired} essentials ready</p>
              <span className={"mt-0.5 inline-block font-medium " + (saved ? "text-green-800" : "text-letter-amber")}>{syncLabel}</span>
            </div>
            <button type="submit" form="invitation-editor" className={saveButton} disabled={disabled}>
              {saving ? "Saving…" : "Save Invitation ✓"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
