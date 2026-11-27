import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  Sparkles,
  Bot,
  ArrowRight,
  Building2,
  BookOpen,
  Calendar,
  Send,
  TrendingUp,
  CheckCircle2,
  Globe,
} from "lucide-react";
import StatCard from "../components/StatCard";
import RecommendationCard from "../components/RecommendationCard";
import CourseModal from "../components/CourseModal";
import {
  statsData,
  recentActivities,
  assessmentsData,
  projectMandate,
  admissionsFaqData,
  admissionTimelineData,
  supportedLanguages,
} from "../data/mockData";
import { useCourses } from "../context/CourseContext";

export default function Dashboard() {
  const navigate = useNavigate();
  const context = useOutletContext();
  const selectedLang = context?.selectedLang || "te";
  const setSelectedLang = context?.setSelectedLang;
  const { courses, setActiveCourseId, setActiveConceptId } = useCourses();

  const [quickPrompt, setQuickPrompt] = useState("");
  const [modalCourseId, setModalCourseId] = useState(null);
  const [modalTab, setModalTab] = useState("concepts");

  const handleQuickAsk = (e) => {
    e.preventDefault();
    const q = quickPrompt.trim();
    navigate("/chat", q ? { state: { starterPrompt: q } } : undefined);
  };

  const handleOpenCourse = (course) => {
    setModalTab(course.isEnrolled ? "concepts" : "register");
    setModalCourseId(course.id);
  };

  const handleAskAi = (course) => {
    setActiveCourseId(course.id);
    setActiveConceptId(null);
    navigate("/chat", {
      state: {
        courseId: course.id,
        starterPrompt: `Explain the key concepts of "${course.title}".`,
      },
    });
  };

  const handleAskAdmission = (promptText) => {
    setActiveCourseId(null);
    setActiveConceptId(null);
    navigate("/chat", { state: { starterPrompt: promptText } });
  };

  const tipByLang = {
    te: "విద్యార్థులు ప్రవేశ నియమాలు మరియు 20 ఇంజనీరింగ్ కోర్సుల కాన్సెప్ట్‌లను తెలుగు, హిందీ, తమిళం లేదా ఏ భాషలోనైనా అడగవచ్చు.",
    hi: "छात्र प्रवेश नियम और सभी 20 तकनीकी पाठ्यक्रमों के विषय हिंदी, तेलुगु, तमिल या किसी भी भाषा में Kaizen AI से पूछ सकते हैं।",
    ta: "மாணவர்கள் சேர்க்கை விதிகள் மற்றும் 20 பொறியியல் பாடங்களின் கருத்துகளை தமிழ், தெலுங்கு, இந்தி அல்லது எந்த மொழியிலும் கேட்கலாம்.",
    bn: "শিক্ষার্থীরা ভর্তি সংক্রান্ত নিয়ম এবং ২০টি ইঞ্জিনিয়ারিং কোর্সের বিষয় বাংলা, হিন্দি, তেলুগু বা যেকোনো ভাষায় জিজ্ঞাসা করতে পারেন।",
    kn: "ವಿದ್ಯಾರ್ಥಿಗಳು ಪ್ರವೇಶ ನಿಯಮಗಳು ಮತ್ತು 20 ಎಂಜಿನಿಯರಿಂಗ್ ಕೋರ್ಸ್‌ಗಳ ಪರಿಕಲ್ಪನೆಗಳನ್ನು ಕನ್ನಡ, ತೆಲುಗು, ಹಿಂದಿ ಅಥವಾ ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಬಹುದು.",
    en: "Ask verified technical-education admission queries or explore any concept across all 20 engineering courses in your preferred language.",
  };

  return (
    <div className="space-y-8">
      {/* Vibrant & Professional Accent Hero Banner */}
      <section
        className="hero-banner relative overflow-hidden rounded-3xl p-6 sm:p-8 shadow-lg text-white"
        style={{ background: "var(--theme-gradient)" }}
      >
        <div className="hero-mesh pointer-events-none absolute inset-0 opacity-35" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 backdrop-blur-xs text-[11px] font-semibold text-white">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {projectMandate.projectName} · {projectMandate.code} · {projectMandate.institution}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
              {projectMandate.title}
            </h1>

            <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-2xl">
              {tipByLang[selectedLang] || tipByLang.en}
            </p>

            {/* Quick Language Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-white/85 mr-1">
                <Globe className="w-3.5 h-3.5" />
                Try in:
              </span>
              {supportedLanguages.slice(0, 6).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setSelectedLang?.(lang.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    selectedLang === lang.id
                      ? "hero-chip-active bg-white text-slate-900 shadow-xs"
                      : "bg-white/15 hover:bg-white/25 text-white border border-white/25"
                  }`}
                >
                  {lang.native}
                </button>
              ))}
            </div>

            {/* Quick Ask Kaizen Input */}
            <form onSubmit={handleQuickAsk} className="flex flex-col sm:flex-row gap-2 pt-1">
              <label htmlFor="overview-quick-ask" className="sr-only">
                Ask Kaizen AI about admissions or any of the 20 courses
              </label>
              <input
                id="overview-quick-ask"
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Ask about B.Tech eligibility, fees, or any subject (OS, DSA, AI, DBMS) in any language…"
                className="flex-1 bg-white text-sm text-slate-900 placeholder-slate-500 rounded-xl px-4 py-2.5 border border-white/60 focus:outline-none shadow-xs"
              />
              <button
                type="submit"
                className="hero-cta-dark inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-slate-950 hover:bg-slate-900 text-white cursor-pointer shrink-0 shadow-sm transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Ask Kaizen AI</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="p-4 rounded-2xl bg-slate-950/30 border border-white/20 backdrop-blur-xs space-y-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                Project Mandate
              </p>
              <p className="text-xs text-white/95 leading-relaxed">
                {projectMandate.mandate}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/courses"
                className="p-3.5 rounded-2xl bg-slate-950/30 hover:bg-slate-950/45 border border-white/20 backdrop-blur-xs transition-colors flex flex-col justify-between gap-2"
              >
                <BookOpen className="w-4 h-4 text-white" />
                <div>
                  <p className="text-xs font-bold text-white">20 Courses</p>
                  <p className="text-[11px] text-white/80">Browse &amp; Register</p>
                </div>
              </Link>
              <Link
                to="/admissions"
                className="p-3.5 rounded-2xl bg-slate-950/30 hover:bg-slate-950/45 border border-white/20 backdrop-blur-xs transition-colors flex flex-col justify-between gap-2"
              >
                <Building2 className="w-4 h-4 text-white" />
                <div>
                  <p className="text-xs font-bold text-white">Admissions Hub</p>
                  <p className="text-[11px] text-white/80">FAQs &amp; Counseling</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsData.map((stat) => (
          <StatCard
            key={stat.id}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            iconName={stat.iconName}
            color={stat.color}
          />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Featured Courses + Admissions Quick Queries */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Featured Technical Courses</h2>
                <p className="text-xs text-slate-400">
                  Showing 4 of {courses.length} structured engineering courses
                </p>
              </div>
              <Link
                to="/courses"
                style={{ color: "var(--theme-primary)" }}
                className="text-xs font-semibold hover:opacity-80 flex items-center gap-1"
              >
                <span>View all {courses.length} courses</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {courses.slice(0, 4).map((course) => (
                <RecommendationCard
                  key={course.id}
                  recommendation={course}
                  onSelect={handleOpenCourse}
                  onAskAi={handleAskAi}
                />
              ))}
            </div>
          </div>

          {/* Admissions Quick Questions */}
          <div className="surface-card p-5 rounded-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Bot className="w-4 h-4" style={{ color: "var(--theme-primary)" }} />
                  <span>Instant Multilingual Admission Queries</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Grounded in official technical-education admission guidelines
                </p>
              </div>
              <Link
                to="/admissions"
                style={{ color: "var(--theme-primary)" }}
                className="text-xs font-semibold hover:opacity-80"
              >
                Full guide →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {admissionsFaqData.map((faq) => (
                <div
                  key={faq.id}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{faq.title}</span>
                    <span className="text-[10px] font-mono text-slate-400">[{faq.faqId}]</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{faq.summary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAskAdmission(faq.prompts.en)}
                      className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      Ask EN
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAskAdmission(faq.prompts.hi)}
                      className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      हिन्दी
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAskAdmission(faq.prompts.te)}
                      className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    >
                      తెలుగు
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Counseling Steps, Active Quiz, Activity */}
        <div className="lg:col-span-4 space-y-6">
          <div className="surface-card p-5 rounded-2xl space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Admission Counseling Steps</span>
            </h3>
            <ol className="space-y-3">
              {admissionTimelineData.map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-blue-600/15 text-blue-400 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{item.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="surface-card p-5 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Active Assessment
              </span>
              <span className="text-[11px] bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded border border-amber-500/25">
                Due in 2 days
              </span>
            </div>

            <div>
              <h4 className="text-sm font-bold text-white">{assessmentsData[1].title}</h4>
              <p className="text-xs text-slate-400 mt-0.5">
                {assessmentsData[1].subject} · {assessmentsData[1].questionsCount} Questions
              </p>
            </div>

            <Link
              to="/assessments"
              className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Start Assessment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="surface-card p-5 rounded-2xl space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <span>Recent Activity</span>
            </h3>
            <div className="space-y-2.5">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80"
                >
                  <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-200 truncate">{act.title}</p>
                    <p className="text-[11px] text-slate-500">{act.timestamp}</p>
                  </div>
                  {act.score && (
                    <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded shrink-0">
                      {act.score}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <CourseModal
        courseId={modalCourseId}
        initialTab={modalTab}
        onClose={() => setModalCourseId(null)}
      />
    </div>
  );
}
