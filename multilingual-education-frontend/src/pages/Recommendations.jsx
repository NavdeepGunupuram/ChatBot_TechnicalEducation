import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Search,
  Layers,
  BookOpen,
  GraduationCap,
} from "lucide-react";
import RecommendationCard from "../components/RecommendationCard";
import CourseModal from "../components/CourseModal";
import { useCourses } from "../context/CourseContext";

export default function Recommendations() {
  const navigate = useNavigate();
  const { courses, setActiveCourseId, setActiveConceptId } = useCourses();

  const [searchQuery, setSearchQuery] = useState("");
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

  const filteredRecommendations = courses.filter((rec) => {
    const matchesSearch =
      rec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rec.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === "All" || rec.category === selectedCategory;

    const matchesDifficulty =
      selectedDifficulty === "All" || rec.difficulty === selectedDifficulty;

    const matchesLang =
      selectedLang === "All" || rec.languages.includes(selectedLang);

    return matchesSearch && matchesCategory && matchesDifficulty && matchesLang;
  });

  const handleStartModule = (rec) => {
    setModalInitialTab(rec.isEnrolled ? "concepts" : "register");
    setModalCourseId(rec.id);
  };

  const handleAskAi = (rec) => {
    setActiveCourseId(rec.id);
    setActiveConceptId(null);
    navigate("/chat", {
      state: {
        courseId: rec.id,
        starterPrompt: `Explain the concepts covered in "${rec.title}".`,
      },
    });
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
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
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Adaptive Curriculum</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Personalized Course Recommendations
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tailored learning modules matched to your assessment scores, weak topics, and native language preference
          </p>
        </div>
      </div>

      {/* Learning Paths Highlight (Clean Surface Cards — no dark muddy gradient) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="surface-card relative overflow-hidden p-6 rounded-2xl flex items-start justify-between gap-4">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1"
            style={{ background: "var(--theme-gradient)" }}
          />
          <div className="space-y-1.5 pl-1">
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--theme-primary)" }}
            >
              Curated Track
            </span>
            <h2 className="text-base font-bold text-white">
              Data Structures &amp; Competitive Algorithms (Bilingual)
            </h2>
            <p className="text-xs text-slate-400">
              4 modules · Telugu &amp; English voice commentary · 12 practice sets
            </p>
          </div>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--theme-primary-light)",
              color: "var(--theme-primary)",
            }}
          >
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="surface-card relative overflow-hidden p-6 rounded-2xl flex items-start justify-between gap-4">
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1"
            style={{ background: "var(--theme-gradient)" }}
          />
          <div className="space-y-1.5 pl-1">
            <span
              className="text-xs font-bold uppercase tracking-wider"
              style={{ color: "var(--theme-primary)" }}
            >
              Specialization
            </span>
            <h2 className="text-base font-bold text-white">
              Applied Deep Learning &amp; NLP Concepts
            </h2>
            <p className="text-xs text-slate-400">
              5 modules · Native analogies for Tensor operations · 8 quizzes
            </p>
          </div>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: "var(--theme-primary-light)",
              color: "var(--theme-primary)",
            }}
          >
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <search>
        <div className="surface-card p-4 rounded-2xl space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="rec-search" className="sr-only">
                Search recommendations
              </label>
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                id="rec-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search topics, keywords (e.g., DP, Trees, SQL)…"
                className="w-full bg-slate-950 text-sm text-slate-200 placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 border border-slate-800 focus:outline-none focus:border-[var(--theme-primary)] transition-colors"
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
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={active ? { background: "var(--theme-gradient)" } : undefined}
                  className={`text-xs px-3.5 py-1.5 rounded-xl whitespace-nowrap transition-all font-semibold cursor-pointer ${
                    active
                      ? "text-white shadow-xs"
                      : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </search>

      {/* Recommendations Grid */}
      {filteredRecommendations.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRecommendations.map((rec) => (
            <RecommendationCard
              key={rec.id}
              recommendation={rec}
              onSelect={handleStartModule}
              onAskAi={handleAskAi}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 surface-card rounded-3xl">
          <BookOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-300">
            No matching learning units found
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search query or filter tags.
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
