/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from "react";
import { THEMES } from "./themeData";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => {
    try {
      const saved =
        localStorage.getItem("edubot_theme") ||
        localStorage.getItem("uplift_theme");
      if (saved && THEMES.some((t) => t.id === saved)) {
        return saved;
      }
    } catch {
      // fallback
    }
    return "cobalt";
  });

  const [mode, setMode] = useState(() => {
    try {
      const savedMode =
        localStorage.getItem("edubot_color_mode") ||
        localStorage.getItem("uplift_color_mode");
      if (savedMode === "light" || savedMode === "dark") {
        return savedMode;
      }
    } catch {
      // fallback
    }
    return "dark";
  });

  const currentTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeId);
    try {
      localStorage.setItem("edubot_theme", themeId);
    } catch (e) {
      console.warn("Could not save theme preference:", e);
    }
  }, [themeId]);

  useEffect(() => {
    document.documentElement.setAttribute("data-mode", mode);
    try {
      localStorage.setItem("edubot_color_mode", mode);
    } catch (e) {
      console.warn("Could not save mode preference:", e);
    }
  }, [mode]);

  const toggleColorMode = () => {
    setMode((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: currentTheme,
        themeId,
        setTheme: (id) => {
          if (THEMES.some((t) => t.id === id)) {
            setThemeId(id);
          }
        },
        themes: THEMES,
        mode,
        setMode,
        toggleColorMode,
        isDark: mode === "dark",
        isLight: mode === "light",
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
