import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { advanceRound, catchItem, newRound, GOAL, ROUND_MS, TRAVEL_MS, LANES } from "./chaseMyHeartUtils";
import { useGameAudio } from "./chaseMyHeartAudio";
import styles from "./ChaseMyHeart.module.css";
import envelope from "./chaseEnvelope.svg";
import heart from "/heart.png";
import bomb from "/bomb.png";

function ResultCard({ round, onAction }) {
  const { status, score, elapsed } = round;
  const [title, description, note, action] = {
    welcome: ["Chase My Heart", `Catch ${GOAL} hearts to open your letter.`, "Avoid bombs · 3 lives · 30 sec", "Let’s play"],
    paused: ["Take a breather", "Your hearts are safe.", `${score} of ${GOAL} hearts · ${Math.ceil((ROUND_MS - elapsed) / 1000)} seconds left`, "Resume"],
    won: ["You caught my heart!", "Your letter is ready to open.", "♥   ♥   ♥   ♥   ♥", "Open letter"],
    timeout: ["Time’s up!", `${score} of ${GOAL} hearts caught.`, "Let’s give it another go.", "Try again"],
    empty: ["Almost there!", "You ran out of lives.", "Try dodging the bombs.", "Try again"],
  }[status];

  return (
    <section className={styles.card}>
      <small>✦ LOVE LETTER ARCADE ✦</small>
      <img src={envelope} alt="" className={status === "won" ? styles.reveal : ""} />
      <h1>{title}</h1>
      <p>{description}</p>
      <div className={styles.note}>{note}</div>
      <button type="button" autoFocus={status !== "welcome"} onClick={onAction}>
        {action} <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}

function Playfield({ round, onHit, onPause, feedback }) {
  const reduced = useReducedMotion();
  const { score, lives, items, elapsed } = round;
  const seconds = Math.ceil((ROUND_MS - elapsed) / 1000);
  return (
    <section className={styles.game}>
      <div className={styles.row}>
        <h1>Chase My Heart</h1>
        <button type="button" aria-label="Pause game" onClick={onPause}>Ⅱ</button>
      </div>
      <div className={styles.hud}>
        <span>♥ {score}/{GOAL}</span>
        <span className={seconds <= 5 ? styles.low : styles.clock}>{seconds} s</span>
        <span aria-label={`${lives} lives`}>{"♥ ".repeat(lives)}{"♡ ".repeat(3 - lives)}</span>
        <div className={styles.track}><div style={{ transform: `scaleX(${1 - elapsed / ROUND_MS})` }} /></div>
      </div>
      <div className={styles.field} role="group" aria-label="Catch hearts and avoid bombs">
        {items.map(item => {
          const progress = reduced ? item.slot : (elapsed - item.born) / TRAVEL_MS;
          return (
            <button key={item.id} type="button" className={styles.target}
              aria-label={item.bomb ? "Bomb" : "Catch heart"}
              style={{
                left: `${(item.lane + 0.5) * 100 / LANES}%`,
                top: `${progress * 100}%`,
                transform: `translate(-50%, -${progress * 100}%)`,
              }}
              onPointerDown={event => {
                if (event.button !== 0) return;
                event.preventDefault();
                onHit(item);
              }}
              onClick={event => { if (event.detail === 0) onHit(item); }}
            >
              <img src={item.bomb ? bomb : heart} alt="" draggable={false} />
            </button>
          );
        })}
        {feedback && (
          <motion.div key={feedback.id} className={styles.feedback}
            initial={{ opacity: 1 }} animate={{ opacity: 0, y: reduced ? 0 : -20 }}
            transition={{ duration: 0.55 }}
            style={{ left: `${(feedback.lane + 0.5) * 100 / LANES}%`, top: `${feedback.position * 85 + 5}%` }}>
            {feedback.bomb ? "−1" : "✧ +1"}
          </motion.div>
        )}
      </div>
      <footer aria-live="polite" className={styles.note}>
        {score === GOAL - 1 ? "One last heart!" : `${GOAL - score} more to go!`}
        <span className="sr-only">{lives} lives left</span>
      </footer>
    </section>
  );
}

export default function ChaseMyHeart() {
  const navigate = useNavigate();
  const audio = useGameAudio();
  const reduced = useReducedMotion();
  const [round, setRound] = useState({ status: "welcome", score: 0, elapsed: 0 });
  const [muted, setMuted] = useState(false);
  const [feedback, setFeedback] = useState(null);
  // Pointer events and the frame loop must both see the latest consumed IDs.
  const current = useRef(round);
  const started = useRef(0);

  function commit(next) {
    current.current = next;
    setRound(next);
  }

  function toggleSound() {
    if (muted) audio.current?.play("pop");
    else audio.current?.stop();
    setMuted(!muted);
  }

  function start() {
    if (current.current.status === "won") {
      navigate("../introduction");
      return;
    }
    const next = current.current.status === "paused"
      ? { ...current.current, status: "playing" } : newRound();
    audio.current?.stop();
    if (!muted) audio.current?.unlock();
    started.current = performance.now() - next.elapsed;
    setFeedback(null);
    commit(next);
  }

  function update({ item, pause = false } = {}) {
    if (current.current.status !== "playing") return;
    const now = advanceRound(current.current, performance.now() - started.current);
    let next = now;
    if (now.status === "timeout") {
      if (!muted) audio.current?.play("lose");
    } else if (pause) {
      audio.current?.stop();
      next = { ...now, status: "paused" };
    } else if (item) {
      next = catchItem(now, item.id);
      if (next !== now) {
        if (!muted) {
          audio.current?.play(item.bomb ? "bomb" : "pop");
          if (next.status === "won") audio.current?.play("win");
          if (next.status === "empty") audio.current?.play("lose");
        }
        setFeedback({ ...item, position: reduced ? item.slot : (now.elapsed - item.born) / TRAVEL_MS });
      }
    }
    commit(next);
  }

  const tick = useEffectEvent(() => update());
  useEffect(() => {
    if (round.status !== "playing") return;
    let frame;
    function animate() {
      tick();
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [round.status]);

  const onHidden = useEffectEvent(() => {
    if (document.hidden) update({ pause: true });
  });
  const onKey = useEffectEvent(event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "m") toggleSound();
    if (key === "p" || key === "escape") {
      if (current.current.status === "paused") start();
      else update({ pause: true });
    }
    if (current.current.status === "playing" && ["1", "2", "3", "4"].includes(key)) {
      update({ item: current.current.items.find(i => i.lane === Number(key) - 1) });
    }
  });
  useEffect(() => {
    function key(event) { onKey(event); }
    function visibility() { onHidden(); }
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <div className={styles.screen}>
      <article className={styles.paper}>
        <button type="button" className={styles.sound} aria-label={muted ? "Enable sound" : "Mute sound"}
          onClick={toggleSound}>
          <svg viewBox="0 0 24 24" width="23" height="23" stroke="currentColor" fill="none"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 9h4l5-4v14l-5-4H3Z" />
            <path d={muted ? "M16 9l6 6m0-6-6 6" : "M16 9q3 3 0 6M19 5q7 7 0 14"} />
          </svg>
        </button>
        {round.status === "playing"
          ? <Playfield round={round} feedback={feedback} onHit={item => update({ item })}
              onPause={() => update({ pause: true })} />
          : <ResultCard round={round} onAction={start} />}
      </article>
    </div>
  );
}
