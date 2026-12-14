import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchLatestPuzzleImages } from "../../lib/firebase";
import { useGameAudio } from "./gameAudio";
import { dropTarget, photoBounds, placement, shufflePieces, SIDE, TOTAL } from "./puzzleGameUtils";
import cards from "./puzzleCards.svg";
import sample from "./puzzleSample.jpg";
import s from "./PuzzleGame.module.css";

const clips = ["win"];
const cells = Array.from({ length: TOTAL }, (_, i) => i);
const classes = (...names) => names.filter(Boolean).join(" ");

// Draw once, then slice the same square for the guide, tiles and keepsake.
// Drawing directly avoids reading back pixels from cross-origin sender images.
function preparePhoto(image) {
  const canvas = document.createElement("canvas");
  const size = 1080;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const bounds = photoBounds(image.naturalWidth, image.naturalHeight, size);
  ctx.fillStyle = "#ffe4eb";
  ctx.fillRect(0, 0, size, size);
  if (bounds.width !== bounds.height) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.filter = "blur(18px)";
    ctx.drawImage(image, -30, -30, size + 60, size + 60);
    ctx.restore();
    ctx.fillStyle = "#fff7ee";
    ctx.font = "46px Georgia";
    cells.forEach(i => {
      const x = (i % SIDE) * size / SIDE;
      const y = Math.floor(i / SIDE) * size / SIDE;
      ctx.fillText("✦♡✧♥✧✦♡✧♥"[i], x + 50, y + 80);
      ctx.fillText("♡✦♥✧♥✧✦♡✧"[i], x + 255, y + 305);
    });
  }
  ctx.drawImage(image, bounds.left, bounds.top, bounds.width, bounds.height);
  return canvas;
}

function Photo({ photo, id, label }) {
  const ref = useRef(null);
  const size = id == null ? photo.width : photo.width / SIDE;
  useLayoutEffect(() => {
    const x = id == null ? 0 : id % SIDE * size;
    const y = id == null ? 0 : Math.floor(id / SIDE) * size;
    ref.current.getContext("2d").drawImage(photo, x, y, size, size, 0, 0, size, size);
  }, [photo, size, id]);
  return <canvas ref={ref} width={size} height={size} aria-label={label}
    role={label ? "img" : undefined} aria-hidden={!label} />;
}

function PuzzleCard({ status, photo, count, primary, secondary }) {
  const [title, body, note, action, other] = {
    loading: ["Finding the pieces…", "Getting your photo ready."],
    error: ["Photo unavailable", "We couldn’t open this photo. Try again or play with the sample.", null, "Retry", "Use sample photo"],
    welcome: ["You Complete Me", "Put the pieces together to reveal a little memory of us.", "9 pieces · Unlimited tries", "Let’s play →"],
    paused: ["Take a breather", "Your pieces will be right here.", `${count} of 9 pieces in place`, "Resume →", "Start over"],
    won: ["You completed me!", "9 of 9 pieces complete", null, "Continue →", "Play again"],
  }[status];
  const won = status === "won";
  return (
    <section className={classes(s.card, won && s.won)}>
      {!won && <>
        <div className={s.eyebrow}>✦ LOVE LETTER ARCADE ✦</div>
        <img className={classes(s.art, status === "loading" && s.loading)} src={cards} alt="" />
      </>}
      <h1 aria-live="polite">{title}</h1>
      {won && (
        <figure className={classes(s.pola, s.final)}>
          <Photo photo={photo} label="Completed puzzle photograph" />
          <figcaption>Every piece fits ♡</figcaption>
        </figure>
      )}
      <p>{body}</p>
      {note && <div className={s.hand}>{note}</div>}
      {action && <button type="button" className={s.primary} autoFocus={won || status === "paused"} onClick={primary}>{action}</button>}
      {other && <button type="button" className={s.link} onClick={secondary}>{other}</button>}
    </section>
  );
}

function PuzzleBoard({ photo, order, placed, hint, toggleHint, onPlace }) {
  const board = useRef(null);
  const tray = useRef(null);
  const drag = useRef(null);
  const [ghost, setGhost] = useState(null);
  const [selected, setSelected] = useState(null);
  const [wrong, setWrong] = useState(null);
  const [snap, setSnap] = useState(null);

  useEffect(() => {
    if (wrong === null) return;
    const timer = setTimeout(() => setWrong(null), 900);
    return () => clearTimeout(timer);
  }, [wrong]);

  function cancel() {
    const active = drag.current;
    drag.current = null;
    if (active?.node.hasPointerCapture(active.pointerId)) {
      active.node.releasePointerCapture(active.pointerId);
    }
    setGhost(null);
  }

  useEffect(() => {
    function escape(event) {
      if (event.key !== "Escape") return;
      cancel();
      setSelected(null);
      setWrong(null);
    }
    window.addEventListener("resize", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("resize", cancel);
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", escape);
    };
  }, []);

  function choose(id, keyboard = false) {
    if (drag.current) return;
    setWrong(null);
    setSelected(selected === id ? null : id);
    if (keyboard && selected !== id) board.current.querySelector("button:enabled")?.focus();
  }

  function place(id, target, keyboard = false) {
    if (drag.current) return;
    const result = placement(placed, id, target);
    if (result === "ignore") return;
    onPlace(id, result);
    if (result === "wrong") {
      setWrong({ target });
      setSelected(id);
      return;
    }
    setSelected(null);
    setWrong(null);
    setSnap(id);
    if (keyboard) {
      const next = order.find(piece => piece !== id && !placed.has(piece));
      if (next != null) tray.current.querySelector(`[data-piece="${next}"]`)?.focus();
    }
  }

  function grab(event, id) {
    if (drag.current || event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    const node = event.currentTarget;
    const rect = node.getBoundingClientRect();
    drag.current = {
      id, node, pointerId: event.pointerId, size: rect.width,
      startX: event.clientX, startY: event.clientY,
      dx: event.clientX - rect.left, dy: event.clientY - rect.top, moving: false,
    };
    node.setPointerCapture(event.pointerId);
  }

  function follow(event) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return null;
    const { startX, startY, dx, dy, size, id } = active;
    if (!active.moving && Math.hypot(event.clientX - startX, event.clientY - startY) < 6) return null;
    active.moving = true;
    const left = event.clientX - dx;
    const top = event.clientY - dy;
    const target = dropTarget(board.current.getBoundingClientRect(), left + size / 2, top + size / 2);
    return { id, left, top, size, target };
  }

  function release(event) {
    const active = drag.current;
    if (!active || event.pointerId !== active.pointerId) return;
    const end = follow(event);
    cancel();
    if (!end) choose(active.id);
    else place(active.id, end.target);
  }

  function interrupt(event) {
    if (event.pointerId === drag.current?.pointerId) cancel();
  }

  const count = placed.size;
  const message = count === TOTAL ? "Every piece fits!" : wrong ? "Almost! Try another square."
    : selected === null ? "Drag or tap a piece to play" : "Now choose a square";

  return (
    <section className={s.play}>
      <div className={classes(s.line, s.title)}><h2>You Complete Me</h2></div>
      <div className={classes(s.line, s.progress)}>
        <div className={s.count}>
          <span aria-live="polite">♥ {count} / {TOTAL} pieces</span>
          <div className={s.track}><div className={s.bar} style={{ width: `${count / TOTAL * 100}%` }} /></div>
        </div>
        <button type="button" className={s.hint} aria-pressed={hint} onClick={toggleHint}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM9 22h6" />
          </svg>
          {hint ? "Hide" : "Hint"}
        </button>
      </div>
      <div className={s.workspace}>
        <figure className={s.pola}>
          <div ref={board} className={s.board} role="group" aria-label="Photo board">
            {hint && <Photo photo={photo} />}
            {cells.map(i => (
              <button type="button" key={i} disabled={placed.has(i)}
                className={classes(s.cell, placed.has(i) && s.pic, ghost?.target === i && s.hover,
                  wrong?.target === i && s.wrong, snap === i && s.snapped)}
                aria-label={`Row ${1 + Math.floor(i / SIDE)}, column ${1 + i % SIDE}${placed.has(i) ? ", placed" : ""}`}
                onClick={e => place(selected, i, e.detail === 0)}>
                {placed.has(i) && <Photo photo={photo} id={i} />}
              </button>
            ))}
          </div>
          <figcaption>A piece of us ♡</figcaption>
        </figure>
        <div className={s.trayWrap}>
          <div className={s.message} role="status">{message}</div>
          <div ref={tray} className={s.tray} role="group" aria-label="Pieces">
            {order.map((id, index) => placed.has(id)
              ? <div key={id} className={s.hole} aria-hidden="true">✓</div>
              : <button type="button" key={id} data-piece={id} aria-label={`Piece ${index + 1}`}
                  aria-pressed={selected === id}
                  className={classes(s.piece, s.pic, selected === id && s.selected, ghost?.id === id && s.dragging)}
                  onPointerDown={e => grab(e, id)}
                  onPointerMove={e => { if (drag.current?.pointerId === e.pointerId) setGhost(follow(e)); }}
                  onPointerUp={release} onPointerCancel={interrupt} onLostPointerCapture={interrupt}
                  onClick={e => { if (e.detail === 0) choose(id, true); }}>
                  <Photo photo={photo} id={id} />
                </button>
            )}
          </div>
        </div>
      </div>
      {ghost && <div aria-hidden="true" className={s.ghost}
        style={{ left: ghost.left, top: ghost.top, width: ghost.size, height: ghost.size }}>
        <Photo photo={photo} id={ghost.id} />
      </div>}
    </section>
  );
}

function PuzzleSession({ userId, onComplete }) {
  const navigate = useNavigate();
  const audio = useGameAudio(clips);
  const [muted, setMuted] = useState(false);
  const [request, setRequest] = useState({ sampleOnly: false });
  const [photo, setPhoto] = useState(null);
  const [status, setStatus] = useState("loading");
  const [order, setOrder] = useState([]);
  const [placed, setPlaced] = useState(new Set());
  const [hint, setHint] = useState(false);
  const playing = status === "playing";
  const complete = placed.size === TOTAL;

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      cancelled = true;
      setStatus("error");
    }, 12000);

    async function load() {
      try {
        const images = request.sampleOnly || !userId ? [] : await fetchLatestPuzzleImages(userId);
        if (cancelled) return;
        const image = new Image();
        image.src = images[0]?.imageUrl || sample;
        await image.decode();
        if (cancelled) return;
        setPhoto(preparePhoto(image));
        setStatus("welcome");
      } catch {
        if (!cancelled) setStatus("error");
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [request, userId]);

  function retry(sampleOnly) {
    setStatus("loading");
    setRequest({ sampleOnly });
  }

  function start() {
    audio.current?.stop();
    if (!muted) audio.current?.unlock();
    setOrder(shufflePieces());
    setPlaced(new Set());
    setHint(false);
    setStatus("playing");
  }

  function togglePause() {
    if (playing && !complete) {
      audio.current?.stop();
      setStatus("paused");
    } else if (status === "paused") {
      if (!muted) audio.current?.unlock();
      setStatus("playing");
    }
  }

  function toggleSound() {
    if (muted) audio.current?.chime([740, 988]);
    else audio.current?.stop();
    setMuted(!muted);
  }

  function toggleHint() {
    if (!hint && !muted) audio.current?.chime([740, 988]);
    setHint(!hint);
  }

  function onPlace(id, result) {
    if (result === "wrong") {
      if (!muted) audio.current?.chime([390, 290], true);
      return;
    }
    if (!muted) audio.current?.chime([880, 1109, 1318]);
    setPlaced(prev => new Set(prev).add(id));
  }

  const reveal = useEffectEvent(() => {
    setStatus("won");
    if (!muted && !document.hidden && !audio.current?.play("win")) {
      audio.current?.chime([523, 659, 784, 1047]);
    }
  });
  useEffect(() => {
    if (!complete || !playing) return;
    const timer = setTimeout(() => reveal(), 430);
    return () => clearTimeout(timer);
  }, [complete, playing]);

  const onKey = useEffectEvent(event => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.toLowerCase() === "p") togglePause();
    if (event.key.toLowerCase() === "m") toggleSound();
  });
  const onVisibility = useEffectEvent(() => {
    if (!document.hidden) return;
    audio.current?.stop();
    if (playing) togglePause();
  });
  useEffect(() => {
    function key(event) { onKey(event); }
    function visibility() { onVisibility(); }
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  function primary() {
    if (status === "won") {
      if (onComplete) onComplete();
      else navigate("../pictureMessage");
    } else if (status === "error") retry(false);
    else if (status === "paused") togglePause();
    else start();
  }

  return (
    <div className={s.device}>
      <div className={s.stage}>
        <article className={classes(s.paper, playing && s.playing)}>
          <div className={s.controls}>
            {playing && <button type="button" className={s.icon} aria-label="Pause puzzle"
              disabled={complete} onClick={togglePause}>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <rect x="4" y="3" width="4" height="14" rx="1.4" />
                <rect x="12" y="3" width="4" height="14" rx="1.4" />
              </svg>
            </button>}
            <button type="button" className={s.icon} aria-label={muted ? "Enable sound" : "Mute sound"}
              onClick={toggleSound}>
              <svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9h4l5-4v14l-5-4H3Z" />
                <path d={muted ? "M16 9l6 6m0-6-6 6" : "M16 9q3 3 0 6M19 5q7 7 0 14"} />
              </svg>
            </button>
          </div>
          {playing
            ? <PuzzleBoard photo={photo} order={order} placed={placed} hint={hint}
                toggleHint={toggleHint} onPlace={onPlace} />
            : <PuzzleCard status={status} photo={photo} count={placed.size} primary={primary}
                secondary={status === "error" ? () => retry(true) : start} />}
        </article>
      </div>
    </div>
  );
}

export default function PuzzleGame({ userId, onComplete }) {
  return <PuzzleSession key={userId} userId={userId} onComplete={onComplete} />;
}
