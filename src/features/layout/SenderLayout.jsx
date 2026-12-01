import { lazy, Suspense, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { signOutUser } from "../../lib/firebase";

const LetterEditor = lazy(() => import("../letter/LetterEditor"));
const LetterReader = lazy(() => import("../letter/LetterReader"));
const MemoriesEditor = lazy(() => import("../memories/MemoriesEditor"));
const InvitationEditor = lazy(() => import("../invitation/InvitationEditor"));
const PuzzleUploader = lazy(() => import("../games/PuzzleUploader"));
const ShareLink = lazy(() => import("../share/ShareLink"));

const SENDER_TABS = ["letter", "memories", "invitation", "generateUrl", "puzzle"];

function LogOutButton() {
  const handleLogOut = async () => {
    try {
      await signOutUser();
    } catch (err) {
      console.error("Failed to sign out:", err);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogOut}
      className="bg-white px-4 py-2 rounded-lg shadow text-rose-600 hover:bg-rose-50"
    >
      Log Out
    </button>
  );
}

function SenderHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? "bg-white/70 shadow-sm" : "bg-transparent"
      }`}
    >
      <nav className="flex items-center space-x-5 justify-end-safe px-4 py-3 md:px-8">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open navigation menu"
          className="md:hidden bg-white p-2 rounded-lg shadow"
        >
          ☰
        </button>

        <div className="hidden md:flex items-center gap-6">
          {SENDER_TABS.map((tab) => {
            const isActive = location.pathname === `/${tab}`;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => navigate(`/${tab}`)}
                className={`capitalize font-medium transition ${
                  isActive
                    ? "text-rose-600 border-b-2 border-rose-600"
                    : "text-gray-600 hover:text-rose-500"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <LogOutButton />
      </nav>

      {/* Mobile Drawer Overlay */}
      <div
        onClick={() => setDrawerOpen(false)}
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity ${
          drawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Mobile Drawer */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-white z-50 shadow-xl transform transition-transform duration-300 ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="p-6 space-y-4">
          {SENDER_TABS.map((tab) => {
            const isActive = location.pathname === `/${tab}`;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  navigate(`/${tab}`);
                  setDrawerOpen(false);
                }}
                className={`block w-full text-left capitalize px-3 py-2 rounded-lg ${
                  isActive
                    ? "bg-rose-100 text-rose-600"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

export default function SenderLayout({ user }) {
  return (
    <>
      <SenderHeader />
      <main className="pt-20 px-6 min-h-screen bg-gradient-to-br from-primary-soft to-secondary-soft">
        <Suspense
          fallback={
            <div className="py-12 text-center text-primary-text text-lg">
              Loading...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Navigate to="/letter" replace />} />
            <Route path="letter" element={<LetterEditor />} />
            <Route path="preview" element={<LetterReader userId={user?.uid} />} />
            <Route path="memories" element={<MemoriesEditor />} />
            <Route path="invitation" element={<InvitationEditor />} />
            <Route path="puzzle" element={<PuzzleUploader userId={user?.uid} />} />
            <Route path="generateUrl" element={<ShareLink />} />
          </Routes>
        </Suspense>
      </main>
    </>
  );
}
