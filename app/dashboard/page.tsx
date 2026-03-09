"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import BackButton from "@/components/BackButton";
import { makeId } from "@/lib/id";
import { AppData, Semester, getAppData, setAppData } from "@/lib/appData";
import {
  calcTotals,
  classifyCGPA,
  distanceToNextClass,
  format2,
  hasResitGrades,
} from "@/lib/gpa";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
};

function StatCard({ label, value, hint, icon, trend }: StatCardProps) {
  const getTrendColor = () => {
    if (!trend) return "text-[#00004e]";
    switch (trend) {
      case "up":
        return "text-green-600";
      case "down":
        return "text-red-600";
      default:
        return "text-[#00004e]";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm transition-all hover:shadow-md sm:rounded-3xl sm:p-6"
    >
      {/* Background decoration */}
      <div className="absolute inset-0 bg-linear-to-br from-[#00004e]/0 via-[#00004e]/0 to-[#ffb606]/5 opacity-0 transition-opacity group-hover:opacity-100" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500 sm:text-sm">
            {label}
          </p>
          <p
            className={`mt-1 text-2xl font-bold sm:mt-2 sm:text-3xl ${getTrendColor()}`}
          >
            {value}
          </p>
          {hint && (
            <p className="mt-2 text-xs text-gray-600 sm:text-sm">{hint}</p>
          )}
        </div>
        {icon && (
          <div className="rounded-xl bg-[#00004e]/5 p-2 text-[#00004e]">
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function parseAcademicYearStart(ay: string): number {
  const m = ay.match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

export default function DashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<AppData>(() => getAppData());
  const [isAddFormExpanded, setIsAddFormExpanded] = useState(false);

  // Form state
  const [academicYear, setAcademicYear] = useState("");
  const [level, setLevel] = useState<number | "">("");
  const [semester, setSemester] = useState<1 | 2 | "">("");

  // UI validation state
  const [errors, setErrors] = useState<{
    academicYear?: string;
    level?: string;
    semester?: string;
  }>({});
  const [shake, setShake] = useState(false);

  function triggerShake() {
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  }

  function persist(next: AppData) {
    setData(next);
    setAppData(next);
  }

  // Sorted semesters
  const sortedSemesters = useMemo(() => {
    const list = [...data.semesters];

    list.sort((a, b) => {
      const aY = parseAcademicYearStart(a.academicYear);
      const bY = parseAcademicYearStart(b.academicYear);
      if (aY !== bY) return aY - bY;

      if (a.level !== b.level) return a.level - b.level;

      if (a.semester !== b.semester) return a.semester - b.semester;

      return a.createdAt - b.createdAt;
    });

    return list;
  }, [data.semesters]);

  // Semester stats
  const semesterStats = useMemo(() => {
    const map: Record<
      string,
      { courseCount: number; credits: number; gpa: number }
    > = {};

    for (const s of data.semesters) {
      const courses = data.coursesBySemesterId[s.id] ?? [];
      const { totalCredits, gpa } = calcTotals(courses);
      map[s.id] = {
        courseCount: courses.length,
        credits: totalCredits,
        gpa,
      };
    }

    return map;
  }, [data.semesters, data.coursesBySemesterId]);

  // Overall stats
  const overall = useMemo(() => {
    const allCourses = Object.values(data.coursesBySemesterId).flat();
    const { totalCredits, gpa } = calcTotals(allCourses);
    const cgpa = gpa;
    const standing = totalCredits > 0 ? classifyCGPA(cgpa) : "—";
    const toNext = totalCredits > 0 ? distanceToNextClass(cgpa) : 0;

    return {
      allCoursesCount: allCourses.length,
      totalCredits,
      cgpa,
      standing,
      toNext,
      hasResit: hasResitGrades(allCourses),
    };
  }, [data.coursesBySemesterId]);

  // Actions
  function addSemester() {
    const nextErrors: typeof errors = {};

    const ay = academicYear.trim();
    if (!ay) nextErrors.academicYear = "Enter academic year (e.g. 2025/2026).";

    if (ay && !/^\d{4}\/\d{4}$/.test(ay)) {
      nextErrors.academicYear = "Use format like 2025/2026.";
    }

    if (level === "") nextErrors.level = "Select a level.";
    if (semester === "") nextErrors.semester = "Select a semester.";

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      triggerShake();
      return;
    }

    const newSemester: Semester = {
      id: makeId(),
      academicYear: ay,
      level: Number(level),
      semester: Number(semester) as 1 | 2,
      createdAt: Date.now(),
    };

    const next: AppData = {
      ...data,
      semesters: [...data.semesters, newSemester],
      coursesBySemesterId: {
        ...data.coursesBySemesterId,
        [newSemester.id]: data.coursesBySemesterId[newSemester.id] ?? [],
      },
    };

    persist(next);

    // Reset
    setAcademicYear("");
    setLevel("");
    setSemester("");
    setErrors({});
    setIsAddFormExpanded(false);
  }

  function removeSemester(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this semester and all its courses?",
    );
    if (!confirmed) return;

    const nextSemesters = data.semesters.filter((s) => s.id !== id);

    const nextCourses = { ...data.coursesBySemesterId };
    delete nextCourses[id];

    persist({
      ...data,
      semesters: nextSemesters,
      coursesBySemesterId: nextCourses,
    });
  }

  // Icons
  const Icons = {
    Semesters: () => (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
    Credits: () => (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
        />
      </svg>
    ),
    CGPA: () => (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z"
        />
      </svg>
    ),
    Target: () => (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
        />
      </svg>
    ),
    Planner: () => (
      <svg
        className="h-6 w-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-gray-50 to-white pb-20">
      {/* Decorative header gradient */}
      <div className="absolute inset-x-0 top-0 h-64 bg-linear-to-b from-[#00004e]/5 to-transparent pointer-events-none" />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:py-12">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <BackButton label="Back" />

          <div className="text-left sm:text-right">
            <h1 className="text-2xl font-bold text-[#00004e] sm:text-3xl lg:text-4xl">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-gray-600 sm:text-base">
              Track your academic journey • Add semesters • Calculate GPA
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatCard
            label="Semesters"
            value={sortedSemesters.length}
            icon={<Icons.Semesters />}
          />
          <StatCard
            label="Total Credits"
            value={overall.totalCredits}
            icon={<Icons.Credits />}
          />
          <StatCard
            label="CGPA"
            value={overall.totalCredits > 0 ? format2(overall.cgpa) : "—"}
            hint={`Standing: ${overall.standing}`}
            icon={<Icons.CGPA />}
            trend={
              overall.cgpa > 3.0
                ? "up"
                : overall.cgpa > 2.0
                  ? "neutral"
                  : "down"
            }
          />
          <StatCard
            label="Next Class Gap"
            value={overall.totalCredits > 0 ? format2(overall.toNext) : "—"}
            hint="Distance to next class"
            icon={<Icons.Target />}
          />
        </div>

        {/* GPA Planner Shortcut */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 overflow-hidden rounded-2xl bg-linear-to-br from-[#00004e] to-[#1a1a8d] p-5 text-white shadow-lg sm:rounded-3xl sm:p-6"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="hidden rounded-xl bg-white/10 p-3 sm:block">
                <Icons.Planner />
              </div>
              <div>
                <p className="text-sm font-medium text-white/70">
                  Smart Features
                </p>
                <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                  GPA Planner
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-white/80">
                  Predict your target class, calculate the GPA you need, and
                  plan your academic path before graduation.
                </p>
              </div>
            </div>

            <button
              onClick={() => router.push("/dashboard/gpa-planner")}
              className="w-full rounded-xl bg-[#ffb606] px-6 py-3 font-semibold text-[#00004e] shadow-sm transition-all hover:bg-[#ffb606]/90 active:scale-[0.98] md:w-auto"
            >
              Open GPA Planner
            </button>
          </div>
        </motion.section>

        {/* Resit Warning */}
        <AnimatePresence>
          {overall.hasResit && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/80 backdrop-blur-sm sm:rounded-3xl"
            >
              <div className="flex items-start gap-3 p-4 sm:p-5">
                <div className="shrink-0">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-200 text-amber-700 sm:h-7 sm:w-7">
                    ⚠️
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-amber-800 sm:text-base">
                    Low Grades Detected
                  </p>
                  <p className="mt-1 text-xs text-amber-700 sm:text-sm">
                    You have one or more low grades (D/F/X/Z). These can
                    significantly impact your CGPA and class standing.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Semester Section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`mt-8 overflow-hidden rounded-2xl bg-white shadow-sm transition-all sm:rounded-3xl ${
            shake ? "animate-shake" : ""
          }`}
        >
          <button
            onClick={() => setIsAddFormExpanded(!isAddFormExpanded)}
            className="flex w-full items-center justify-between p-5 text-left sm:p-6"
          >
            <div>
              <h2 className="text-lg font-semibold text-[#00004e] sm:text-xl">
                Add New Semester
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Expand to create a new semester entry
              </p>
            </div>
            <motion.div
              animate={{ rotate: isAddFormExpanded ? 180 : 0 }}
              transition={{ duration: 0.3 }}
              className="rounded-full bg-[#ffb606]/10 p-2 text-[#ffb606]"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </motion.div>
          </button>

          <AnimatePresence>
            {isAddFormExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="border-t border-gray-100 p-5 sm:p-6">
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {/* Academic Year */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Academic Year
                      </label>
                      <input
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        placeholder="2025/2026"
                        className={`w-full rounded-xl border px-4 py-3 text-sm text-[#00004e] outline-none transition-all placeholder:text-gray-400 focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:text-base ${
                          errors.academicYear
                            ? "border-red-400 bg-red-50/50"
                            : "border-gray-200 bg-gray-50"
                        }`}
                      />
                      {errors.academicYear ? (
                        <p className="text-xs text-red-600">
                          {errors.academicYear}
                        </p>
                      ) : (
                        <p className="text-xs text-gray-500">
                          Format: YYYY/YYYY
                        </p>
                      )}
                    </div>

                    {/* Level */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Level
                      </label>
                      <select
                        value={level}
                        onChange={(e) =>
                          setLevel(
                            e.target.value === "" ? "" : Number(e.target.value),
                          )
                        }
                        className={`w-full rounded-xl border px-4 py-3 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:text-base ${
                          errors.level
                            ? "border-red-400 bg-red-50/50"
                            : "border-gray-200 bg-white"
                        }`}
                      >
                        <option value="" disabled>
                          Select level
                        </option>
                        <option value={100}>Level 100</option>
                        <option value={200}>Level 200</option>
                        <option value={300}>Level 300</option>
                        <option value={400}>Level 400</option>
                      </select>
                      {errors.level && (
                        <p className="text-xs text-red-600">{errors.level}</p>
                      )}
                    </div>

                    {/* Semester */}
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">
                        Semester
                      </label>
                      <select
                        value={semester}
                        onChange={(e) =>
                          setSemester(
                            e.target.value === ""
                              ? ""
                              : (Number(e.target.value) as 1 | 2),
                          )
                        }
                        className={`w-full rounded-xl border px-4 py-3 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:text-base ${
                          errors.semester
                            ? "border-red-400 bg-red-50/50"
                            : "border-gray-200 bg-white"
                        }`}
                      >
                        <option value="" disabled>
                          Select semester
                        </option>
                        <option value={1}>Semester 1</option>
                        <option value={2}>Semester 2</option>
                      </select>
                      {errors.semester && (
                        <p className="text-xs text-red-600">
                          {errors.semester}
                        </p>
                      )}
                    </div>

                    {/* Button */}
                    <div className="flex items-end">
                      <button
                        onClick={addSemester}
                        className="w-full rounded-xl bg-linear-to-r from-[#ffb606] to-[#ffb606]/90 px-5 py-3 text-sm font-semibold text-[#00004e] shadow-sm transition-all hover:shadow-md active:scale-[0.98] sm:text-base"
                      >
                        Create Semester
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Semesters List */}
        <section className="mt-10">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-lg font-semibold text-[#00004e] sm:text-xl">
              Your Semesters
            </h2>
            <span className="rounded-full bg-[#00004e]/5 px-3 py-1 text-xs font-medium text-[#00004e] sm:text-sm">
              {sortedSemesters.length}{" "}
              {sortedSemesters.length === 1 ? "semester" : "semesters"}
            </span>
          </div>

          {sortedSemesters.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-2xl border-2 border-dashed border-gray-200 bg-white/50 p-8 text-center sm:mt-6 sm:rounded-3xl sm:p-12"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ffb606]/10">
                <svg
                  className="h-8 w-8 text-[#ffb606]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
              </div>
              <p className="mt-4 text-base font-semibold text-[#00004e] sm:text-lg">
                No semesters yet
              </p>
              <p className="mt-2 text-sm text-gray-600">
                Click &quot;Add New Semester&quot; to start tracking your academic
                progress
              </p>
            </motion.div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
              {sortedSemesters.map((s, index) => {
                const stats = semesterStats[s.id] ?? {
                  courseCount: 0,
                  credits: 0,
                  gpa: 0,
                };

                const gpaText = stats.credits > 0 ? format2(stats.gpa) : "—";
                const progress =
                  stats.courseCount > 0 ? (stats.gpa / 4.0) * 100 : 0;

                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group relative overflow-hidden rounded-2xl bg-white shadow-sm transition-all hover:shadow-md sm:rounded-3xl"
                  >
                    {/* Progress indicator */}
                    <div
                      className="absolute bottom-0 left-0 h-1 bg-linear-to-r from-[#ffb606] to-[#ffb606]/60 transition-all"
                      style={{ width: `${progress}%` }}
                    />

                    <div className="p-5 sm:p-6">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-medium text-[#ffb606]">
                            {s.academicYear}
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-[#00004e] sm:text-xl">
                            Level {s.level} • Sem {s.semester}
                          </h3>
                        </div>

                        <button
                          onClick={() => removeSemester(s.id)}
                          className="rounded-lg border border-gray-200 p-2 text-gray-400 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove semester"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>

                      {/* Stats */}
                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-gray-50 p-3 sm:gap-4 sm:p-4">
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Courses</p>
                          <p className="text-base font-bold text-[#00004e] sm:text-lg">
                            {stats.courseCount}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500">Credits</p>
                          <p className="text-base font-bold text-[#00004e] sm:text-lg">
                            {stats.credits}
                          </p>
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500">GPA</p>
                          <p
                            className={`text-base font-bold sm:text-lg ${
                              stats.gpa >= 3.0
                                ? "text-green-600"
                                : stats.gpa >= 2.0
                                  ? "text-[#00004e]"
                                  : "text-red-600"
                            }`}
                          >
                            {gpaText}
                          </p>
                        </div>
                      </div>

                      {/* Action button */}
                      <button
                        className="mt-4 w-full rounded-xl bg-linear-to-r from-[#00004e] to-[#00004e]/90 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:shadow-md active:scale-[0.98] sm:text-base"
                        onClick={() =>
                          router.push(`/dashboard/semester/${s.id}`)
                        }
                      >
                        View Semester Details
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Shake animation styles */}
      <style jsx>{`
        @keyframes shake {
          0%,
          100% {
            transform: translateX(0);
          }
          10%,
          30%,
          50%,
          70%,
          90% {
            transform: translateX(-2px);
          }
          20%,
          40%,
          60%,
          80% {
            transform: translateX(2px);
          }
        }
        .animate-shake {
          animation: shake 0.45s ease-in-out;
        }
      `}</style>
    </main>
  );
}
