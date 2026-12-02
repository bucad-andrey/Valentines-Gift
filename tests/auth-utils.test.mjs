import assert from "node:assert/strict";
import test from "node:test";
import {
  createAmbientEmojis,
  formatAuthError,
  validateSignupInput,
} from "../src/features/auth/authUtils.js";

test("createAmbientEmojis creates subtle, bounded ambient emoji descriptors", () => {
  const emojis = createAmbientEmojis(10);
  assert.equal(emojis.length, 10);

  for (const item of emojis) {
    assert.ok(["🥰", "💕", "✨"].includes(item.char));
    assert.ok(item.opacity >= 0.15 && item.opacity <= 0.35);
    assert.ok(item.duration >= 14);
  }
});

test("validateSignupInput requires username, valid email, password, and accepted terms", () => {
  const missingUser = validateSignupInput({
    username: "A",
    email: "user@example.com",
    password: "secret123",
    acceptedTerms: true,
  });
  assert.equal(missingUser.valid, false);
  assert.equal(missingUser.field, "username");

  const invalidEmail = validateSignupInput({
    username: "Andrey",
    email: "not-an-email",
    password: "secret123",
    acceptedTerms: true,
  });
  assert.equal(invalidEmail.valid, false);
  assert.equal(invalidEmail.field, "email");

  const shortPassword = validateSignupInput({
    username: "Andrey",
    email: "user@example.com",
    password: "123",
    acceptedTerms: true,
  });
  assert.equal(shortPassword.valid, false);
  assert.equal(shortPassword.field, "password");

  const uncheckedTerms = validateSignupInput({
    username: "Andrey",
    email: "user@example.com",
    password: "secret123",
    acceptedTerms: false,
  });
  assert.equal(uncheckedTerms.valid, false);
  assert.equal(uncheckedTerms.field, "terms");

  const ok = validateSignupInput({
    username: "  Andrey  ",
    email: "  user@example.com ",
    password: "secret123",
    acceptedTerms: true,
  });
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.normalized, {
    username: "Andrey",
    email: "user@example.com",
    password: "secret123",
  });
});

test("formatAuthError maps known Firebase codes to friendly copy", () => {
  assert.match(
    formatAuthError({ code: "auth/invalid-credential" }),
    /Incorrect email or password/i
  );
  assert.match(
    formatAuthError({ code: "auth/email-already-in-use" }),
    /already exists/i
  );
  assert.equal(formatAuthError({ message: "Custom error" }), "Custom error");
});
