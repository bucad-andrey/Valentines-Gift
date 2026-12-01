import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import headImg from "./head.jpg";

const SNAKE_CONFIG = {
  GRID_SIZE: 20,
  CANVAS_MAX_SIZE: 420,
  SPEED: 120,
  WIN_SCORE: 10,
};

const OPPOSITE = {
  UP: "DOWN",
  DOWN: "UP",
  LEFT: "RIGHT",
  RIGHT: "LEFT",
};

const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 },
];

const INITIAL_FOOD = { x: 15, y: 10 };

const MOBILE_CONTROL_CELLS = [
  { kind: "empty" },
  { kind: "btn", label: "W", dir: "UP", color: "rose" },
  { kind: "empty" },
  { kind: "btn", label: "A", dir: "LEFT", color: "pink" },
  { kind: "heart" },
  { kind: "btn", label: "D", dir: "RIGHT", color: "pink" },
  { kind: "empty" },
  { kind: "btn", label: "S", dir: "DOWN", color: "rose" },
  { kind: "empty" },
];

function createFoodOutsideSnake(snakeArr) {
  let newFood;
  do {
    newFood = {
      x: Math.floor(Math.random() * SNAKE_CONFIG.GRID_SIZE),
      y: Math.floor(Math.random() * SNAKE_CONFIG.GRID_SIZE),
    };
  } while (
    (snakeArr || []).some(
      (part) => part.x === newFood.x && part.y === newFood.y
    )
  );
  return newFood;
}

function useSnakeGame() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState(INITIAL_FOOD);
  const [direction, setDirection] = useState("RIGHT");
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState("PLAYING");
  const intervalRef = useRef(null);

  const changeDirection = useCallback((newDir) => {
    setDirection((prev) => (OPPOSITE[newDir] === prev ? prev : newDir));
  }, []);

  const resetGame = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setSnake(INITIAL_SNAKE);
    setFood(INITIAL_FOOD);
    setDirection("RIGHT");
    setScore(0);
    setStatus("PLAYING");
  }, []);

  // WASD keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.key.toLowerCase()) {
        case "w":
          changeDirection("UP");
          break;
        case "s":
          changeDirection("DOWN");
          break;
        case "a":
          changeDirection("LEFT");
          break;
        case "d":
          changeDirection("RIGHT");
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [changeDirection]);

  // Game tick loop
  useEffect(() => {
    if (status !== "PLAYING") return undefined;

    intervalRef.current = setInterval(() => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        let newHead;

        switch (direction) {
          case "UP":
            newHead = { x: head.x, y: head.y - 1 };
            break;
          case "DOWN":
            newHead = { x: head.x, y: head.y + 1 };
            break;
          case "LEFT":
            newHead = { x: head.x - 1, y: head.y };
            break;
          case "RIGHT":
            newHead = { x: head.x + 1, y: head.y };
            break;
          default:
            newHead = head;
        }

        // Wall collision
        if (
          newHead.x < 0 ||
          newHead.x >= SNAKE_CONFIG.GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= SNAKE_CONFIG.GRID_SIZE
        ) {
          clearInterval(intervalRef.current);
          setStatus("WALL");
          return prevSnake;
        }

        // Self collision
        if (
          prevSnake.some((part) => part.x === newHead.x && part.y === newHead.y)
        ) {
          clearInterval(intervalRef.current);
          setStatus("LOSE");
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((prev) => {
            const next = prev + 1;
            if (next >= SNAKE_CONFIG.WIN_SCORE) {
              clearInterval(intervalRef.current);
              setStatus("WIN");
            } else {
              setFood(createFoodOutsideSnake(newSnake));
            }
            return next;
          });
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }, SNAKE_CONFIG.SPEED);

    return () => clearInterval(intervalRef.current);
  }, [direction, status, food]);

  return {
    snake,
    food,
    score,
    status,
    changeDirection,
    resetGame,
  };
}

function GameCanvas({ snake, food }) {
  const canvasRef = useRef(null);
  const headImageRef = useRef(null);
  const [imageReady, setImageReady] = useState(false);

  // Preload and cache head sprite once.
  useEffect(() => {
    const img = new Image();
    img.src = headImg;
    img.onload = () => {
      headImageRef.current = img;
      setImageReady(true);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    const size = SNAKE_CONFIG.CANVAS_MAX_SIZE;
    canvas.width = size;
    canvas.height = size;
    const cellSize = size / SNAKE_CONFIG.GRID_SIZE;

    ctx.clearRect(0, 0, size, size);

    // Draw snake body (hearts)
    ctx.fillStyle = "pink";
    snake.slice(1).forEach((part) => {
      ctx.fillText(
        "💖",
        part.x * cellSize + 2,
        part.y * cellSize + cellSize - 2
      );
    });

    // Draw snake head (cached sprite)
    const head = snake[0];
    if (headImageRef.current && imageReady) {
      ctx.drawImage(
        headImageRef.current,
        head.x * cellSize,
        head.y * cellSize,
        cellSize,
        cellSize
      );
    }

    // Draw food
    ctx.fillStyle = "red";
    ctx.fillRect(food.x * cellSize, food.y * cellSize, cellSize, cellSize);
  }, [snake, food, imageReady]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        border: "2px solid #ff8fb1",
        borderRadius: "16px",
        boxShadow: "0 8px 20px rgba(255, 143, 177, 0.35)",
        backgroundColor: "#fff",
      }}
    />
  );
}

export default function EatMeGame() {
  const { snake, food, score, status, changeDirection, resetGame } =
    useSnakeGame();
  const navigate = useNavigate();
  const showOverlay = ["WIN", "LOSE", "WALL"].includes(status);

  // Handle Enter / Space after win or collision
  useEffect(() => {
    const handleKey = (e) => {
      if (status === "PLAYING") return;
      if (e.key === "Enter" || e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (status === "WIN") {
          navigate("../finalMessage");
        } else {
          resetGame();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [status, navigate, resetGame]);

  return (
    <section className="eatMeContainer">
      <div className="something">
        <h2 className="text-2xl sm:text-3xl font-semibold mb-2">
          Eat Me <span className="inline-block">💖</span>
        </h2>
        <p className="text-sm mb-4">
          Desktop: use <span className="font-semibold">W A S D</span> • Mobile:
          use the buttons below
        </p>

        <div className="flex flex-col items-center">
          <GameCanvas snake={snake} food={food} />

          {/* Mobile D-Pad */}
          <div className="sm:hidden mt-4">
            <div className="rounded-3xl bg-white/55 backdrop-blur-xl border border-white/40 shadow-(--box-shadow-soft) px-3 py-3">
              <div className="grid grid-cols-3 gap-2 place-items-center">
                {MOBILE_CONTROL_CELLS.map((cell, idx) => {
                  if (cell.kind === "empty") {
                    return <div key={idx} className="w-12 h-12" />;
                  }

                  if (cell.kind === "heart") {
                    return (
                      <div
                        key={idx}
                        className="w-12 h-12 rounded-2xl bg-transparent border border-white/40 flex items-center justify-center text-rose-500 shadow"
                        aria-hidden="true"
                      >
                        💗
                      </div>
                    );
                  }

                  const color =
                    cell.color === "rose" ? "bg-rose-500" : "bg-pink-500";

                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Move ${cell.dir.toLowerCase()}`}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        changeDirection(cell.dir);
                      }}
                      onClick={() => changeDirection(cell.dir)}
                      className={`w-12 h-12 rounded-2xl text-white font-semibold shadow-lg active:scale-95 transition flex items-center justify-center border border-white/40 ${color}`}
                    >
                      {cell.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-center gap-3 text-primary-soft">
          <p className="font-medium">
            Score: <span className="font-semibold">{score}</span>
          </p>
          <span>•</span>
          <p className="text-sm">
            Goal: {score}/{SNAKE_CONFIG.WIN_SCORE}
          </p>
        </div>

        <p className="sm:hidden mt-4 text-xs">
          Tip: tap gently—no need to hold.
        </p>
      </div>

      {showOverlay && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            backgroundColor: "rgba(255, 255, 255, 0.8)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "24px",
          }}
        >
          {status === "WIN" && <p className="text-black">You won 💖</p>}
          {status === "LOSE" && (
            <p className="text-black">Don&apos;t eat yourself 😅</p>
          )}
          {status === "WALL" && (
            <p className="text-black">Don&apos;t eat the wall 😂</p>
          )}

          <div style={{ marginTop: "5px", display: "flex", gap: "12px" }}>
            {(status === "LOSE" || status === "WALL") && (
              <button
                type="button"
                style={{
                  padding: "10px 20px",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
                onClick={resetGame}
              >
                Try Again
              </button>
            )}

            {status === "WIN" && (
              <button
                type="button"
                style={{
                  padding: "10px 20px",
                  fontSize: "18px",
                  cursor: "pointer",
                }}
                onClick={() => navigate("../finalMessage")}
              >
                See Final Message
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
