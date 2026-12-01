import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { auth, ensureSenderProfile, googleProvider } from "../../lib/firebase";

const AUTH_VIEW = {
  LOGIN: "login",
  SIGNUP: "signup",
  FORGOT_PASSWORD: "forgot_password",
  VERIFY_EMAIL: "verify_email",
};

const VIEW_ORDER = [
  AUTH_VIEW.LOGIN,
  AUTH_VIEW.SIGNUP,
  AUTH_VIEW.FORGOT_PASSWORD,
  AUTH_VIEW.VERIFY_EMAIL,
];

const SLIDE_VARIANTS = {
  initial: (direction) => ({
    x: direction === "forward" ? 300 : -300,
    opacity: 0,
  }),
  animate: {
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    x: direction === "forward" ? -300 : 300,
    opacity: 0,
  }),
};

function generateEmojis(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: index,
    top: ((index * 37) % 92) + 4,
    delay: (index * 0.45) % 6,
    duration: 8 + (index % 5),
    size: 18 + ((index * 7) % 16),
    drift: ((index * 19) % 40) - 20,
  }));
}

function useAuthActions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runAction = async (action) => {
    try {
      setLoading(true);
      setError(null);
      return await action();
    } catch (err) {
      setError(err?.message || "Authentication failed.");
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
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    });

  const signup = (email, password) =>
    runAction(async () => {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await ensureSenderProfile(result.user);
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

  const resendVerification = () =>
    runAction(async () => {
      if (!auth.currentUser) {
        throw new Error("Sign in first to resend a verification email.");
      }
      await sendEmailVerification(auth.currentUser);
    });

  return {
    login,
    signup,
    signInWithGoogle,
    resetPassword,
    resendVerification,
    loading,
    error,
  };
}

function FloatingEmojis({ count = 20 }) {
  const [emojis] = useState(() => generateEmojis(count));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {emojis.map((emoji) => (
        <motion.div
          key={emoji.id}
          initial={{ x: "100vw", opacity: 0 }}
          animate={{
            x: "-120vw",
            y: [0, emoji.drift, 0],
            opacity: [0, 0.6, 0.6, 0],
          }}
          transition={{
            duration: emoji.duration,
            delay: emoji.delay,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            position: "absolute",
            top: `${emoji.top}%`,
            fontSize: `${emoji.size}px`,
          }}
        >
          🥰
        </motion.div>
      ))}
    </div>
  );
}

function AuthBranding() {
  return (
    <div className="relative z-10 text-center px-6">
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 0.7, y: 0 }}
        transition={{ delay: 0.2 }}
        className="text-sm tracking-widest uppercase text-gray-700"
      >
        Welcome
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-4xl md:text-5xl font-bold font-[Patrick_Hand] text-gray-900 leading-tight"
      >
        Hello, Romantic One
      </motion.h1>

      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.6 }}
        className="h-1 w-98 mx-auto mt-4 bg-gradient-to-r from-pink-400 to-rose-400 rounded-full origin-left"
      />

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.8 }}
        transition={{ delay: 0.8 }}
        className="mt-6 text-gray-700 text-base max-w-sm mx-auto"
      >
        A little place for your sweetest moments 💕
      </motion.p>
    </div>
  );
}

function LoginForm({ navigate }) {
  const { login, signInWithGoogle, loading, error } = useAuthActions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    try {
      await login(email, password);
    } catch {
      // Error state is rendered inline by the hook.
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch {
      // Error state is rendered inline by the hook.
    }
  };

  return (
    <div className="space-y-4">
      <h2
        className="text-2xl font-bold cursor-default"
        onClick={() => navigate(AUTH_VIEW.LOGIN)}
      >
        Login
      </h2>

      <input
        className="rounded-input"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        className="rounded-input"
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <p
        className="text-blue-500 cursor-pointer text-right w-fit"
        onClick={() => navigate(AUTH_VIEW.FORGOT_PASSWORD)}
      >
        Forgot Password?
      </p>

      {error && <p className="text-red-500">{error}</p>}

      <button
        type="button"
        onClick={handleLogin}
        disabled={loading}
        className="w-full bg-green-500 text-white p-2 rounded"
      >
        {loading ? "Loading..." : "Login"}
      </button>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full bg-[#1a1a1a] text-white p-2 rounded"
      >
        <span className="flex items-center gap-2 justify-center">
          <img src="/google.webp" alt="Google" className="w-5 h-5" />
          <span className="text-white">Login with Google</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => navigate(AUTH_VIEW.SIGNUP)}
        className="w-full bg-[#1a1a1a] text-white p-2 rounded"
      >
        Create new account
      </button>
    </div>
  );
}

function SignupForm({ navigate }) {
  const { signup, loading, error } = useAuthActions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async () => {
    try {
      await signup(email, password);
      navigate(AUTH_VIEW.VERIFY_EMAIL);
    } catch {
      // Error state is rendered inline by the hook.
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Signup</h2>

      <input
        className="rounded-input"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <input
        className="rounded-input"
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && <p className="text-red-500">{error}</p>}

      <button
        type="button"
        onClick={handleSignup}
        disabled={loading}
        className="w-full bg-green-500 text-white p-2 rounded"
      >
        {loading ? "Creating..." : "Signup"}
      </button>

      <button type="button" onClick={() => navigate(AUTH_VIEW.LOGIN)}>
        Back to Login
      </button>
    </div>
  );
}

function ForgotPasswordForm({ navigate }) {
  const { resetPassword, loading, error } = useAuthActions();
  const [email, setEmail] = useState("");
  const [sentMessage, setSentMessage] = useState("");

  const handleReset = async () => {
    setSentMessage("");
    try {
      await resetPassword(email);
      setSentMessage("Reset email sent! Check your inbox.");
    } catch {
      // Error state is rendered inline by the hook.
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Reset Password</h2>

      <input
        className="rounded-input"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      {error && <p className="text-red-500">{error}</p>}
      {sentMessage && <p className="text-green-600">{sentMessage}</p>}

      <button
        type="button"
        onClick={handleReset}
        disabled={loading}
        className="w-full bg-orange-500 text-white p-2 rounded"
      >
        {loading ? "Sending..." : "Send Reset Link"}
      </button>

      <button type="button" onClick={() => navigate(AUTH_VIEW.LOGIN)}>
        Back
      </button>
    </div>
  );
}

function VerifyEmailView({ navigate }) {
  const { resendVerification, loading, error } = useAuthActions();
  const [resentMessage, setResentMessage] = useState("");

  const handleResend = async () => {
    setResentMessage("");
    try {
      await resendVerification();
      setResentMessage("Verification email sent again.");
    } catch {
      // Error state is rendered inline by the hook.
    }
  };

  return (
    <div className="space-y-4 text-center">
      <h2 className="text-2xl font-bold">Verify Email</h2>
      <p>Please check your email and verify your account.</p>

      {error && <p className="text-red-500">{error}</p>}
      {resentMessage && <p className="text-green-600">{resentMessage}</p>}

      <button
        type="button"
        onClick={handleResend}
        disabled={loading}
        className="w-full bg-purple-500 text-white p-2 rounded"
      >
        {loading ? "Sending..." : "Resend Email"}
      </button>

      <button type="button" onClick={() => navigate(AUTH_VIEW.LOGIN)}>
        Back to Login
      </button>
    </div>
  );
}

export default function Auth() {
  const [view, setView] = useState(AUTH_VIEW.LOGIN);
  const [direction, setDirection] = useState("forward");

  const navigate = (nextView) => {
    const currentIndex = VIEW_ORDER.indexOf(view);
    const nextIndex = VIEW_ORDER.indexOf(nextView);

    setDirection(nextIndex > currentIndex ? "forward" : "backward");
    setView(nextView);
  };

  const renderView = () => {
    switch (view) {
      case AUTH_VIEW.LOGIN:
        return <LoginForm navigate={navigate} />;
      case AUTH_VIEW.SIGNUP:
        return <SignupForm navigate={navigate} />;
      case AUTH_VIEW.FORGOT_PASSWORD:
        return <ForgotPasswordForm navigate={navigate} />;
      case AUTH_VIEW.VERIFY_EMAIL:
        return <VerifyEmailView navigate={navigate} />;
      default:
        return null;
    }
  };

  return (
    <div className="h-screen w-full flex">
      <div className="w-1/2 relative overflow-hidden bg-gradient-to-br from-primary-soft to-secondary-soft flex items-center justify-center">
        <FloatingEmojis count={20} />
        <AuthBranding />
      </div>

      <div className="w-1/2 flex items-center justify-center overflow-hidden relative px-6">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={view}
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.4 }}
            className="absolute w-full max-w-md"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
