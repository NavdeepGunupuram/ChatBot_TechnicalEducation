import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Bot,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import {
  admissionsFaqData,
  admissionTimelineData,
  projectMandate,
} from "../data/mockData";
import { useCourses } from "../context/CourseContext";

export default function Admissions() {
  const navigate = useNavigate();
  const { setActiveCourseId, setActiveConceptId } = useCourses();
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = ["All", "Eligibility", "Documents", "Fees", "Counseling"];

  const filteredFaqs = admissionsFaqData.filter(
    (item) => selectedCategory === "All" || item.category === selectedCategory
  );

  const askInChat = (prompt) => {
    setActiveCourseId(null);
    setActiveConceptId(null);
    navigate("/chat", { state: { starterPrompt: prompt } });
  };

  return (
    <div className="space-y-8">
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
            <Building2 className="w-3.5 h-3.5" />
            <span>{projectMandate.code} · Official Admission Guidance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Multilingual Admissions &amp; Counseling Hub
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            Verified admission policies, eligibility, document checklists, and online seat allotment support powered by Kaizen AI RAG citations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => askInChat("What are the B.Tech admission eligibility rules and required documents?")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer self-start"
          style={{ background: "var(--theme-gradient)" }}
        >
          <Bot className="w-4 h-4" />
          <span>Open Admission Assistant</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={active ? { background: "var(--theme-gradient)" } : undefined}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "text-white"
                  : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Grounded Admission FAQs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredFaqs.map((faq) => (
          <article
            key={faq.id}
            className="surface-card p-6 rounded-2xl flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  {faq.category}
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                  Source [{faq.faqId}]
                </span>
              </div>
              <h2 className="text-base font-bold text-white">{faq.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{faq.summary}</p>
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-400 mr-auto">Ask Kaizen in:</span>
              <button
                type="button"
                onClick={() => askInChat(faq.prompts.en)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                English
              </button>
              <button
                type="button"
                onClick={() => askInChat(faq.prompts.hi)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                हिन्दी
              </button>
              <button
                type="button"
                onClick={() => askInChat(faq.prompts.te)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                తెలుగు
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Counseling Workflow & Grounding Policy */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Centralized Technical Education Counseling Flow</span>
          </h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {admissionTimelineData.map((step) => (
              <li
                key={step.step}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5"
              >
                <span className="text-[11px] font-bold text-blue-400">STEP {step.step}</span>
                <p className="text-xs font-bold text-white">{step.title}</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Trustworthy RAG &amp; Escalation Guard</span>
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every admission policy answer returned by Kaizen AI cites its authoritative source document ID (such as <code className="font-mono text-blue-300">[faq-001]</code>). When exact annual cut-offs, dates, or institute-specific rules are not present in official notices, Kaizen explicitly flags the gap and escalates to the admission helpdesk instead of guessing.
          </p>
          <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Need answers about any of our 20 technical subjects as well? Switch to the Courses catalog or ask Kaizen in any language!
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
