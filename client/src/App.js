import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import { useEffect, useState } from "react";
import api from "./api/client";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";

function useAuthCheck() {
  const [status, setStatus] = useState("loading"); // "loading" | "authed" | "guest"

  useEffect(() => {
    let active = true;
    api
      .get("/auth/me")
      .then(() => {
        if (active) setStatus("authed");
      })
      .catch(() => {
        if (active) setStatus("guest");
      });
    return () => {
      active = false;
    };
  }, []);

  return status;
}

function ProtectedRoute({ children }) {
  const status = useAuthCheck();
  if (status === "loading") return null;
  return status === "authed" ? children : <Navigate to="/Login" replace />;
}

function PublicRoute({ children }) {
  const status = useAuthCheck();
  if (status === "loading") return null;
  return status === "authed" ? <Navigate to="/Dashboard" replace /> : children;
}

function App() {
  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <PublicRoute>
              <Signup darkMode={darkMode} setDarkMode={setDarkMode} />
            </PublicRoute>
          }
        />
        <Route
          path="/Login"
          element={
            <PublicRoute>
              <Login darkMode={darkMode} setDarkMode={setDarkMode} />
            </PublicRoute>
          }
        />
        <Route
          path="/Signup"
          element={
            <PublicRoute>
              <Signup darkMode={darkMode} setDarkMode={setDarkMode} />
            </PublicRoute>
          }
        />
        <Route
          path="/Dashboard"
          element={
            <ProtectedRoute>
              <Dashboard darkMode={darkMode} setDarkMode={setDarkMode} />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;