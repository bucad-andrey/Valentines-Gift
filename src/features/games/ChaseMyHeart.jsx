import { useEffect, useReducer } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import heartImg from "/heart.png";
import bombImg from "/bomb.png";

const GAME_CONFIG = {
  HEARTS_TO_WIN: 2,
  STARTING_LIVES: 3,
  TIME_LIMIT: 30,
  MAX_ITEMS: 15,
  BOMB_CHANCE: 0.3,
};

const MESSAGES = {
  encouragement: "Try again 💖 Don’t give up!",
  win: "You touched my heart successfully 💘",
  lose: "Oops! My heart slipped away 💔",
};

const BOMB_IMAGES = [bombImg];

const DEBUG_CHASE_MY_HEART =
  (typeof import.meta !== "undefined" && import.meta.env?.DEV) ||
  (typeof window !== "undefined" &&
    window.localStorage?.getItem("debugChaseMyHeart") === "1");

const INITIAL_STATE = {
  status: "idle",
  score: 0,
  lives: GAME_CONFIG.STARTING_LIVES,
  timeLeft: GAME_CONFIG.TIME_LIMIT,
  items: [],
  message: "",
};

function gameReducer(state, action) {
  switch (action.type) {
    case "START_GAME":
      return {
        ...INITIAL_STATE,
        status: "playing",
      };

    case "TICK":
      if (state.timeLeft <= 1) {
        return {
          ...state,
          status: "lost",
          message: MESSAGES.encouragement,
        };
      }
      return {
        ...state,
        timeLeft: state.timeLeft - 1,
      };

    case "GAIN_POINT": {
      const newScore = state.score + 1;
      if (newScore >= GAME_CONFIG.HEARTS_TO_WIN) {
        return {
          ...state,
          score: newScore,
          status: "won",
          message: MESSAGES.win,
        };
      }
      return { ...state, score: newScore };
    }

    case "HIT_BOMB": {
      const newLives = state.lives - 1;
      if (newLives <= 0) {
        return {
          ...state,
          lives: 0,
          status: "lost",
          message: MESSAGES.encouragement,
        };
      }
      return { ...state, lives: newLives };
    }

    case "SPAWN_ITEM":
      return {
        ...state,
        items: [...state.items, action.payload],
      };

    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((item) => item.id !== action.payload),
      };

    case "CLEAR_ITEMS":
      return {
        ...state,
        items: [],
      };

    default:
      return state;
  }
}

function FloatingItem({ item, onClick }) {
  return (
    <motion.div
      whileTap={
        item.type === "heart"
          ? { scale: 1.2 }
          : { rotate: [0, -10, 10, -10, 0] }
      }
      onPointerDown={onClick}
      className="absolute flex items-center justify-center"
      style={{
        left: `${item.x}%`,
        width: item.size + 20,
        height: item.size + 20,
        touchAction: "none",
      }}
      initial={{ bottom: -60, opacity: 0 }}
      animate={{ bottom: "100%", opacity: 1 }}
      transition={{ duration: 5, ease: "linear" }}
    >
      <img
        src={item.image}
        alt={item.type}
        draggable={false}
        className="pointer-events-none select-none"
        style={{ width: item.size }}
      />
    </motion.div>
  );
}

export default function ChaseMyHeart() {
  const [state, dispatch] = useReducer(gameReducer, INITIAL_STATE);
  const navigate = useNavigate();

  // Countdown timer
  useEffect(() => {
    if (state.status !== "playing") return undefined;

    const timer = setInterval(() => {
      dispatch({ type: "TICK" });
    }, 1000);

    return () => clearInterval(timer);
  }, [state.status]);

  // Spawn hearts and bombs
  useEffect(() => {
    if (state.status !== "playing") return undefined;
    if (state.items.length >= GAME_CONFIG.MAX_ITEMS) return undefined;

    const spawnDelay = Math.random() * 800 + 400;
    const spawner = setTimeout(() => {
      const isBomb = Math.random() < GAME_CONFIG.BOMB_CHANCE;
      const newItem = {
        id: crypto.randomUUID(),
        type: isBomb ? "bomb" : "heart",
        x: Math.random() * 80 + 10,
        size: Math.random() * 30 + 40,
        expiresAt: Date.now() + 3000,
        image: isBomb
          ? BOMB_IMAGES[Math.floor(Math.random() * BOMB_IMAGES.length)]
          : heartImg,
      };

      if (DEBUG_CHASE_MY_HEART) {
        console.log("[ChaseMyHeart] spawn", newItem);
      }

      dispatch({ type: "SPAWN_ITEM", payload: newItem });
    }, spawnDelay);

    return () => clearTimeout(spawner);
  }, [state.items, state.status]);

  // Remove expired items
  useEffect(() => {
    if (state.status !== "playing") return;

    const now = Date.now();
    state.items.forEach((item) => {
      if (item.expiresAt <= now) {
        dispatch({ type: "REMOVE_ITEM", payload: item.id });
      }
    });
  }, [state.items, state.status]);

  return (
    <div className="w-full relative min-h-screen bg-pink-100 flex flex-col items-center justify-center overflow-hidden">
      {/* HUD */}
      <div className="flex gap-6 text-lg font-semibold mb-4 text-black absolute top-0">
        <span>
          ❤️ {state.score}/{GAME_CONFIG.HEARTS_TO_WIN}
        </span>
        <span>💣 Lives: {state.lives}</span>
        <span>⏱ {state.timeLeft}s</span>
      </div>

      {/* Start / Win / Loss Overlay */}
      {state.status !== "playing" && (
        <div className="text-center text-black">
          <p className="text-xl mb-4">{state.message}</p>
          <button
            type="button"
            onClick={() => {
              if (state.status === "won") {
                navigate("../introduction");
              } else {
                dispatch({ type: "START_GAME" });
              }
            }}
            className="px-6 py-3 rounded-xl bg-pink-500 text-white hover:bg-pink-600 transition"
          >
            {state.status === "idle"
              ? "Start"
              : state.status === "won"
                ? "Continue"
                : "Play Again"}
          </button>
        </div>
      )}

      {/* Play Field */}
      {state.status === "playing" && (
        <div className="absolute inset-0">
          {state.items.map((item) => (
            <FloatingItem
              key={item.id}
              item={item}
              onClick={() => {
                if (state.status !== "playing") return;

                dispatch({ type: "REMOVE_ITEM", payload: item.id });
                if (item.type === "heart") {
                  dispatch({ type: "GAIN_POINT" });
                } else {
                  dispatch({ type: "HIT_BOMB" });
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
