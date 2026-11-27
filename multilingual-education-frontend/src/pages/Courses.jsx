import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import RecommendationCard from "../components/RecommendationCard";
import CourseModal from "../components/CourseModal";
import { useCourses } from "../context/CourseContext";
import { courseRegistrationGuide } from "../data/mockData";

export default function Courses() {
  const navigate = useNavigate();
  const location = useLocation();
  const { courses, setActiveCourseId, setActiveConceptId } = useCourses();

  const [viewFilter, setViewFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState(() => location.state?.searchQuery || "");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [selectedLang, setSelectedLang] = useState("All");
  const [modalCourseId, setModalCourseId] = useState(null);
  const [modalInitialTab, setModalInitialTab] = useState("concepts");

  const categories = [
    "All",
    "Algorithms & Data Structures",
    "Database Systems",
    "AI & Machine Learning",
    "Cloud & DevOps",
    "Core Systems",
    "Security & Web",
    "Electronics & Math",
  ];
  const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];

  const enrolledCoursesCount = courses.filter((c) => c.isEnrolled).length;
  const totalConcepts = courses.reduce((sum, c) => sum + (c.concepts?.length || 0), 0);
  const totalConceptsCompleted = courses.reduce(
    (sum, c) => sum + (c.completedConceptIds?.length || 0),
    0
  );

  const filteredCourses = courses.filter((course) => {
    if (viewFilter === "enrolled" && !course.isEnrolled) return false;
    if (viewFilter === "available" && course.isEnrolled) return false;

    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.description.toLowerCase().includes(q) ||
      course.code.toLowerCase().includes(q) ||
      course.category.toLowerCase().includes(q) ||
      course.tags.some((t) => t.toLowerCase().includes(q)) ||
      course.concepts?.some((con) => con.title.toLowerCase().includes(q));

    const matchesCategory =
      selectedCategory === "All" || course.category === selectedCategory;
    const matchesDifficulty =
      selectedDifficulty === "All" || course.difficulty === selectedDifficulty;
    const matchesLang =
      selectedLang === "All" || course.languages.includes(selectedLang);

    return matchesSearch && matchesCategory && matchesDifficulty && matchesLang;
  });

  const handleOpenCourse = (course) => {
    setModalInitialTab(course.isEnrolled ? "concepts" : "register");
    setModalCourseId(course.id);
  };

  const handleAskAiAboutCourse = (course) => {
    setActiveCourseId(course.id);
    setActiveConceptId(null);
    navigate("/chat", {
      state: {
        courseId: course.id,
        starterPrompt: `Give me an overview of "${course.title}" and explain its core concepts.`,
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold mb-2"
            style={{
              backgroundColor: "var(--theme-primary-light)",
              borderColor: "var(--theme-border)",
              color: "var(--theme-primary)",
            }}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>{courses.length} Technical Education Courses · {totalConcepts} Concepts</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Courses &amp; Concept Catalog
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Explore 20 technical subjects, inspect concept syllabi, register in your language, and ask Kaizen AI anything about these subjects in any language.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl self-start shrink-0">
          {[
            { id: "all", label: `All (${courses.length})` },
            { id: "enrolled", label: `Registered (${enrolledCoursesCount})` },
            { id: "available", label: `Available (${courses.length - enrolledCoursesCount})` },
          ].map((tab) => {
            const active = viewFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewFilter(tab.id)}
                style={active ? { background: "var(--theme-gradient)" } : undefined}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active ? "text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary & Registration Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase">Registered Courses</p>
              <p className="text-2xl font-bold text-white mt-0.5">{enrolledCoursesCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase">Concepts Completed</p>
              <p className="text-2xl font-bold text-white mt-0.5">
                {totalConceptsCompleted} / {totalConcepts}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4" style={{ color: "var(--theme-primary)" }} />
              <span>How to Register for a Course</span>
            </h2>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              Shared with Kaizen AI
            </span>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
            {courseRegistrationGuide.map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800"
              >
                <span className="w-5 h-5 rounded-full bg-blue-600/20 text-blue-400 font-bold text-[11px] flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <span className="leading-snug">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <search>
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="course-search-input" className="sr-only">
                Search 20 courses and concepts
              </label>
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="course-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search across all 20 courses, codes (CS-DP-201), or concepts (Deadlocks, Raft, Attention)…"
                className="w-full bg-slate-950 text-sm text-slate-200 placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 border border-slate-800 focus:outline-none focus:border-[var(--theme-primary)]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by difficulty"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-[var(--theme-primary)] cursor-pointer"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    Difficulty: {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by language"
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2.5 focus:outline-none focus:border-[var(--theme-primary)] cursor-pointer"
              >
                <option value="All">Language: All</option>
                <option value="English">English</option>
                <option value="Telugu">Telugu</option>
                <option value="Hindi">Hindi</option>
                <option value="Tamil">Tamil</option>
                <option value="Kannada">Kannada</option>
                <option value="Malayalam">Malayalam</option>
                <option value="Marathi">Marathi</option>
                <option value="Bengali">Bengali</option>
                <option value="Gujarati">Gujarati</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {categories.map((cat) => {
              const count =
                cat === "All"
                  ? courses.length
                  : courses.filter((c) => c.category === cat).length;
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={active ? { background: "var(--theme-gradient)" } : undefined}
                  className={`text-xs px-3 py-1.5 rounded-xl whitespace-nowrap transition-colors font-semibold cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "text-white"
                      : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  <span>{cat}</span>
                  <span className="text-[11px] opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </search>

      {/* Course Grid */}
      {filteredCourses.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCourses.map((course) => (
            <RecommendationCard
              key={course.id}
              recommendation={course}
              onSelect={handleOpenCourse}
              onAskAi={handleAskAiAboutCourse}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-900/50 rounded-3xl border border-slate-800">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-300">No matching courses found</p>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing your search or selecting another department category.
          </p>
        </div>
      )}

      <CourseModal
        courseId={modalCourseId}
        initialTab={modalInitialTab}
        onClose={() => setModalCourseId(null)}
      />
    </div>
  );
}
