import {
  Clock,
  CheckCircle2,
  Award,
  Flame,
  BookOpen,
  TrendingUp,
  Sparkles,
} from "lucide-react";

const iconMap = {
  Clock,
  CheckCircle2,
  Award,
  Flame,
  BookOpen,
  TrendingUp,
  Sparkles,
};

const colorStyles = {
  blue: {
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    badge: "bg-blue-500/10 text-blue-300 border-blue-500/20",
  },
  emerald: {
    bg: "bg-emerald-500/10",
    text: "text-emerald-400",
    badge: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  },
  indigo: {
    bg: "bg-indigo-500/10",
    text: "text-indigo-400",
    badge: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
  },
  amber: {
    bg: "bg-amber-500/10",
    text: "text-amber-400",
    badge: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  },
};

export default function StatCard({
  title,
  value,
  change,
  iconName = "Clock",
  color = "blue",
}) {
  const IconComponent = iconMap[iconName] || TrendingUp;
  const currentStyle = colorStyles[color] || colorStyles.blue;

  return (
    <article className="surface-card p-5 rounded-2xl flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition-transform duration-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-white tracking-tight">
            {value}
          </p>
        </div>

        <div className={`p-2.5 rounded-xl ${currentStyle.bg} ${currentStyle.text} shrink-0`}>
          <IconComponent className="w-5 h-5" />
        </div>
      </div>

      <div>
        <span
          className={`inline-flex items-center text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${currentStyle.badge}`}
        >
          {change}
        </span>
      </div>
    </article>
  );
}
