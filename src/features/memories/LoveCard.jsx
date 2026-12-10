import { useId, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import {
  ALLOWED_MEMORY_IMAGE_TYPES,
  MAX_STORY_CHARS,
  STORY_WARN_THRESHOLD,
  getMemoryCardStatus,
  getMemoryStorySnippet,
  insertStoryPrompt,
} from "./memoriesUtils";

const photoTab = "📷 Photo";
const storyTab = "✍️ Story";
const frameStyles = "relative min-w-0 rounded-[26px] border p-2.5";
const sheetStyles = "relative block rounded-[20px] border bg-letter-paper";
const chinStyles = "flex min-w-0 items-center justify-between gap-2 rounded-xl border border-letter-rule bg-blush-surface px-2.5 py-2";
const pillStyles = "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold";
const statusColors = {
  ready: "bg-letter-saved-soft text-green-800",
  photo: "bg-letter-amber-soft text-letter-amber",
  story: "bg-primary-soft text-primary-hover",
  empty: "border border-border-soft bg-blush-surface text-muted-text",
};

function MemoryPhoto({ imageUrl, imageFile, alt, className }) {
  const photo = useRef(null);

  useLayoutEffect(() => {
    if (!imageFile) return;
    const preview = URL.createObjectURL(imageFile);
    photo.current.src = preview;
    return () => URL.revokeObjectURL(preview);
  }, [imageFile]);

  return <img ref={photo} src={imageFile ? undefined : imageUrl} alt={alt} className={className} />;
}

function FlipStage({ back, front, isFlipped, view, panelId }) {
  const reducedMotion = useReducedMotion();
  const Face = view ? "span" : "div";
  const faceClass = "absolute inset-0 flex min-w-0 flex-col gap-2 [backface-visibility:hidden]";

  return (
    <Face className={`relative block [perspective:1200px] ${view ? "h-[300px] sm:h-[328px]" : "h-[286px] sm:h-[300px]"}`}>
      <Face className={`absolute inset-0 transition-transform [transform-style:preserve-3d] ${reducedMotion ? "duration-0" : "duration-500 sm:duration-600"} ${isFlipped ? "[transform:rotateY(180deg)]" : ""}`}>
        <Face
          className={faceClass}
          inert={isFlipped}
          id={view ? undefined : `${panelId}-front`}
          role={view ? undefined : "tabpanel"}
          aria-labelledby={view ? undefined : `${panelId}-tab-front`}
        >
          {front}
        </Face>
        <Face
          className={`${faceClass} [transform:rotateY(180deg)]`}
          inert={!isFlipped}
          id={view ? undefined : `${panelId}-back`}
          role={view ? undefined : "tabpanel"}
          aria-labelledby={view ? undefined : `${panelId}-tab-back`}
        >
          {back}
        </Face>
      </Face>
    </Face>
  );
}

function PhotoEditor({ imageUrl, imageFile, savedImageFile, message, index, disabled, onPickFile, onDiscard, onShowStory }) {
  const fileInput = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const chosenFile = imageFile || savedImageFile;

  const openPicker = () => fileInput.current?.click();

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file && !disabled) onPickFile(file);
  };

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept={ALLOWED_MEMORY_IMAGE_TYPES.join(",")}
        hidden
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files[0];
          if (file) onPickFile(file);
          event.target.value = "";
        }}
      />
      <div
        className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 ${isDragging
          ? "border-primary bg-primary-soft/60"
          : chosenFile || imageUrl ? "border-letter-rule" : "border-dashed border-border-soft bg-blush-surface"}`}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = disabled ? "none" : "copy";
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
        }}
        onDrop={handleDrop}
      >
        {chosenFile || imageUrl ? (
          <>
            <MemoryPhoto
              imageUrl={imageUrl}
              imageFile={chosenFile}
              alt={`Photo for memory ${index + 1}`}
              className="absolute inset-0 size-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-end gap-2 bg-linear-to-t from-rose-950/75 to-transparent p-2.5 pt-6">
              {imageFile && (
                <button type="button" disabled={disabled} className="vg-letter-button bg-white/90" onClick={onDiscard}>
                  Discard pick
                </button>
              )}
              <button type="button" disabled={disabled} className="vg-letter-button bg-white/90" onClick={openPicker}>
                🔄 Replace photo
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={disabled}
            className="flex size-full flex-col items-center justify-center gap-2 rounded-[inherit] px-3 text-center text-rose-950 outline-offset-[-4px] hover:bg-primary-soft/60 disabled:cursor-default"
            onClick={openPicker}
          >
            <span aria-hidden="true" className="grid size-12 place-items-center rounded-full border border-border-soft bg-white text-2xl shadow-sm">📷</span>
            <span className="font-heading text-sm font-semibold">Drop a photo or tap to upload</span>
            <span className="text-xs text-muted-text">PNG, JPG, WebP, or GIF · up to 5 MB</span>
          </button>
        )}
      </div>

      <button type="button" className={`${chinStyles} text-left hover:bg-primary-soft/60`} onClick={onShowStory}>
        <span className="truncate font-letter text-lg leading-6 text-letter-ink">
          {getMemoryStorySnippet(message) || "No story written yet — tap ✍️ Story to add one"}
        </span>
        <span className="shrink-0 text-xs font-semibold text-primary-hover">Edit story ↻</span>
      </button>
    </>
  );
}

function EditableLoveCard({ card, index, starters, isActive, isSaving, onActivate, onSideChange, onMessageChange, onPickFile, onDiscard, onDismissError }) {
  const panelId = useId();
  const photoTabRef = useRef(null);
  const storyTabRef = useRef(null);
  const textarea = useRef(null);
  const focusStory = useRef(false);
  const selection = useRef(null);
  const { side, message, imageUrl, imageFile, savedImageFile, dirty, error } = card;
  const isFlipped = side === "back";
  const slot = String(index + 1).padStart(2, "0");
  const status = getMemoryCardStatus({ message, imageUrl, localPreview: imageFile || savedImageFile });

  useLayoutEffect(() => {
    if (isFlipped && focusStory.current) {
      focusStory.current = false;
      textarea.current?.focus({ preventScroll: true });
    }
  }, [isFlipped]);

  useLayoutEffect(() => {
    if (selection.current !== null) {
      textarea.current?.setSelectionRange(selection.current, selection.current);
      selection.current = null;
    }
  }, [message]);

  function showStory() {
    if (isSaving) {
      storyTabRef.current?.focus({ preventScroll: true });
    } else {
      focusStory.current = true;
    }
    onSideChange("back");
  }

  function insertStarter(starter) {
    const field = textarea.current;
    const { nextText, nextCaret } = insertStoryPrompt(message, starter, field.selectionStart, field.selectionEnd);
    field.focus({ preventScroll: true });
    if (nextText === message) {
      field.setSelectionRange(nextCaret, nextCaret);
    } else {
      selection.current = nextCaret;
      onMessageChange(nextText);
    }
  }

  function moveTab(event) {
    const sides = { ArrowLeft: isFlipped ? "front" : "back", ArrowRight: isFlipped ? "front" : "back", Home: "front", End: "back" };
    const next = sides[event.key];
    if (!next) return;
    event.preventDefault();
    onSideChange(next);
    (next === "front" ? photoTabRef : storyTabRef).current?.focus({ preventScroll: true });
  }

  const story = (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-letter-rule bg-letter-paper">
      <textarea
        ref={textarea}
        aria-label={`Story for memory ${slot}`}
        className="vg-ruled-card vg-paper-scroll min-h-0 flex-1 resize-none bg-transparent px-3 pt-1 pb-0 font-letter text-[19px] leading-[28px] text-letter-ink outline-none placeholder:text-muted-text/80"
        value={message}
        maxLength={MAX_STORY_CHARS}
        readOnly={isSaving}
        onChange={(event) => onMessageChange(event.target.value)}
        placeholder={`Write the sweet or funny story behind memory #${index + 1}...`}
      />
      <div className="vg-paper-scroll flex gap-1.5 overflow-x-auto border-t border-letter-rule bg-[#fff9fa] px-2.5 py-1.5">
        {starters.map((starter) => (
          <button
            key={starter}
            type="button"
            disabled={isSaving}
            className="shrink-0 rounded-full border border-letter-rule bg-blush-surface px-2.5 py-1 text-xs font-medium text-rose-900 hover:bg-primary-soft disabled:opacity-60"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => insertStarter(starter)}
          >
            {starter}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-letter-rule px-2.5 py-1.5">
        <span className={`text-xs font-semibold tabular-nums ${message.length >= STORY_WARN_THRESHOLD ? "text-letter-amber" : "text-muted-text"}`}>
          {message.length} / {MAX_STORY_CHARS}
        </span>
        <button
          type="button"
          className="vg-letter-button"
          onClick={() => {
            photoTabRef.current?.focus({ preventScroll: true });
            onSideChange("front");
          }}
        >
          Done · See Photo ↻
        </button>
      </div>
    </div>
  );

  return (
    <article
      aria-label={`Memory ${slot}`}
      onFocus={onActivate}
      className={`${frameStyles} ${isActive ? "vg-gingham vg-stationery-focused border-transparent" : "vg-stationery-idle border-border-soft bg-letter-paper"}`}
    >
      <div className={`${sheetStyles} space-y-2 p-2 ${isActive ? "border-border-focus" : "border-letter-rule"}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <span className={`${pillStyles} bg-primary-soft font-heading font-bold text-primary-hover`}>{slot}</span>
            <span className={`${pillStyles} ${statusColors[status.key]}`}>{status.label}</span>
            {dirty && <span className={`${pillStyles} bg-letter-amber-soft text-letter-amber`}>● Unsaved</span>}
          </div>
          <div role="tablist" aria-label={`Memory ${slot} side`} onKeyDown={moveTab} className="flex shrink-0 rounded-full border border-border-soft bg-primary-soft/90 p-0.5">
            {[[photoTab, "front", photoTabRef], [storyTab, "back", storyTabRef]].map(([label, value, ref]) => (
              <button
                key={value}
                ref={ref}
                type="button"
                id={`${panelId}-tab-${value}`}
                role="tab"
                tabIndex={side === value ? 0 : -1}
                aria-selected={side === value}
                aria-controls={`${panelId}-${value}`}
                className={`rounded-full px-2 py-1.5 text-xs font-semibold ${side === value ? "bg-primary text-white shadow-xs" : "text-muted-text hover:text-primary-hover"}`}
                onClick={() => value === "back" && !isFlipped ? showStory() : onSideChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-error">
            <span role="alert">{error}</span>
            <button type="button" aria-label="Dismiss image error" onClick={onDismissError} className="size-6 shrink-0 text-lg leading-none">×</button>
          </div>
        )}

        <FlipStage panelId={panelId} isFlipped={isFlipped} back={story} front={(
          <PhotoEditor
            imageUrl={imageUrl}
            imageFile={imageFile}
            savedImageFile={savedImageFile}
            message={message}
            index={index}
            disabled={isSaving}
            onPickFile={onPickFile}
            onDiscard={onDiscard}
            onShowStory={showStory}
          />
        )} />
      </div>
    </article>
  );
}

function ViewableLoveCard({ index, imageUrl, imageFile, messageText, isFlipped, isOpened, onFlip }) {
  const storyId = useId();
  const storyScroll = useRef(null);
  const slot = String(index + 1).padStart(2, "0");

  function scrollStory(event) {
    if (!isFlipped) return;
    const page = storyScroll.current.clientHeight;
    const steps = { ArrowUp: -28, ArrowDown: 28, PageUp: -page, PageDown: page };
    if (Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      storyScroll.current.scrollBy(0, steps[event.key]);
    }
  }

  const front = (
    <>
      <span className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-letter-rule bg-linear-to-br from-blush-surface to-primary-soft">
        {imageUrl || imageFile ? (
          <MemoryPhoto
            imageUrl={imageUrl}
            imageFile={imageFile}
            alt={`Photo for memory ${index + 1}`}
            className="size-full object-cover transition-transform duration-500 motion-safe:sm:group-hover:scale-[1.03]"
          />
        ) : (
          <span className="flex flex-col items-center gap-2 px-4 text-center font-letter text-xl text-rose-950">
            <span aria-hidden="true" className="text-4xl">💌</span>
            A secret note is waiting inside…
          </span>
        )}
        <span className={`${pillStyles} absolute top-3 left-3 border border-white/80 bg-white/85 text-rose-950 backdrop-blur-sm`}>#{slot}</span>
        <span className={`${pillStyles} absolute top-3 right-3 ${isOpened ? "bg-letter-saved-soft text-green-800" : "vg-unread-pulse bg-primary text-white"}`}>
          {isOpened ? "✓ Read 💕" : "New ✨"}
        </span>
      </span>
      <span className={chinStyles}>
        <span className="font-letter text-lg leading-tight text-letter-ink">{isOpened ? "Memory unlocked 💕" : "Tap to flip & read"}</span>
        <span className={`${pillStyles} shrink-0 ${isOpened ? "border border-border-soft text-rose-950" : "bg-primary-soft text-primary-hover"}`}>
          {isOpened ? "Flip ↻" : "Tap to flip 💌"}
        </span>
      </span>
    </>
  );

  const back = (
    <span className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-letter-rule bg-letter-paper">
      <span className="flex items-center justify-between gap-2 border-b border-letter-rule px-3 py-2">
        <span className={`${pillStyles} bg-primary-soft text-primary-hover`}>💌 Memory #{slot}</span>
        <span className="text-xs font-semibold text-green-800">✓ Unlocked</span>
      </span>
      <span ref={storyScroll} className="vg-paper-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <span id={storyId} className="vg-ruled-card block min-h-full font-letter text-[20px] leading-[28px] wrap-anywhere whitespace-pre-wrap text-letter-ink">
          {messageText?.trim() ? messageText : "No story added yet — just a favorite moment captured forever. 💕"}
        </span>
      </span>
      <span className="flex items-center justify-between gap-2 border-t border-letter-rule bg-blush-surface px-3 py-2 text-xs text-muted-text">
        Tap card to flip back
        <span className={`${pillStyles} shrink-0 border border-border-soft text-rose-950`}>See photo ↻</span>
      </span>
    </span>
  );

  return (
    <button
      type="button"
      aria-pressed={isFlipped}
      aria-label={`Flip memory ${slot}`}
      aria-describedby={isFlipped ? storyId : undefined}
      onClick={onFlip}
      onKeyDown={scrollStory}
      className={`group block w-full text-left ${frameStyles} ${isFlipped ? "vg-gingham vg-stationery-focused border-transparent" : "vg-stationery-idle border-border-soft bg-letter-paper"}`}
    >
      <span className={`${sheetStyles} p-2 ${isFlipped ? "border-border-focus" : "border-letter-rule"}`}>
        <FlipStage view isFlipped={isFlipped} front={front} back={back} />
      </span>
    </button>
  );
}

export default function LoveCard({ mode, ...props }) {
  return mode === "view" ? <ViewableLoveCard {...props} /> : <EditableLoveCard {...props} />;
}
