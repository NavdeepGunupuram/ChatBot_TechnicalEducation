import { useState, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

const SIDEBAR_COLLAPSED_KEY = "edubot_sidebar_collapsed";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [selectedLang, setSelectedLang] = useState("te");
  const location = useLocation();
  const isChatRoute = location.pathname === "/chat";

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(sidebarCollapsed));
    } catch {
      // ignore storage error
    }
  }, [sidebarCollapsed]);

  return (
    <div className="flex h-dvh w-full bg-transparent text-slate-100 overflow-hidden antialiased">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          selectedLang={selectedLang}
          onSelectLang={setSelectedLang}
        />

        {isChatRoute ? (
          <main className="relative flex-1 min-h-0 overflow-hidden">
            <Outlet context={{ selectedLang, setSelectedLang }} />
          </main>
        ) : (
          <main className="app-scroll relative flex-1 overflow-y-auto p-5 sm:p-7 lg:p-8">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-60"
              style={{
                background:
                  "radial-gradient(ellipse at top, var(--theme-bg-glow-1), transparent 72%)",
              }}
            />
            <div className="relative z-10 max-w-7xl mx-auto w-full">
              <Outlet context={{ selectedLang, setSelectedLang }} />
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
