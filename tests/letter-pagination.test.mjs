import assert from "node:assert/strict";
import test from "node:test";
import { splitText } from "../src/features/sender/Letter/letter.utils.js";

test("an empty letter still has an editable page", () => {
  assert.deepEqual(splitText("", 300), [""]);
});

test("sender pagination preserves line breaks and text across page boundaries", () => {
  const firstPage = `${"a".repeat(298)}\n `;
  const secondPage = "The rest of the letter.";

  assert.deepEqual(splitText(firstPage, 300), [firstPage]);
  assert.deepEqual(splitText(firstPage + secondPage, 300), [firstPage, secondPage]);
});
