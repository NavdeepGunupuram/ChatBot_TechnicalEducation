import { Link, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  BookOpen,
  Building2,
  FileCheck2,
  Sparkles,
  LineChart,
  User,
  X,
  GraduationCap,
  Flame,
  Zap,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { currentUser, projectMandate } from "../data/mockData";
import { useCourses } from "../context/CourseContext";

export default function Sidebar({ isOpen, onClose, collapsed = false, onToggleCollapse }) {
  const { courses } = useCourses();

  const primaryNav = [
    { name: "Overview", path: "/", icon: LayoutDashboard },
    { name: "Admissions Hub", path: "/admissions", icon: Building2, badge: "FAQ" },
    { name: "Kaizen AI", path: "/chat", icon: Bot, badge: "Live" },
  ];

  const curriculumNav = [
    { name: "Courses", path: "/courses", icon: BookOpen, badge: String(courses.length) },
    { name: "Assessments", path: "/assessments", icon: FileCheck2, badge: "3" },
    { name: "Recommendations", path: "/recommendations", icon: Sparkles },
    { name: "Progress & Stats", path: "/progress", icon: LineChart },
    { name: "My Profile", path: "/profile", icon: User },
  ];

  const renderGroup = (label, items) => (
    <div className="space-y-1">
      {!collapsed && (
        <p className="px-3 pb-1 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          {label}
        </p>
      )}
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === "/"}
            onClick={() => onClose && onClose()}
            title={collapsed ? item.name : undefined}
            aria-label={item.name}
            style={({ isActive }) =>
              isActive
                ? {
                    background: "var(--theme-gradient)",
                    boxShadow: "0 4px 12px var(--theme-primary-glow)",
                  }
                : undefined
            }
            className={({ isActive }) =>
              `group relative flex items-center ${
                collapsed ? "lg:justify-center lg:px-0 px-3" : "justify-between px-3"
              } py-2 rounded-xl text-[13px] font-medium transition-all ${
                isActive
                  ? "active text-white font-semibold"
                  : "text-slate-400 hover:bg-slate-900/70 hover:text-slate-100"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>
                    {item.name}
                  </span>
                </div>

                {item.badge && (
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0 ${
                      collapsed ? "lg:hidden" : ""
                    } ${
                      isActive
                        ? "bg-white/20 text-white"
                        : item.badge === "Live"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-slate-800/90 text-slate-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-dvh w-64 ${
          collapsed ? "lg:w-[68px]" : "lg:w-60"
        } bg-[var(--theme-bg-rail)] border-r border-slate-800/80 flex flex-col justify-between transition-[transform,width] duration-200 ease-out lg:translate-x-0 lg:static shrink-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex-1 overflow-y-auto app-scroll">
          {/* Brand Header + Collapse Toggle (Link instead of NavLink so it never gets .active) */}
          <div
            className={`h-14 flex items-center ${
              collapsed ? "lg:justify-center lg:px-2 justify-between px-4" : "justify-between px-4"
            } border-b border-slate-800/80`}
          >
            <Link
              to="/"
              title={collapsed ? `${projectMandate.projectName} · ${projectMandate.code}` : undefined}
              className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "lg:hidden" : ""}`}
            >
              <div
                className="flex items-center justify-center w-8 h-8 rounded-lg text-white shadow-xs shrink-0"
                style={{ background: "var(--theme-gradient)" }}
              >
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-white text-sm tracking-tight block leading-tight truncate">
                  {projectMandate.projectName}
                </span>
                <span className="text-[10px] font-mono text-slate-400 block leading-none mt-0.5 truncate">
                  {projectMandate.code} · Kaizen AI
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:flex items-center justify-center p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition-colors cursor-pointer shrink-0"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Main navigation" className="p-2.5 space-y-4">
            {renderGroup("Admissions & AI", primaryNav)}
            {renderGroup("Academics (20 Courses)", curriculumNav)}
          </nav>
        </div>

        {/* Footer Learner Summary */}
        <div className="p-2.5 border-t border-slate-800/80">
          {collapsed ? (
            <div
              title={`${currentUser.streakDays}d streak · ${currentUser.xp} XP`}
              className="hidden lg:flex flex-col items-center gap-1 py-2 rounded-xl bg-slate-900/60 border border-slate-800/80"
            >
              <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-[10px] font-bold text-slate-300">{currentUser.streakDays}d</span>
            </div>
          ) : null}

          <div
            className={`p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-amber-400">
                <Flame className="w-3.5 h-3.5 fill-amber-400" />
                {currentUser.streakDays}d streak
              </span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                <Zap className="w-3 h-3" style={{ color: "var(--theme-primary)" }} />
                {currentUser.xp} XP
              </span>
            </div>
            <div className="mt-2 w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  background: "var(--theme-gradient)",
                  width: `${(currentUser.xp / currentUser.nextLevelXp) * 100}%`,
                }}
              />
            </div>
            <p className="mt-2 text-[10px] text-slate-500 truncate">
              KLEF Capstone · {currentUser.level}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
