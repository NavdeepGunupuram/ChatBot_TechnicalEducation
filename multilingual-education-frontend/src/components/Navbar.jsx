import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  Globe,
  ChevronDown,
  LogOut,
  User,
  Bot,
} from "lucide-react";
import { supportedLanguages, currentUser } from "../data/mockData";
import ThemeSelector from "./ThemeSelector";

export default function Navbar({ onToggleSidebar, selectedLang, onSelectLang }) {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const currentLanguageObj =
    supportedLanguages.find((l) => l.id === selectedLang) ||
    supportedLanguages[0];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = globalQuery.trim();
    if (!q) {
      navigate("/courses");
      return;
    }
    navigate("/courses", { state: { searchQuery: q } });
  };

  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b border-slate-800/80 bg-[var(--theme-bg-rail)]/95 backdrop-blur-md px-4 sm:px-6 shrink-0">
      <div className="flex h-full items-center justify-between gap-3">
        {/* Left: Mobile Toggle & Search */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 lg:hidden focus:outline-none"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <search className="hidden sm:block max-w-md w-full">
            <form onSubmit={handleSearchSubmit} className="relative">
              <label htmlFor="navbar-global-search" className="sr-only">
                Search 20 courses, concepts, or admission FAQs
              </label>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                id="navbar-global-search"
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Search 20 courses, concepts, or admission FAQs…"
                className="w-full bg-slate-900/70 text-xs text-slate-200 placeholder-slate-500 rounded-lg pl-9 pr-3 py-1.5 border border-slate-800/80 focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
              />
            </form>
          </search>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {location.pathname !== "/chat" && (
            <Link
              to="/chat"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ background: "var(--theme-gradient)" }}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask Kaizen</span>
            </Link>
          )}

          <ThemeSelector />

          {/* Language Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowLangMenu(!showLangMenu)}
              aria-expanded={showLangMenu}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800/80 bg-slate-900/70 hover:bg-slate-800 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" style={{ color: "var(--theme-primary)" }} />
              <span>{currentLanguageObj.native}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showLangMenu && (
              <div
                className="app-scroll absolute right-0 mt-2 w-56 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-1.5 z-50 max-h-80 overflow-y-auto"
                onMouseLeave={() => setShowLangMenu(false)}
              >
                <div className="px-3 py-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-wider border-b border-slate-800">
                  Preferred Language (12+ &amp; Any)
                </div>
                {supportedLanguages.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      onSelectLang?.(lang.id);
                      setShowLangMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs text-left transition-colors cursor-pointer ${
                      lang.id === currentLanguageObj.id
                        ? "bg-[var(--theme-primary-light)] text-[var(--theme-primary)] font-semibold"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span>{lang.name}</span>
                    <span className="text-[11px] text-slate-400">{lang.native}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-expanded={showUserMenu}
              className="flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-800/80 transition-colors cursor-pointer"
            >
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-700"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-slate-200 leading-none">
                  {currentUser.name.split(" ")[0]}
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">{currentUser.level}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
            </button>

            {showUserMenu && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl py-2 z-50"
                onMouseLeave={() => setShowUserMenu(false)}
              >
                <div className="px-4 py-2 border-b border-slate-800">
                  <p className="text-sm font-semibold text-white">{currentUser.name}</p>
                  <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
                  <p className="text-[11px] text-slate-500 mt-1">{currentUser.institution}</p>
                </div>

                <div className="py-1">
                  <Link
                    to="/profile"
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-2 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    Student Profile
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      navigate("/login");
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-400 hover:bg-slate-800 hover:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
