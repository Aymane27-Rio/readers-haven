import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import ToastProvider from "./components/ToastProvider.jsx";
import Signup from "./pages/Signup.jsx";
import Login from "./pages/Login.jsx";
import Books from "./pages/Books.jsx";
import Home from "./pages/Home.jsx";
import GenrePage from "./pages/GenrePage.jsx";
import Profile from "./pages/Profile.jsx";
import Community from "./pages/Community.jsx";
import Settings from "./pages/Settings.jsx";
import Buy from "./pages/Buy.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import { API_BASE } from "./services/apiBase.js";
import { fetchJson } from "./services/unwrap.js";

function applySavedPreferences() {
  try {
    const settings = JSON.parse(localStorage.getItem("settings") || "{}");
    const language = localStorage.getItem("lang") || settings.language || "en";

    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";

    if (settings.theme === "dark" || settings.theme === "light") {
      document.documentElement.setAttribute("data-theme", settings.theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  } catch {
    // Settings are optional; keep the document defaults if storage is unavailable.
  }
}

function AnimatedRoutes() {
  const location = useLocation();
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");

  React.useEffect(() => {
    applySavedPreferences();
    window.addEventListener("settings:changed", applySavedPreferences);
    return () => window.removeEventListener("settings:changed", applySavedPreferences);
  }, []);

  React.useEffect(() => {
    const initializeCsrf = async () => {
      try {
        await fetchJson(`${API_BASE}/auth/csrf`);
      } catch {
        // The next protected request will surface network or server errors.
      }
    };

    void initializeCsrf();
  }, []);

  React.useEffect(() => {
    if (localStorage.getItem("token") || sessionStorage.getItem("token")) return;

    const hydrateSession = async () => {
      try {
        const data = await fetchJson(`${API_BASE}/auth/me`);

        if (data?.token) {
          localStorage.setItem("token", data.token);
          window.dispatchEvent(new Event("auth:token"));
        }
        if (data?.name) {
          localStorage.setItem("name", data.name);
          window.dispatchEvent(new Event("auth:name"));
        }
      } catch {
        // A missing cookie session is expected for signed-out visitors.
      }
    };

    void hydrateSession();
  }, []);

  React.useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tokenFromUrl = params.get("token");
    const nameFromUrl = params.get("name");

    if (tokenFromUrl) {
      localStorage.setItem("token", tokenFromUrl);
      window.dispatchEvent(new Event("auth:token"));

      const cleanSearch = Array.from(params.entries())
        .filter(([key]) => key !== "token")
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join("&");
      const cleanUrl = location.pathname + (cleanSearch ? `?${cleanSearch}` : "");
      window.history.replaceState({}, "", cleanUrl);
    }

    if (nameFromUrl) {
      localStorage.setItem("name", nameFromUrl);
      window.dispatchEvent(new Event("auth:name"));
    }
  }, [location]);

  const pageTransition = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -15 },
    transition: { duration: 0.4, ease: "easeInOut" },
  };

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/home" element={<motion.div {...pageTransition}><Home /></motion.div>} />
        <Route path="/books" element={<motion.div {...pageTransition}>{token ? <Books /> : <Navigate to="/login" />}</motion.div>} />
        <Route path="/buy" element={<motion.div {...pageTransition}>{token ? <Buy /> : <Navigate to="/login" />}</motion.div>} />
        <Route path="/genre/:name" element={<motion.div {...pageTransition}><GenrePage /></motion.div>} />
        <Route path="/profile" element={<motion.div {...pageTransition}>{token ? <Profile /> : <Navigate to="/login" />}</motion.div>} />
        <Route path="/community" element={<motion.div {...pageTransition}><Community /></motion.div>} />
        <Route path="/settings" element={<motion.div {...pageTransition}>{token ? <Settings /> : <Navigate to="/login" />}</motion.div>} />
        <Route path="/about" element={<motion.div {...pageTransition}><About /></motion.div>} />
        <Route path="/contact" element={<motion.div {...pageTransition}><Contact /></motion.div>} />
        <Route path="/login" element={<motion.div {...pageTransition}><Login /></motion.div>} />
        <Route path="/signup" element={<motion.div {...pageTransition}><Signup /></motion.div>} />
        <Route path="/forgot" element={<motion.div {...pageTransition}><ForgotPassword /></motion.div>} />
        <Route path="/reset" element={<motion.div {...pageTransition}><ResetPassword /></motion.div>} />
        <Route path="*" element={<Navigate to="/home" />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <Router>
      <ErrorBoundary>
        <ToastProvider>
          <AnimatedRoutes />
        </ToastProvider>
      </ErrorBoundary>
    </Router>
  );
}
