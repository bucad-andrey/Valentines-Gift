import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  fetchSenderProfile,
  saveSenderOccasion,
  signOutUser,
} from "../../lib/firebase";
import {
  getOccasionConfig,
  normalizeOccasion,
  resolveDisplayName,
} from "../home/studioUtils";

const OccasionOnboarding = lazy(() => import("../home/OccasionOnboarding"));
const HomeDashboard = lazy(() => import("../home/HomeDashboard"));
const LetterEditor = lazy(() => import("../letter/LetterEditor"));
const LetterReader = lazy(() => import("../letter/LetterReader"));
const MemoriesEditor = lazy(() => import("../memories/MemoriesEditor"));
const InvitationEditor = lazy(() => import("../invitation/InvitationEditor"));
const PuzzleUploader = lazy(() => import("../games/PuzzleUploader"));
const ShareLink = lazy(() => import("../share/ShareLink"));

function occasionCacheKey(uid) {
  return `vg_sender_occasion_${uid}`;
}

function readCachedOccasion(uid) {
  if (!uid) return null;
  try {
    return normalizeOccasion(localStorage.getItem(occasionCacheKey(uid)));
  } catch {
    return null;
  }
}

function writeCachedOccasion(uid, occasion) {
  if (!uid || !occasion) return;
  try {
    localStorage.setItem(occasionCacheKey(uid), occasion);
  } catch {
    // Ignore storage quota / private mode failures.
  }
}

function buildNavItems(occasionConfig) {
  return [
    { path: "/", label: "Home", icon: "🏠" },
    { path: "/letter", label: "Letter", icon: "💌" },
    { path: "/memories", label: "Memories", icon: "📸" },
    {
      path: "/invitation",
      label: occasionConfig.navInviteLabel,
      icon: occasionConfig.id === "birthday" ? "🎂" : "🗓️",
    },
    { path: "/puzzle", label: "Puzzle", icon: "🧩" },
    { path: "/generateUrl", label: "Share", icon: "🔗" },
  ];
}

function SenderHeader({
  displayName,
  occasion,
  onSwitchOccasion,
  onLogout,
  switchingOccasion,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const occasionConfig = getOccasionConfig(occasion);
  const navItems = buildNavItems(occasionConfig);
  const alternateOccasion = occasionConfig.id === "birthday" ? "date" : "birthday";
  const alternateLabel =
    alternateOccasion === "birthday" ? "Birthday Greeting" : "Ask for a Date";
  const avatarInitial = (displayName?.[0] || "R").toUpperCase();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  const handleNavClick = (path) => {
    navigate(path);
    setDrawerOpen(false);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none lg:group-has-[[data-invitation-preview]]/sender:hidden">
        <nav
          aria-label="Primary sender navigation"
          className={`pointer-events-auto max-w-6xl mx-auto rounded-2xl border px-4 sm:px-5 py-2.5 sm:py-3 flex items-center justify-between gap-3 transition-all duration-200 ${
            isScrolled
              ? "bg-white/92 backdrop-blur-lg border-border-soft shadow-[0_10px_28px_rgba(244,63,94,0.12)]"
              : "bg-white/82 backdrop-blur-md border-border-soft/85 shadow-[0_6px_20px_rgba(244,63,94,0.07)]"
          }`}
        >
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => handleNavClick("/")}
            className="flex items-center gap-2 text-left shrink-0 rounded-xl px-1 py-0.5 hover:opacity-85"
          >
            <span className="text-lg sm:text-xl" aria-hidden="true">
              💕
            </span>
            <span className="font-[Patrick_Hand] text-xl sm:text-2xl font-bold text-primary-text leading-none">
              Valentine&apos;s Gift
            </span>
          </button>

          {/* Desktop Ordered Step Tabs */}
          <div className="hidden md:flex items-center gap-1 lg:gap-1.5">
            {navItems.map((item) => {
              const isActive =
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname === item.path;

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNavClick(item.path)}
                  aria-current={isActive ? "page" : undefined}
                  className={`px-3 lg:px-3.5 py-2 rounded-xl text-xs lg:text-sm font-semibold transition ${
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "text-secondary-text hover:bg-primary-soft/60 hover:text-primary-hover"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Right User Chip + Log Out */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <div className="hidden lg:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-blush-surface border border-border-soft">
              <span className="w-6 h-6 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
                {avatarInitial}
              </span>
              <span className="text-xs font-medium text-primary-text max-w-[110px] truncate">
                {displayName}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2 rounded-xl bg-primary-soft text-primary-hover hover:bg-rose-200/70 text-xs lg:text-sm font-semibold transition"
            >
              Log Out
            </button>
          </div>

          {/* Mobile Right Occasion Pill + Menu Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-primary-soft text-primary-hover text-xs font-semibold">
              {occasionConfig.emoji} {occasionConfig.shortLabel}
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="w-9 h-9 rounded-xl bg-blush-surface border border-border-soft text-primary-hover flex items-center justify-center text-lg font-bold"
            >
              ☰
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Slide-Over Glass Drawer Overlay */}
      <div
        onClick={() => setDrawerOpen(false)}
        aria-hidden={!drawerOpen}
        className={`fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 transition-opacity duration-200 md:hidden ${
          drawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Slide-Over Glass Drawer */}
      <aside
        aria-label="Mobile navigation menu"
        aria-hidden={!drawerOpen}
        className={`fixed top-0 right-0 h-full w-76 max-w-[85vw] bg-white/96 backdrop-blur-xl border-l border-border-soft rounded-l-3xl shadow-2xl z-50 p-5 flex flex-col justify-between transform transition-transform duration-300 md:hidden ${
          drawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="space-y-5">
          {/* Drawer Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg" aria-hidden="true">
                💕
              </span>
              <span className="font-[Patrick_Hand] text-2xl font-bold text-primary-text">
                Valentine&apos;s Gift
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="w-8 h-8 rounded-xl bg-blush-surface border border-border-soft text-xs font-bold text-secondary-text flex items-center justify-center"
            >
              ✕
            </button>
          </div>

          {/* User Profile Card */}
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-blush-surface border border-border-soft">
            <span className="w-10 h-10 rounded-full bg-primary text-white font-bold text-sm flex items-center justify-center shrink-0">
              {avatarInitial}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-primary-text truncate">
                {displayName}
              </p>
              <p className="text-xs font-medium text-primary-hover">
                {occasionConfig.emoji} {occasionConfig.label}
              </p>
            </div>
          </div>

          {/* Nav Links */}
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive =
                item.path === "/"
                  ? location.pathname === "/"
                  : location.pathname === item.path;

              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNavClick(item.path)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "text-secondary-text hover:bg-primary-soft/60 hover:text-primary-hover"
                  }`}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="space-y-2.5 pt-4 border-t border-border-soft/70">
          <button
            type="button"
            disabled={switchingOccasion}
            onClick={() => {
              onSwitchOccasion(alternateOccasion);
              setDrawerOpen(false);
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-white border border-border-soft text-xs font-semibold text-secondary-text hover:bg-blush-surface transition disabled:opacity-60"
          >
            Switch to {alternateLabel}
          </button>

          <button
            type="button"
            onClick={() => {
              setDrawerOpen(false);
              onLogout();
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-primary-soft text-xs font-semibold text-primary-hover hover:bg-rose-200/70 transition"
          >
            Log Out
          </button>
        </div>
      </aside>
    </>
  );
}

export default function SenderLayout({ user }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [occasion, setOccasion] = useState(() => readCachedOccasion(user?.uid));
  const [profileLoading, setProfileLoading] = useState(true);
  const [savingOccasion, setSavingOccasion] = useState(false);
  const [occasionError, setOccasionError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      if (!user?.uid) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      const cached = readCachedOccasion(user.uid);
      if (cached) {
        setOccasion(cached);
      }

      try {
        const fetched = await fetchSenderProfile(user.uid);
        if (cancelled) return;

        setProfile(fetched);
        const resolved = normalizeOccasion(fetched?.giftOccasion) || cached;
        setOccasion(resolved);
        if (resolved) {
          writeCachedOccasion(user.uid, resolved);
        }
      } catch (err) {
        console.error("Failed to fetch sender profile:", err);
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const displayName = resolveDisplayName(profile, user);

  const handleLogout = async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error("Failed to sign out:", err);
    }
  };

  const handleSelectOccasion = async (nextOccasion, { redirectHome = false } = {}) => {
    if (!user?.uid || savingOccasion) return;
    setSavingOccasion(true);
    setOccasionError("");

    try {
      await saveSenderOccasion({ userId: user.uid, occasion: nextOccasion });
      writeCachedOccasion(user.uid, nextOccasion);
      setOccasion(nextOccasion);
      setProfile((prev) => ({ ...(prev || {}), giftOccasion: nextOccasion }));
      if (redirectHome) {
        navigate("/", { replace: true });
      }
    } catch (err) {
      console.error("Failed to save gift occasion:", err);
      setOccasionError("Could not save your choice right now. Please try again.");
    } finally {
      setSavingOccasion(false);
    }
  };

  if (profileLoading && !occasion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-soft to-secondary-soft text-primary-text flex flex-col items-center justify-center gap-3">
        <span className="text-3xl animate-pulse" aria-hidden="true">
          💕
        </span>
        <p className="text-base font-medium text-secondary-text">
          Preparing your studio...
        </p>
      </div>
    );
  }

  // First-time onboarding gate when the user has not chosen an occasion yet.
  if (!occasion) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-gradient-to-br from-primary-soft to-secondary-soft flex items-center justify-center text-secondary-text">
            Loading welcome screen...
          </div>
        }
      >
        <OccasionOnboarding
          displayName={displayName}
          onConfirm={(choice) =>
            handleSelectOccasion(choice, { redirectHome: true })
          }
          onLogout={handleLogout}
          saving={savingOccasion}
          error={occasionError}
        />
      </Suspense>
    );
  }

  return (
    <div className="group/sender contents">
      <SenderHeader
        displayName={displayName}
        occasion={occasion}
        onSwitchOccasion={(next) => handleSelectOccasion(next)}
        onLogout={handleLogout}
        switchingOccasion={savingOccasion}
      />

      <main className="pt-22 sm:pt-24 px-4 sm:px-6 min-h-screen bg-gradient-to-br from-primary-soft to-secondary-soft lg:has-[[data-invitation-preview]]:pt-9">
        <Suspense
          fallback={
            <div className="py-12 text-center text-primary-text text-lg">
              Loading...
            </div>
          }
        >
          <Routes>
            <Route
              path="/"
              element={
                <HomeDashboard
                  user={user}
                  displayName={displayName}
                  occasion={occasion}
                  onSwitchOccasion={(next) => handleSelectOccasion(next)}
                  switchingOccasion={savingOccasion}
                />
              }
            />
            <Route path="letter" element={<LetterEditor key={user?.uid} occasion={occasion} />} />
            <Route path="preview" element={<LetterReader key={user?.uid} userId={user?.uid} isPreview />} />
            <Route path="memories" element={<MemoriesEditor key={user?.uid} occasion={occasion} />} />
            <Route
              path="invitation"
              element={<InvitationEditor key={user?.uid} occasion={occasion} />}
            />
            <Route path="puzzle" element={<PuzzleUploader userId={user?.uid} />} />
            <Route path="generateUrl" element={<ShareLink />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
