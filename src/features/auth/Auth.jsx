import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { auth, ensureSenderProfile, googleProvider } from "../../lib/firebase";
import {
  createAmbientEmojis,
  formatAuthError,
  validateSignupInput,
} from "./authUtils";

const AUTH_VIEW = {
  LOGIN: "login",
  SIGNUP: "signup",
  FORGOT_PASSWORD: "forgot_password",
};

const VIEW_ORDER = [
  AUTH_VIEW.LOGIN,
  AUTH_VIEW.SIGNUP,
  AUTH_VIEW.FORGOT_PASSWORD,
];

const CARD_TRANSITION = {
  initial: (direction) => ({
    x: direction === "forward" ? 28 : -28,
    opacity: 0,
  }),
  animate: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction === "forward" ? -28 : 28,
    opacity: 0,
  }),
};

const AMBIENT_DESKTOP = createAmbientEmojis(10);

function useAuthActions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runAction = async (action) => {
    try {
      setLoading(true);
      setError("");
      return await action();
    } catch (err) {
      setError(formatAuthError(err));
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = () =>
    runAction(async () => {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureSenderProfile(result.user);
      return result.user;
    });

  const login = (email, password) =>
    runAction(async () => {
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        throw new Error("Please enter both your email and password.");
      }
      const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await ensureSenderProfile(result.user).catch(() => {});
      return result.user;
    });

  const signup = ({ username, email, password }) =>
    runAction(async () => {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName: username }).catch(() => {});
      await ensureSenderProfile(result.user, { username });
      await sendEmailVerification(result.user).catch(() => {});
      return result.user;
    });

  const resetPassword = (email) =>
    runAction(async () => {
      const trimmed = email.trim();
      if (!trimmed) {
        throw new Error("Please enter your email address.");
      }
      await sendPasswordResetEmail(auth, trimmed);
    });

  return {
    login,
    signup,
    signInWithGoogle,
    resetPassword,
    loading,
    error,
    setError,
  };
}

function SubtleFloatingEmojis({ count = 10 }) {
  const items = AMBIENT_DESKTOP.slice(0, count);

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none z-0"
      aria-hidden="true"
    >
      {items.map((item) => (
        <span
          key={item.id}
          className="ambient-emoji"
          style={{
            left: `${item.left}%`,
            top: `${item.top}%`,
            fontSize: `${item.size}px`,
            "--emoji-opacity": item.opacity,
            "--emoji-duration": `${item.duration}s`,
            "--emoji-delay": `${item.delay}s`,
            "--emoji-drift": `${item.drift}px`,
          }}
        >
          {item.char}
        </span>
      ))}
    </div>
  );
}

function AuthBranding({ isSignup }) {
  return (
    <div className="relative z-10 text-center max-w-md mx-auto">
      <motion.span
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="inline-block px-3.5 py-1 rounded-full bg-white/70 border border-border-soft text-[11px] font-semibold tracking-widest uppercase text-primary-hover"
      >
        {isSignup ? "Start Your Story" : "Welcome Back"}
      </motion.span>

      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
        className="mt-2.5 lg:mt-4 text-4xl sm:text-5xl lg:text-[56px] font-bold font-[Patrick_Hand] text-primary-text leading-tight"
      >
        Hello, Romantic One
      </motion.h1>

      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.45, delay: 0.16 }}
        className="h-1 w-28 sm:w-44 mx-auto mt-3 lg:mt-4 bg-gradient-to-r from-pink-400 to-rose-500 rounded-full origin-center"
      />

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.9 }}
        transition={{ duration: 0.4, delay: 0.24 }}
        className="mt-3 lg:mt-5 text-secondary-text text-sm sm:text-base max-w-sm mx-auto leading-relaxed"
      >
        A cozy little place for your sweetest letters, cherished memories, and
        playful surprises 💕
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.32 }}
        className="hidden lg:flex flex-wrap items-center justify-center gap-2.5 mt-7"
      >
        {["💌 Love Letters", "📸 Memories", "🎮 Mini-Games"].map((tag) => (
          <span
            key={tag}
            className="px-3.5 py-1.5 rounded-full bg-white/65 border border-border-soft/80 text-xs font-medium text-secondary-text shadow-xs"
          >
            {tag}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function SegmentedAuthTabs({ view, onSwitch }) {
  const isLogin = view === AUTH_VIEW.LOGIN;
  const isSignup = view === AUTH_VIEW.SIGNUP;

  return (
    <div
      className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-primary-soft/80"
      role="tablist"
      aria-label="Authentication mode"
    >
      <button
        type="button"
        role="tab"
        aria-selected={isLogin}
        onClick={() => onSwitch(AUTH_VIEW.LOGIN)}
        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
          isLogin
            ? "bg-white text-primary-hover shadow-sm"
            : "text-muted-text hover:text-primary-hover"
        }`}
      >
        Sign In
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={isSignup}
        onClick={() => onSwitch(AUTH_VIEW.SIGNUP)}
        className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition ${
          isSignup
            ? "bg-white text-primary-hover shadow-sm"
            : "text-muted-text hover:text-primary-hover"
        }`}
      >
        Create Account
      </button>
    </div>
  );
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  autoComplete,
  rightAction = null,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-medium text-secondary-text">
          {label}
        </label>
        {rightAction}
      </div>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          className="rounded-input pr-16 text-sm"
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-1 text-xs font-medium text-primary-hover hover:text-primary rounded-lg"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

function GoogleDividerButton({ label, onClick, disabled }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-border-soft" />
        <span className="text-xs text-muted-text">or continue with</span>
        <div className="h-px flex-1 bg-border-soft" />
      </div>

      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="w-full py-3 px-4 rounded-2xl bg-white border border-border-soft hover:bg-primary-soft/40 text-primary-text text-sm font-medium transition flex items-center justify-center gap-2.5 disabled:opacity-60"
      >
        <img src="/google.webp" alt="" className="w-5 h-5" />
        <span>{label}</span>
      </button>
    </>
  );
}

function LoginForm({ navigate }) {
  const { login, signInWithGoogle, loading, error } = useAuthActions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      await login(email, password);
    } catch {
      // Inline error message is handled by useAuthActions.
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch {
      // Inline error message is handled by useAuthActions.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-[Poppins] text-primary-text">
          Sign in to your studio
        </h2>
        <p className="text-xs sm:text-sm text-muted-text mt-1">
          Pick up right where you left off on your gift.
        </p>
      </div>

      <div className="space-y-3.5">
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs font-medium text-secondary-text"
          >
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            className="rounded-input text-sm"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <PasswordInput
          id="login-password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          rightAction={
            <button
              type="button"
              onClick={() => navigate(AUTH_VIEW.FORGOT_PASSWORD)}
              className="text-xs font-medium text-primary-hover hover:underline"
            >
              Forgot password?
            </button>
          }
        />
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs sm:text-sm text-error bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-2xl text-sm font-semibold text-white vg-btn-primary disabled:opacity-60"
      >
        {loading ? "Signing in..." : "Sign In"}
      </button>

      <GoogleDividerButton
        label="Continue with Google"
        onClick={handleGoogle}
        disabled={loading}
      />

      <p className="text-center text-xs text-muted-text pt-1">
        New to Valentine&apos;s Gift?{" "}
        <button
          type="button"
          onClick={() => navigate(AUTH_VIEW.SIGNUP)}
          className="font-semibold text-primary-hover hover:underline"
        >
          Create an account
        </button>
      </p>
    </form>
  );
}

function SignupForm({ navigate }) {
  const { signup, signInWithGoogle, loading, error, setError } = useAuthActions();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validateSignupInput({
      username,
      email,
      password,
      acceptedTerms,
    });

    if (!validation.valid) {
      setError(validation.message);
      return;
    }

    try {
      await signup(validation.normalized);
    } catch {
      // Inline error message is handled by useAuthActions.
    }
  };

  const handleGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch {
      // Inline error message is handled by useAuthActions.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-[Poppins] text-primary-text">
          Create your account
        </h2>
        <p className="text-xs sm:text-sm text-muted-text mt-1">
          Join to craft heartfelt letters, memories &amp; sweet surprises.
        </p>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor="signup-username"
            className="block text-xs font-medium text-secondary-text"
          >
            Username
          </label>
          <input
            id="signup-username"
            type="text"
            className="rounded-input text-sm"
            placeholder="e.g. Andrey"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError("");
            }}
            autoComplete="nickname"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="signup-email"
            className="block text-xs font-medium text-secondary-text"
          >
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            className="rounded-input text-sm"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            autoComplete="email"
          />
        </div>

        <PasswordInput
          id="signup-password"
          label="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (error) setError("");
          }}
          placeholder="Min. 6 characters"
          autoComplete="new-password"
        />

        {/* Toggleable circular radio-style Terms & Conditions acceptance */}
        <button
          type="button"
          role="checkbox"
          aria-checked={acceptedTerms}
          onClick={() => {
            setAcceptedTerms((prev) => !prev);
            if (error) setError("");
          }}
          className="w-full flex items-center gap-2.5 pt-1 text-left group rounded-xl py-1"
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border-2 transition shrink-0 ${
              acceptedTerms
                ? "border-primary bg-primary-soft"
                : "border-border-soft bg-white group-hover:border-border-focus"
            }`}
          >
            {acceptedTerms && (
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
            )}
          </span>
          <span className="text-xs sm:text-sm text-secondary-text leading-snug">
            I agree to the{" "}
            <span className="font-semibold text-primary-hover underline decoration-rose-300">
              Terms &amp; Conditions
            </span>
          </span>
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs sm:text-sm text-error bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className={`w-full py-3 rounded-2xl text-sm font-semibold text-white transition disabled:opacity-60 ${
          acceptedTerms ? "vg-btn-primary" : "bg-rose-300 hover:bg-rose-400"
        }`}
      >
        {loading ? "Creating account..." : "Create Account"}
      </button>

      <GoogleDividerButton
        label="Sign up with Google"
        onClick={handleGoogle}
        disabled={loading}
      />

      <p className="text-center text-xs text-muted-text pt-1">
        Already have an account?{" "}
        <button
          type="button"
          onClick={() => navigate(AUTH_VIEW.LOGIN)}
          className="font-semibold text-primary-hover hover:underline"
        >
          Sign in
        </button>
      </p>
    </form>
  );
}

function ForgotPasswordForm({ navigate }) {
  const { resetPassword, loading, error } = useAuthActions();
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSentMessage("");
    try {
      await resetPassword(email);
      setSentMessage("Reset email sent! Check your inbox.");
    } catch {
      // Inline error message is handled by useAuthActions.
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-xl sm:text-2xl font-bold font-[Poppins] text-primary-text">
          Reset your password
        </h2>
        <p className="text-xs sm:text-sm text-muted-text mt-1">
          Enter your email and we&apos;ll send you a reset link.
        </p>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reset-email"
          className="block text-xs font-medium text-secondary-text"
        >
          Email address
        </label>
        <input
          id="reset-email"
          type="email"
          className="rounded-input text-sm"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs sm:text-sm text-error bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
        >
          {error}
        </p>
      )}

      {sentMessage && (
        <p
          role="status"
          className="text-xs sm:text-sm text-success bg-green-50 border border-green-200 rounded-xl px-3.5 py-2.5"
        >
          {sentMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-2xl text-sm font-semibold text-white vg-btn-primary disabled:opacity-60"
      >
        {loading ? "Sending..." : "Send Reset Link"}
      </button>

      <button
        type="button"
        onClick={() => navigate(AUTH_VIEW.LOGIN)}
        className="w-full py-2.5 rounded-2xl text-sm font-medium text-primary-hover bg-primary-soft/60 hover:bg-primary-soft transition"
      >
        Back to Sign In
      </button>
    </form>
  );
}

export default function Auth() {
  const [view, setView] = useState(AUTH_VIEW.LOGIN);
  const [direction, setDirection] = useState("forward");

  const navigate = (nextView) => {
    if (nextView === view) return;
    const currentIndex = VIEW_ORDER.indexOf(view);
    const nextIndex = VIEW_ORDER.indexOf(nextView);

    setDirection(nextIndex > currentIndex ? "forward" : "backward");
    setView(nextView);
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-blush-surface text-primary-text">
      {/* Left Desktop Branding Split / Mobile Top Romantic Hero */}
      <section className="relative w-full lg:w-1/2 overflow-hidden bg-gradient-to-br from-primary-soft to-secondary-soft px-6 pt-10 pb-14 sm:pt-12 sm:pb-16 lg:p-12 flex items-center justify-center">
        <div
          className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/40 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -right-16 w-72 h-72 rounded-full bg-rose-400/15 blur-3xl pointer-events-none"
          aria-hidden="true"
        />
        <SubtleFloatingEmojis count={10} />
        <AuthBranding isSignup={view === AUTH_VIEW.SIGNUP} />
      </section>

      {/* Right Desktop Auth Card / Mobile Overlapping Frosted Sheet */}
      <section className="relative z-20 w-full lg:w-1/2 flex-1 flex items-start lg:items-center justify-center px-4 sm:px-8 -mt-7 lg:mt-0 pb-10 lg:py-10">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-xl rounded-[28px] border border-border-soft shadow-[0_16px_40px_rgba(244,63,94,0.10)] p-6 sm:p-8 space-y-5 overflow-hidden">
          {view !== AUTH_VIEW.FORGOT_PASSWORD && (
            <SegmentedAuthTabs view={view} onSwitch={navigate} />
          )}

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={view}
              custom={direction}
              variants={CARD_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ duration: 0.24, ease: "easeOut" }}
            >
              {view === AUTH_VIEW.LOGIN && <LoginForm navigate={navigate} />}
              {view === AUTH_VIEW.SIGNUP && <SignupForm navigate={navigate} />}
              {view === AUTH_VIEW.FORGOT_PASSWORD && (
                <ForgotPasswordForm navigate={navigate} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
