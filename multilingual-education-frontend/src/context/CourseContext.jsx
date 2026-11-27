/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  recommendationsData,
  websiteInfo,
  courseRegistrationGuide,
  currentUser,
  supportedLanguages,
} from "../data/mockData";

const ENROLLED_STORAGE_KEY = "uplift_enrolled_courses";
const COMPLETED_CONCEPTS_KEY = "uplift_completed_concepts";
const ACTIVE_COURSE_KEY = "uplift_active_course_id";
const ACTIVE_CONCEPT_KEY = "uplift_active_concept_id";

const CourseContext = createContext(null);

function loadJsonStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function CourseProvider({ children }) {
  const [enrollments, setEnrollments] = useState(() => {
    const saved = loadJsonStorage(ENROLLED_STORAGE_KEY, null);
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      return saved;
    }
    const defaults = {};
    for (const c of recommendationsData) {
      if (c.defaultEnrolled) {
        defaults[c.id] = {
          enrolledAt: "2026-09-10T10:00:00Z",
          preferredLanguage: "Telugu",
          learningGoal: "Master core concepts and practice quizzes",
        };
      }
    }
    return defaults;
  });

  const [completedConcepts, setCompletedConcepts] = useState(() => {
    const saved = loadJsonStorage(COMPLETED_CONCEPTS_KEY, null);
    if (saved && typeof saved === "object") return saved;
    return {
      1: ["dp-1"],
      3: ["ai-1", "ai-2", "ai-3"],
    };
  });

  const [activeCourseId, setActiveCourseId] = useState(() => {
    try {
      const raw = window.localStorage.getItem(ACTIVE_COURSE_KEY);
      return raw ? Number(raw) : null;
    } catch {
      return null;
    }
  });

  const [activeConceptId, setActiveConceptId] = useState(() => {
    try {
      return window.localStorage.getItem(ACTIVE_CONCEPT_KEY) || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(ENROLLED_STORAGE_KEY, JSON.stringify(enrollments));
    } catch (err) {
      console.warn("Unable to persist enrolled courses:", err);
    }
  }, [enrollments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPLETED_CONCEPTS_KEY, JSON.stringify(completedConcepts));
    } catch (err) {
      console.warn("Unable to persist completed concepts:", err);
    }
  }, [completedConcepts]);

  useEffect(() => {
    try {
      if (activeCourseId !== null) {
        window.localStorage.setItem(ACTIVE_COURSE_KEY, String(activeCourseId));
      } else {
        window.localStorage.removeItem(ACTIVE_COURSE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeCourseId]);

  useEffect(() => {
    try {
      if (activeConceptId) {
        window.localStorage.setItem(ACTIVE_CONCEPT_KEY, activeConceptId);
      } else {
        window.localStorage.removeItem(ACTIVE_CONCEPT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeConceptId]);

  const isEnrolled = useCallback(
    (courseId) => Boolean(enrollments[courseId]),
    [enrollments]
  );

  const getCourseProgress = useCallback(
    (courseId) => {
      const course = recommendationsData.find((c) => c.id === Number(courseId));
      if (!course) return 0;
      const total = course.concepts?.length || 0;
      if (total === 0) return course.progress || 0;
      const done = completedConcepts[course.id] || [];
      if (!enrollments[course.id]) return 0;
      return Math.round((done.length / total) * 100);
    },
    [completedConcepts, enrollments]
  );

  const registerCourse = useCallback((courseId, details = {}) => {
    setEnrollments((prev) => ({
      ...prev,
      [courseId]: {
        enrolledAt: new Date().toISOString(),
        preferredLanguage: details.preferredLanguage || "Telugu",
        learningGoal: details.learningGoal || "Concept mastery",
      },
    }));
  }, []);

  const unregisterCourse = useCallback((courseId) => {
    setEnrollments((prev) => {
      const next = { ...prev };
      delete next[courseId];
      return next;
    });
  }, []);

  const toggleConceptComplete = useCallback((courseId, conceptId) => {
    setCompletedConcepts((prev) => {
      const current = Array.isArray(prev[courseId]) ? prev[courseId] : [];
      const exists = current.includes(conceptId);
      const updated = exists
        ? current.filter((id) => id !== conceptId)
        : [...current, conceptId];
      return { ...prev, [courseId]: updated };
    });
  }, []);

  const courses = recommendationsData.map((course) => {
    const enrolled = Boolean(enrollments[course.id]);
    const doneIds = completedConcepts[course.id] || [];
    const progress = getCourseProgress(course.id);
    return {
      ...course,
      isEnrolled: enrolled,
      enrollmentDetails: enrollments[course.id] || null,
      completedConceptIds: doneIds,
      progress,
      enrolledCount: course.enrolled + (enrolled && !course.defaultEnrolled ? 1 : 0),
    };
  });

  const buildModelCourseContext = useCallback(
    (overrideCourseId = activeCourseId, overrideConceptId = activeConceptId) => {
      const enrichedCourses = recommendationsData.map((c) => {
        const enrolled = Boolean(enrollments[c.id]);
        const doneIds = completedConcepts[c.id] || [];
        const total = c.concepts?.length || 0;
        const progress = enrolled && total > 0 ? Math.round((doneIds.length / total) * 100) : 0;
        return {
          id: c.id,
          code: c.code,
          title: c.title,
          category: c.category,
          difficulty: c.difficulty,
          duration: c.duration,
          instructor: c.instructor,
          prerequisites: c.prerequisites,
          languages: c.languages,
          description: c.description,
          isEnrolled: enrolled,
          progress,
          concepts: (c.concepts || []).map((con) => ({
            id: con.id,
            title: con.title,
            duration: con.duration,
            summary: con.summary,
            keyPoints: con.keyPoints,
            completed: doneIds.includes(con.id),
          })),
        };
      });

      const activeCourse =
        overrideCourseId !== null
          ? enrichedCourses.find((c) => c.id === Number(overrideCourseId)) || null
          : null;

      const activeConcept =
        activeCourse && overrideConceptId
          ? activeCourse.concepts.find((con) => con.id === overrideConceptId) || null
          : null;

      return {
        activeCourse,
        activeConcept,
        enrolledCourses: enrichedCourses
          .filter((c) => c.isEnrolled)
          .map((c) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            progress: c.progress,
          })),
        availableCourses: enrichedCourses.map((c) => ({
          id: c.id,
          code: c.code,
          title: c.title,
          category: c.category,
          difficulty: c.difficulty,
          duration: c.duration,
          languages: c.languages,
          isEnrolled: c.isEnrolled,
          concepts: c.concepts.map((con) => ({ title: con.title })),
        })),
      };
    },
    [activeCourseId, activeConceptId, completedConcepts, enrollments]
  );

  const buildWebsiteContext = useCallback(
    (langId) => {
      const langObj = supportedLanguages.find((l) => l.id === langId) || supportedLanguages[0];
      return {
        ...websiteInfo,
        registrationGuide: courseRegistrationGuide,
        supportedLanguages: supportedLanguages.map((l) => `${l.name} (${l.native})`),
        student: {
          name: currentUser.name,
          institution: currentUser.institution,
          learningTrack: currentUser.learningTrack,
          preferredLanguage: `${langObj.name} (${langObj.native})`,
        },
      };
    },
    []
  );

  return (
    <CourseContext.Provider
      value={{
        courses,
        enrollments,
        completedConcepts,
        activeCourseId,
        setActiveCourseId,
        activeConceptId,
        setActiveConceptId,
        isEnrolled,
        getCourseProgress,
        registerCourse,
        unregisterCourse,
        toggleConceptComplete,
        buildModelCourseContext,
        buildWebsiteContext,
      }}
    >
      {children}
    </CourseContext.Provider>
  );
}

export function useCourses() {
  const ctx = useContext(CourseContext);
  if (!ctx) {
    throw new Error("useCourses must be used within a CourseProvider");
  }
  return ctx;
}
