import {
  Clock,
  Star,
  Users,
  Globe,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Bot,
  Layers,
} from "lucide-react";

const CATEGORY_ACCENTS = {
  "Algorithms & Data Structures": "#3b82f6",
  "Database Systems": "#6366f1",
  "AI & Machine Learning": "#8b5cf6",
  "Cloud & DevOps": "#06b6d4",
  "Core Systems": "#10b981",
  "Security & Web": "#f43f5e",
  "Electronics & Math": "#f59e0b",
};

export default function RecommendationCard({
  recommendation,
  onSelect,
  onAskAi,
}) {
  const {
    code,
    title,
    category,
    difficulty,
    duration,
    rating,
    enrolledCount,
    enrolled,
    languages = [],
    description,
    tags = [],
    progress = 0,
    isEnrolled = false,
    concepts = [],
  } = recommendation;

  const learnerCount = enrolledCount ?? enrolled ?? 0;
  const accentColor = CATEGORY_ACCENTS[category] || "var(--theme-primary)";

  const difficultyColors = {
    Beginner: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    Intermediate: "bg-blue-500/15 text-blue-400 border-blue-500/25",
    Advanced: "bg-indigo-500/15 text-indigo-300 border-indigo-500/25",
  };

  return (
    <article className="surface-card relative overflow-hidden flex flex-col justify-between p-5 rounded-2xl hover:border-slate-500/50 hover:-translate-y-0.5 transition-all duration-200 group">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: accentColor }}
      />

      <header className="space-y-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className="text-[11px] font-mono font-semibold tracking-wide whitespace-nowrap"
            style={{ color: accentColor }}
          >
            {code}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {isEnrolled && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                <CheckCircle2 className="w-3 h-3" />
                Registered
              </span>
            )}
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap ${
                difficultyColors[difficulty] || difficultyColors.Intermediate
              }`}
            >
              {difficulty}
            </span>
          </div>
        </div>

        <p className="text-[11px] font-medium text-slate-400 truncate">{category}</p>

        <h3 className="text-[15px] font-bold text-white group-hover:opacity-90 transition-opacity leading-snug line-clamp-2 min-h-[2.6rem]">
          {title}
        </h3>
      </header>

      <div className="mt-2 space-y-3">
        <p className="text-[13px] text-slate-400 line-clamp-2 leading-relaxed min-h-[2.5rem]">
          {description}
        </p>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          {languages.map((lang) => (
            <span
              key={lang}
              className="text-[11px] font-medium bg-slate-800/80 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700/80"
            >
              {lang}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {tags.map((tag) => (
            <span
              key={tag}
              className="text-[11px] font-mono text-slate-400 bg-slate-950/70 px-2 py-0.5 rounded border border-slate-800"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <footer className="mt-5 pt-4 border-t border-slate-800 space-y-3">
        {isEnrolled && (
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Concept Progress</span>
              <span className="font-semibold text-white">{progress}%</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${progress}%`, background: "var(--theme-gradient)" }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            {duration}
          </span>
          {concepts.length > 0 && (
            <span className="flex items-center gap-1 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-slate-500" />
              {concepts.length} concepts
            </span>
          )}
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            {rating}
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            {learnerCount.toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect && onSelect(recommendation)}
            style={{ background: "var(--theme-gradient)" }}
            className="flex-1 h-9 flex items-center justify-center gap-1.5 px-3 rounded-xl font-semibold text-xs text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shadow-xs"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{isEnrolled ? "Continue" : "View & Register"}</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>

          {onAskAi && (
            <button
              type="button"
              onClick={() => onAskAi(recommendation)}
              title="Ask Kaizen AI about this course"
              aria-label={`Ask Kaizen AI about ${title}`}
              className="h-9 inline-flex items-center gap-1.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Bot className="w-3.5 h-3.5" style={{ color: "var(--theme-primary)" }} />
              <span>Ask AI</span>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}
