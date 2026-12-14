export const SIDE = 3;
export const TOTAL = SIDE * SIDE;

export function shufflePieces(random = Math.random) {
  const order = Array.from({ length: TOTAL }, (_, i) => i);
  for (let i = TOTAL - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.every((id, i) => id === i)) order.push(order.shift());
  return order;
}

// Measure from the dragged tile's center, retaining the original grab offset.
export function dropTarget(rect, x, y) {
  if (!rect.width || !rect.height) return null;
  const col = SIDE * (x - rect.left) / rect.width;
  const row = SIDE * (y - rect.top) / rect.height;
  const cell = value => Math.min(SIDE - 1, Math.max(0, Math.floor(value)));
  const c = cell(col);
  const r = cell(row);
  return Math.hypot(col - c - 0.5, row - r - 0.5) <= 0.62 ? r * SIDE + c : null;
}

export function placement(placed, piece, target) {
  if (piece == null || target == null || placed.has(piece) || placed.has(target)) return "ignore";
  if (piece !== target) return "wrong";
  return placed.size + 1 === TOTAL ? "complete" : "correct";
}

export function photoBounds(width, height, size) {
  const scale = size / Math.max(width, height);
  const w = width * scale;
  const h = height * scale;
  return { left: (size - w) / 2, top: (size - h) / 2, width: w, height: h };
}
