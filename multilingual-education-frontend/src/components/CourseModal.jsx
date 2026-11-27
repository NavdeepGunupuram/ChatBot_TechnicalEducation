import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  X,
  BookOpen,
  CheckCircle2,
  Circle,
  Bot,
  GraduationCap,
  Clock,
  Globe,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useCourses } from "../context/CourseContext";

function CourseModalBody({
  course,
  initialTab,
  titleId,
  onClose,
  registerCourse,
  unregisterCourse,
  toggleConceptComplete,
  setActiveCourseId,
  setActiveConceptId,
}) {
  const langSelectId = useId();
  const goalInputId = useId();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [preferredLanguage, setPreferredLanguage] = useState(
    () =>
      course.enrollmentDetails?.preferredLanguage ||
      course.languages?.[0] ||
      "Telugu"
  );
  const [learningGoal, setLearningGoal] = useState(
    () =>
      course.enrollmentDetails?.learningGoal ||
      "Master concepts and prepare for assessments"
  );
  const [statusNotice, setStatusNotice] = useState("");

  const handleAskKaizenConcept = (concept = null) => {
    setActiveCourseId(course.id);
    setActiveConceptId(concept ? concept.id : null);
    onClose();
    navigate("/chat", {
      state: {
        courseId: course.id,
        conceptId: concept ? concept.id : null,
        starterPrompt:
          concept?.sampleQuestion ||
          `Explain the key concepts of "${course.title}".`,
      },
    });
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    registerCourse(course.id, { preferredLanguage, learningGoal });
    setStatusNotice(
      `Registered in "${course.title}" (${preferredLanguage}). You can now track concepts and ask Kaizen AI.`
    );
    setActiveTab("concepts");
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col max-h-[88vh]">
      {/* Modal Header */}
      <div className="p-6 border-b border-slate-800 bg-slate-950/80 flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
              {course.code}
            </span>
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wide">
              {course.category}
            </span>
            {course.isEnrolled ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                <CheckCircle2 className="w-3 h-3" />
                Registered
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Open for Registration
              </span>
            )}
          </div>

          <h1 id={titleId} className="text-xl font-bold text-white leading-snug">
            {course.title}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
              {course.instructor}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {course.duration}
            </span>
            <span className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              {course.languages.join(", ")}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close course dialog"
          className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tab Switcher */}
      <div className="px-6 pt-4 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("concepts")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors cursor-pointer ${
              activeTab === "concepts"
                ? "border-[var(--theme-primary)] text-white bg-slate-900/70"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            Course Concepts ({course.concepts?.length || 0})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("register")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-xl border-b-2 transition-colors cursor-pointer ${
              activeTab === "register"
                ? "border-[var(--theme-primary)] text-white bg-slate-900/70"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            {course.isEnrolled ? "Registration Details" : "Register / Enroll"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleAskKaizenConcept(null)}
          className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer"
          style={{ background: "var(--theme-gradient)" }}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Ask Kaizen about Course</span>
        </button>
      </div>

      {/* Live Status Banner */}
      <div role="status" aria-live="polite">
        {statusNotice && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="app-scroll p-6 overflow-y-auto space-y-4">
        {activeTab === "concepts" ? (
          <>
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
              <p className="text-sm text-slate-300 leading-relaxed">{course.description}</p>
              <p className="text-xs text-slate-400">
                <span className="font-semibold text-slate-300">Prerequisites:</span>{" "}
                {course.prerequisites}
              </p>
              {course.isEnrolled && (
                <div className="pt-2">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Course Concept Progress</span>
                    <span className="font-semibold text-white">{course.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${course.progress}%`,
                        background: "var(--theme-gradient)",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {(course.concepts || []).map((concept, idx) => {
                const isDone = course.completedConceptIds?.includes(concept.id);
                return (
                  <div
                    key={concept.id}
                    className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition-colors space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        {course.isEnrolled ? (
                          <button
                            type="button"
                            onClick={() => toggleConceptComplete(course.id, concept.id)}
                            aria-label={`Mark ${concept.title} as ${isDone ? "incomplete" : "complete"}`}
                            className="mt-0.5 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>
                        ) : (
                          <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                        )}

                        <div>
                          <h2 className="text-sm font-bold text-white">{concept.title}</h2>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {concept.summary}
                          </p>
                        </div>
                      </div>

                      <span className="text-[11px] text-slate-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-lg shrink-0">
                        {concept.duration}
                      </span>
                    </div>

                    {concept.keyPoints?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-8">
                        {concept.keyPoints.map((kp) => (
                          <span
                            key={kp}
                            className="text-[11px] bg-slate-900 text-slate-300 px-2.5 py-0.5 rounded-full border border-slate-800"
                          >
                            {kp}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pl-8 pt-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => handleAskKaizenConcept(concept)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--theme-primary)" }} />
                        <span>Ask Kaizen about this concept</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-white text-sm">
                <BookOpen className="w-4 h-4 text-blue-400" />
                <span>Course Registration Summary</span>
              </div>
              <p className="text-slate-400">
                Enroll in <strong className="text-white">{course.title}</strong> ({course.code}) to unlock concept completion tracking and personalized Kaizen AI tutoring context.
              </p>
              <p className="text-slate-400">
                Prerequisites: <span className="text-slate-200">{course.prerequisites}</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={langSelectId} className="block text-xs font-semibold text-slate-300">
                Preferred Course Language
              </label>
              <select
                id={langSelectId}
                name="preferredLanguage"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[var(--theme-primary)]"
              >
                {course.languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={goalInputId} className="block text-xs font-semibold text-slate-300">
                Learning Goal
              </label>
              <input
                id={goalInputId}
                name="learningGoal"
                type="text"
                required
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value)}
                placeholder="e.g., Prepare for technical interviews and semester exams"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-[var(--theme-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {course.isEnrolled ? (
                <button
                  type="button"
                  onClick={() => {
                    unregisterCourse(course.id);
                    setStatusNotice(`Unregistered from "${course.title}".`);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 border border-rose-500/30 transition-colors cursor-pointer"
                >
                  Unenroll from Course
                </button>
              ) : (
                <span className="text-xs text-slate-400">Free access for KLU / Uplift students</span>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-lg cursor-pointer"
                style={{ background: "var(--theme-gradient)" }}
              >
                <UserCheck className="w-4 h-4" />
                <span>
                  {course.isEnrolled ? "Update Registration" : "Confirm Course Registration"}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function CourseModal({ courseId, initialTab = "concepts", onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const {
    courses,
    registerCourse,
    unregisterCourse,
    toggleConceptComplete,
    setActiveCourseId,
    setActiveConceptId,
  } = useCourses();

  const course = courses.find((c) => c.id === Number(courseId)) || null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (course) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [course]);

  // Fallback for browsers that do not yet support <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e) => {
      pressedOutside = outside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose?.();
      }}
      className="w-full rounded-3xl text-slate-100 shadow-2xl"
    >
      {course && (
        <CourseModalBody
          key={`${course.id}-${initialTab}`}
          course={course}
          initialTab={initialTab}
          titleId={titleId}
          onClose={handleClose}
          registerCourse={registerCourse}
          unregisterCourse={unregisterCourse}
          toggleConceptComplete={toggleConceptComplete}
          setActiveCourseId={setActiveCourseId}
          setActiveConceptId={setActiveConceptId}
        />
      )}
    </dialog>
  );
}
