const AMBIENT_POOL = ["🥰", "💕", "✨"];

/**
 * Generates deterministic, low-opacity floating emoji metadata for a smooth,
 * subtle background ambience without harsh motion.
 */
export function createAmbientEmojis(count = 10) {
  const safeCount = Math.max(0, Math.min(24, Number(count) || 0));

  return Array.from({ length: safeCount }, (_, index) => ({
    id: index,
    char: AMBIENT_POOL[index % AMBIENT_POOL.length],
    left: 6 + ((index * 17) % 86),
    top: 24 + ((index * 23) % 66),
    size: 15 + ((index * 5) % 12),
    opacity: Number((0.18 + (index % 4) * 0.04).toFixed(2)),
    duration: 15 + (index % 5) * 2,
    delay: -((index * 2.4) % 14),
    drift: ((index % 2 === 0 ? 1 : -1) * (10 + (index % 4) * 4)),
  }));
}

const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates Create Account form fields including Username and Terms acceptance.
 */
export function validateSignupInput({
  username = "",
  email = "",
  password = "",
  acceptedTerms = false,
}) {
  const cleanUsername = String(username).trim();
  const cleanEmail = String(email).trim();
  const rawPassword = String(password);

  if (cleanUsername.length < 2) {
    return {
      valid: false,
      field: "username",
      message: "Please enter a username (at least 2 characters).",
    };
  }

  if (!BASIC_EMAIL_RE.test(cleanEmail)) {
    return {
      valid: false,
      field: "email",
      message: "Please enter a valid email address.",
    };
  }

  if (rawPassword.length < 6) {
    return {
      valid: false,
      field: "password",
      message: "Password must be at least 6 characters long.",
    };
  }

  if (!acceptedTerms) {
    return {
      valid: false,
      field: "terms",
      message: "Please accept the Terms & Conditions to create your account.",
    };
  }

  return {
    valid: true,
    field: null,
    message: "",
    normalized: {
      username: cleanUsername,
      email: cleanEmail,
      password: rawPassword,
    },
  };
}

const FIREBASE_ERROR_MAP = {
  "auth/invalid-email": "Please enter a valid email address.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "No account was found with that email.",
  "auth/wrong-password": "Incorrect email or password. Please try again.",
  "auth/invalid-credential": "Incorrect email or password. Please try again.",
  "auth/email-already-in-use":
    "An account with this email already exists. Try signing in instead.",
  "auth/weak-password": "Please choose a stronger password (at least 6 characters).",
  "auth/too-many-requests":
    "Too many attempts. Please wait a moment and try again.",
  "auth/popup-closed-by-user": "Google sign-in was closed before finishing.",
  "auth/network-request-failed":
    "Network error. Check your connection and try again.",
};

export function formatAuthError(err) {
  if (!err) return "Authentication failed. Please try again.";
  const code = typeof err.code === "string" ? err.code : "";
  if (code && FIREBASE_ERROR_MAP[code]) {
    return FIREBASE_ERROR_MAP[code];
  }
  return err.message || "Authentication failed. Please try again.";
}
