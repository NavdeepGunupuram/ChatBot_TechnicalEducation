import { useState } from "react";
import {
  Clock,
  Award,
  CheckCircle2,
  X,
  ArrowRight,
  HelpCircle,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { assessmentsData } from "../data/mockData";

export default function Assessments() {
  const [filter, setFilter] = useState("All");
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [userAnswers, setUserAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const filteredAssessments = assessmentsData.filter((item) => {
    if (filter === "All") return true;
    return item.status === filter;
  });

  const handleStartQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setUserAnswers({});
    setSubmitted(false);
  };

  const handleSelectOption = (qId, optionIdx) => {
    if (submitted) return;
    setUserAnswers((prev) => ({
      ...prev,
      [qId]: optionIdx,
    }));
  };

  const handleSubmitQuiz = () => {
    setSubmitted(true);
  };

  const calculateScore = () => {
    if (!activeQuiz) return 0;
    let correct = 0;
    activeQuiz.questions.forEach((q) => {
      if (userAnswers[q.id] === q.correctAnswer) correct++;
    });
    return Math.round((correct / activeQuiz.questions.length) * 100);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Assessments & Quizzes
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Evaluate your technical mastery with multilingual explanations and instant performance analytics
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          {["All", "Active", "Completed", "Upcoming"].map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                style={active ? { background: "var(--theme-gradient)" } : undefined}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active ? "text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Assessment Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAssessments.map((assessment) => {
          const isCompleted = assessment.status === "Completed";
          const isActive = assessment.status === "Active";

          return (
            <div
              key={assessment.id}
              className="flex flex-col justify-between p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 backdrop-blur-sm shadow-lg transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">
                    {assessment.subject}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${
                      isCompleted
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : isActive
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    {assessment.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">
                  {assessment.title}
                </h3>

                <div className="space-y-2 text-xs text-slate-400 mt-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Duration: {assessment.duration}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                    <span>{assessment.questionsCount} Multiple Choice Questions</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-slate-500" />
                    <span>Difficulty: {assessment.difficulty}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                <div>
                  {isCompleted ? (
                    <div className="text-xs">
                      <span className="text-slate-400">Score: </span>
                      <span className="text-base font-bold text-emerald-400">
                        {assessment.score}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">{assessment.date}</span>
                  )}
                </div>

                {assessment.questions && assessment.questions.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleStartQuiz(assessment)}
                    style={!isCompleted ? { background: "var(--theme-gradient)" } : undefined}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      isCompleted
                        ? "bg-slate-800 hover:bg-slate-700 text-slate-200"
                        : "text-white hover:opacity-90 shadow-xs"
                    }`}
                  >
                    <span>{isCompleted ? "Review Quiz" : "Start Test"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 italic">Locked</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Quiz Modal */}
      {activeQuiz && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 my-8 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">
                  {activeQuiz.subject}
                </span>
                <h2 className="text-xl font-bold text-white mt-1">
                  {activeQuiz.title}
                </h2>
              </div>
              <button
                onClick={() => setActiveQuiz(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score Banner when submitted */}
            {submitted && (
              <div className="surface-card p-4 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                    style={{ background: "var(--theme-gradient)" }}
                  >
                    {calculateScore()}%
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Quiz Evaluation Completed</h4>
                    <p className="text-xs text-slate-400">
                      Bilingual answer explanations are shown below.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setUserAnswers({});
                    setSubmitted(false);
                  }}
                  className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-medium px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Questions List */}
            <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
              {activeQuiz.questions.map((q, qIndex) => {
                const selectedOption = userAnswers[q.id];

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3"
                  >
                    <p className="text-sm font-semibold text-slate-200">
                      <span className="text-blue-400 mr-2">Q{qIndex + 1}.</span>
                      {q.question}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIndex) => {
                        let btnStyle = "bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-850";

                        if (selectedOption === optIndex) {
                          btnStyle = "bg-blue-600/20 border-blue-500 text-blue-300 font-semibold";
                        }

                        if (submitted) {
                          if (optIndex === q.correctAnswer) {
                            btnStyle = "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-semibold";
                          } else if (selectedOption === optIndex) {
                            btnStyle = "bg-rose-500/20 border-rose-500 text-rose-300";
                          }
                        }

                        return (
                          <button
                            key={optIndex}
                            onClick={() => handleSelectOption(q.id, optIndex)}
                            className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                          >
                            <span>{opt}</span>
                            {submitted && optIndex === q.correctAnswer && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Multilingual Explanation */}
                    {submitted && q.explanation && (
                      <div className="mt-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                        <span className="font-semibold text-amber-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          Explanation:
                        </span>
                        <p className="text-slate-400 leading-relaxed">
                          {q.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setActiveQuiz(null)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
              >
                Close
              </button>

              {!submitted && (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={Object.keys(userAnswers).length === 0}
                  style={{ background: "var(--theme-gradient)" }}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50 text-white shadow-xs transition-opacity cursor-pointer"
                >
                  Submit &amp; Check Answers
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
