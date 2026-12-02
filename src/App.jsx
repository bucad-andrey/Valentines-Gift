import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { useAuthState } from "./lib/firebase";

const Auth = lazy(() => import("./features/auth/Auth"));
const SenderLayout = lazy(() => import("./features/layout/SenderLayout"));
const ReceiverFlow = lazy(() => import("./features/layout/ReceiverFlow"));

function FullScreenLoading() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-soft to-secondary-soft text-primary-text flex flex-col items-center justify-center gap-3">
      <span className="text-3xl animate-pulse" aria-hidden="true">
        💕
      </span>
      <p className="text-base font-medium text-secondary-text">
        Loading your studio...
      </p>
    </div>
  );
}

export default function App() {
  const { user, loading } = useAuthState();

  if (loading) {
    return <FullScreenLoading />;
  }

  return (
    <BrowserRouter>
      <Suspense fallback={<FullScreenLoading />}>
        <Routes>
          {/* Public receiver gift flow */}
          <Route path="/love/:giftId/*" element={<ReceiverFlow />} />

          {/* Authenticated sender shell or signed-out auth screens */}
          <Route
            path="/*"
            element={user ? <SenderLayout user={user} /> : <Auth />}
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
