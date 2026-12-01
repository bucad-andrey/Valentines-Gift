import { forwardRef, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchLatestPuzzleImages } from "../../lib/firebase";

const PUZZLE_CONFIG = {
  cols: 3,
  rows: 2,
  pieceSize: 100,
  snapDistance: 30,
  maxMistakes: 50,
  imageUrl: "https://picsum.photos/600/400",
};

function createInitialPieces({ cols, rows, pieceSize }) {
  const temp = [];
  let id = 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      temp.push({
        id,
        correctX: col * pieceSize,
        correctY: row * pieceSize,
        homeX: 0,
        homeY: 0,
        x: 0,
        y: 0,
        isPlaced: false,
        isDragging: false,
      });
      id += 1;
    }
  }

  return temp;
}

function usePuzzleGame({ cols, rows, pieceSize, snapDistance, boardRef }) {
  const [showHint, setShowHint] = useState(true);
  const [activePieceId, setActivePieceId] = useState(null);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [boardOffset, setBoardOffset] = useState({ x: 0, y: 0 });
  const [mistakes, setMistakes] = useState(0);
  const [pieces, setPieces] = useState(() =>
    createInitialPieces({ cols, rows, pieceSize })
  );

  const isCompleted = pieces.every((piece) => piece.isPlaced);

  const canSnap = (piece) => {
    const targetX = boardOffset.x + piece.correctX;
    const targetY = boardOffset.y + piece.correctY;
    const dx = piece.x - targetX;
    const dy = piece.y - targetY;
    return Math.sqrt(dx * dx + dy * dy) < snapDistance;
  };

  const grabPiece = (e, id) => {
    const piece = pieces.find((p) => p.id === id);
    if (!piece || piece.isPlaced || isCompleted) return;

    const pieceRect = e.currentTarget.getBoundingClientRect();
    const parentRect = e.currentTarget.offsetParent.getBoundingClientRect();
    const startX = pieceRect.left - parentRect.left;
    const startY = pieceRect.top - parentRect.top;

    if (boardRef?.current) {
      const boardRect = boardRef.current.getBoundingClientRect();
      setBoardOffset({
        x: boardRect.left - parentRect.left,
        y: boardRect.top - parentRect.top,
      });
    }

    setPieces((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              isDragging: true,
              homeX: startX,
              homeY: startY,
              x: startX,
              y: startY,
            }
          : p
      )
    );

    setActivePieceId(id);
    setPointerOffset({
      x: e.clientX - pieceRect.left,
      y: e.clientY - pieceRect.top,
    });

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const movePiece = (e) => {
    if (activePieceId === null || isCompleted) return;

    const parentRect = e.currentTarget.getBoundingClientRect();

    if (boardRef?.current) {
      const boardRect = boardRef.current.getBoundingClientRect();
      setBoardOffset({
        x: boardRect.left - parentRect.left,
        y: boardRect.top - parentRect.top,
      });
    }

    setPieces((prev) =>
      prev.map((p) =>
        p.id === activePieceId
          ? {
              ...p,
              x: e.clientX - parentRect.left - pointerOffset.x,
              y: e.clientY - parentRect.top - pointerOffset.y,
            }
          : p
      )
    );
  };

  const releasePiece = (e) => {
    if (activePieceId === null || isCompleted) return;

    let localBoardOffset = boardOffset;
    if (e?.currentTarget && boardRef?.current) {
      const parentRect = e.currentTarget.getBoundingClientRect();
      const boardRect = boardRef.current.getBoundingClientRect();
      localBoardOffset = {
        x: boardRect.left - parentRect.left,
        y: boardRect.top - parentRect.top,
      };
      setBoardOffset(localBoardOffset);
    }

    const activePiece = pieces.find((p) => p.id === activePieceId);
    const targetX = localBoardOffset.x + (activePiece?.correctX ?? 0);
    const targetY = localBoardOffset.y + (activePiece?.correctY ?? 0);
    const dx = (activePiece?.x ?? 0) - targetX;
    const dy = (activePiece?.y ?? 0) - targetY;
    const shouldSnap = Math.sqrt(dx * dx + dy * dy) < snapDistance;

    setPieces((prev) =>
      prev.map((p) => {
        if (p.id !== activePieceId) return p;

        if (shouldSnap) {
          setShowHint(false);
          return {
            ...p,
            x: targetX,
            y: targetY,
            isPlaced: true,
            isDragging: false,
          };
        }

        return {
          ...p,
          x: p.homeX,
          y: p.homeY,
          isDragging: false,
        };
      })
    );

    if (!shouldSnap) {
      setMistakes((m) => m + 1);
    }

    setActivePieceId(null);
  };

  return {
    pieces,
    mistakes,
    isCompleted,
    showHint,
    setShowHint,
    grabPiece,
    movePiece,
    releasePiece,
    canSnap,
  };
}

const PuzzleBoard = forwardRef(function PuzzleBoard(
  { cols, rows, pieceSize, pieces, imageUrl, showHint },
  ref
) {
  return (
    <div
      ref={ref}
      className="border-4 border-pink-400 rounded-lg overflow-hidden relative left-5"
      style={{
        width: cols * pieceSize,
        height: rows * pieceSize,
      }}
    >
      {showHint && (
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage: `url(${imageUrl})`,
            backgroundSize: `${cols * pieceSize}px`,
            backgroundPosition: "top left",
          }}
        />
      )}

      {pieces.map((piece) => (
        <div
          key={piece.id}
          className="absolute border border-dashed border-pink-300"
          style={{
            width: pieceSize,
            height: pieceSize,
            left: piece.correctX,
            top: piece.correctY,
          }}
        />
      ))}
    </div>
  );
});

function PuzzlePiece({
  piece,
  pieceSize,
  imageUrl,
  cols,
  canSnap,
  onPointerDown,
}) {
  const isFree = piece.isDragging || piece.isPlaced;

  return (
    <div
      onPointerDown={onPointerDown}
      className={`rounded-md border-2 touch-none ${
        piece.isPlaced ? "cursor-default" : "cursor-grab"
      } ${
        canSnap && piece.isDragging
          ? "border-green-400 shadow-[0_0_12px_rgba(74,222,128,0.7)]"
          : "border-pink-400"
      }`}
      style={{
        width: pieceSize,
        height: pieceSize,
        position: isFree ? "absolute" : "relative",
        left: isFree ? piece.x : undefined,
        top: isFree ? piece.y : undefined,
        zIndex: piece.isDragging ? 50 : 10,
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: `${cols * pieceSize}px`,
        backgroundPosition: `-${piece.correctX}px -${piece.correctY}px`,
        transition: piece.isDragging ? "none" : "transform 0.2s ease",
      }}
    />
  );
}

function PuzzleTray({ children }) {
  return (
    <div className="mt-6 bg-pink-100 rounded-xl p-3">
      <div
        className="grid gap-3 justify-items-center"
        style={{
          gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))",
        }}
      >
        {children}
      </div>
    </div>
  );
}

export default function PuzzleGame({ userId, onComplete }) {
  const navigate = useNavigate();
  const boardRef = useRef(null);
  const [imageUrl, setImageUrl] = useState(PUZZLE_CONFIG.imageUrl);
  const game = usePuzzleGame({ ...PUZZLE_CONFIG, boardRef });

  // Load sender's latest uploaded puzzle photo, falling back to default image.
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;

    const loadPuzzleImage = async () => {
      try {
        const images = await fetchLatestPuzzleImages(userId);
        const latestUrl = images?.[0]?.imageUrl;
        if (!cancelled && latestUrl) {
          setImageUrl(latestUrl);
        }
      } catch {
        // Keep default fallback image if Firestore is unavailable or empty.
      }
    };

    loadPuzzleImage();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const handleContinue = () => {
    if (onComplete) {
      onComplete();
      return;
    }
    navigate("../pictureMessage");
  };

  return (
    <div className="h-screen bg-pink-50 flex justify-center py-16 rounded-2xl">
      <div
        className="relative"
        style={{
          width: PUZZLE_CONFIG.cols * PUZZLE_CONFIG.pieceSize + 40,
          height: PUZZLE_CONFIG.rows * PUZZLE_CONFIG.pieceSize + 220,
        }}
        onPointerMove={game.movePiece}
        onPointerUp={game.releasePiece}
        onPointerCancel={game.releasePiece}
      >
        {!game.isCompleted && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-pink-600 font-semibold">
            Mistakes: {game.mistakes} / {PUZZLE_CONFIG.maxMistakes}
          </div>
        )}

        <PuzzleBoard
          ref={boardRef}
          cols={PUZZLE_CONFIG.cols}
          rows={PUZZLE_CONFIG.rows}
          pieceSize={PUZZLE_CONFIG.pieceSize}
          pieces={game.pieces}
          imageUrl={imageUrl}
          showHint={game.showHint}
        />

        <button
          type="button"
          onClick={() => game.setShowHint((v) => !v)}
          className="mt-4 mx-auto block text-sm text-pink-600 underline"
        >
          {game.showHint ? "Hide hint" : "Show hint"}
        </button>

        <PuzzleTray>
          {game.pieces
            .filter((p) => !p.isPlaced && !p.isDragging)
            .map((piece) => (
              <PuzzlePiece
                key={piece.id}
                piece={piece}
                pieceSize={PUZZLE_CONFIG.pieceSize}
                imageUrl={imageUrl}
                cols={PUZZLE_CONFIG.cols}
                canSnap={game.canSnap(piece)}
                onPointerDown={(e) => game.grabPiece(e, piece.id)}
              />
            ))}
        </PuzzleTray>

        {game.pieces
          .filter((p) => p.isDragging || p.isPlaced)
          .map((piece) => (
            <PuzzlePiece
              key={piece.id}
              piece={piece}
              pieceSize={PUZZLE_CONFIG.pieceSize}
              imageUrl={imageUrl}
              cols={PUZZLE_CONFIG.cols}
              canSnap={game.canSnap(piece)}
              onPointerDown={(e) => game.grabPiece(e, piece.id)}
            />
          ))}

        {game.isCompleted && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-50">
            <div className="bg-white rounded-xl px-8 py-6 text-center shadow-xl">
              <h2 className="text-2xl font-bold text-pink-600 mb-4">
                You completed it ❤️
              </h2>
              <button
                type="button"
                onClick={handleContinue}
                className="bg-pink-500 text-white px-6 py-2 rounded-full"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
