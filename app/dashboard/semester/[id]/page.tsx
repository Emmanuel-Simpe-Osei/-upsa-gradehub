"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import BackButton from "@/components/BackButton";
import { makeId } from "@/lib/id";
import {
  getAppData,
  setAppData,
  type AppData,
  type Course,
  type GradeLetter,
} from "@/lib/appData";
import {
  calcTotals,
  classifyCGPA,
  distanceToNextClass,
  format2,
  hasResitGrades,
  pointPerCredit,
} from "@/lib/gpa";

type StatCardProps = {
  label: string;
  value: string | number;
  hint?: string;
  trend?: "positive" | "negative" | "neutral";
};

type EditDraft = {
  title: string;
  credits: number;
  grade: GradeLetter;
};

function StatCard({ label, value, hint, trend }: StatCardProps) {
  const getTrendColor = () => {
    if (!trend) return "text-[#00004e]";
    switch (trend) {
      case "positive":
        return "text-green-600";
      case "negative":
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
      {/* Decorative gradient */}
      <div className="absolute inset-0 bg-linear-to-br from-[#00004e]/0 via-[#00004e]/0 to-[#ffb606]/5 opacity-0 transition-opacity group-hover:opacity-100" />

      <p className="text-xs font-medium uppercase tracking-wider text-gray-500 sm:text-sm">
        {label}
      </p>

      <p
        className={`mt-1 text-2xl font-bold sm:mt-2 sm:text-3xl ${getTrendColor()}`}
      >
        {value}
      </p>

      {hint && <p className="mt-2 text-xs text-gray-600 sm:text-sm">{hint}</p>}
    </motion.div>
  );
}

function getGradeBadgeClass(grade: GradeLetter) {
  const baseClasses = "px-2.5 py-1 text-xs font-medium rounded-full border";

  switch (grade) {
    case "A":
      return `${baseClasses} bg-green-50 text-green-700 border-green-200`;
    case "B+":
    case "B":
    case "B-":
      return `${baseClasses} bg-blue-50 text-blue-700 border-blue-200`;
    case "C+":
    case "C":
    case "C-":
      return `${baseClasses} bg-amber-50 text-amber-700 border-amber-200`;
    case "D":
      return `${baseClasses} bg-orange-50 text-orange-700 border-orange-200`;
    case "F":
    case "X":
    case "Z":
      return `${baseClasses} bg-red-50 text-red-700 border-red-200`;
    default:
      return `${baseClasses} bg-gray-50 text-gray-700 border-gray-200`;
  }
}

export default function SemesterDetailsPage() {
  const params = useParams<{ id: string }>();
  const semesterId = params.id;

  const [data, setData] = useState<AppData>(() => getAppData());
  const [isAddFormExpanded, setIsAddFormExpanded] = useState(false);

  const semesterMeta = useMemo(() => {
    return data.semesters.find((s) => s.id === semesterId) ?? null;
  }, [data.semesters, semesterId]);

  const courses = useMemo<Course[]>(() => {
    return data.coursesBySemesterId[semesterId] ?? [];
  }, [data.coursesBySemesterId, semesterId]);

  const [title, setTitle] = useState("");
  const [credits, setCredits] = useState<number>(3);
  const [grade, setGrade] = useState<GradeLetter>("A");

  const [errors, setErrors] = useState<{ title?: string; credits?: string }>(
    {},
  );
  const [shake, setShake] = useState(false);

  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editErrors, setEditErrors] = useState<{
    title?: string;
    credits?: string;
  }>({});

  function triggerShake() {
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  }

  function persist(next: AppData) {
    setData(next);
    setAppData(next);
  }

  const sortedCourses = useMemo(() => {
    return [...courses].sort((a, b) => b.createdAt - a.createdAt);
  }, [courses]);

  function resetAddForm() {
    setTitle("");
    setCredits(3);
    setGrade("A");
    setErrors({});
    setIsAddFormExpanded(false);
  }

  function startInlineEdit(course: Course) {
    setEditingCourseId(course.id);
    setEditDraft({
      title: course.title,
      credits: Number(course.credits) || 3,
      grade: course.grade,
    });
    setEditErrors({});
  }

  function cancelInlineEdit() {
    setEditingCourseId(null);
    setEditDraft(null);
    setEditErrors({});
  }

  function validateAddForm() {
    const nextErrors: typeof errors = {};

    if (!title.trim()) {
      nextErrors.title = "Course title is required.";
    }

    if (!Number.isFinite(credits) || credits <= 0) {
      nextErrors.credits = "Credits must be greater than 0.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      triggerShake();
      return false;
    }

    return true;
  }

  function validateEditForm() {
    const nextErrors: typeof editErrors = {};

    if (!editDraft?.title.trim()) {
      nextErrors.title = "Course title is required.";
    }

    if (
      !Number.isFinite(editDraft?.credits) ||
      (editDraft?.credits ?? 0) <= 0
    ) {
      nextErrors.credits = "Credits must be greater than 0.";
    }

    setEditErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function addCourse() {
    if (!validateAddForm()) return;

    const newCourse: Course = {
      id: makeId(),
      title: title.trim(),
      credits,
      grade,
      createdAt: Date.now(),
    };

    persist({
      ...data,
      coursesBySemesterId: {
        ...data.coursesBySemesterId,
        [semesterId]: [
          newCourse,
          ...(data.coursesBySemesterId[semesterId] ?? []),
        ],
      },
    });

    resetAddForm();
  }

  function saveInlineEdit(courseId: string) {
    if (!editDraft) return;
    if (!validateEditForm()) return;

    const nextList = (data.coursesBySemesterId[semesterId] ?? []).map((c) =>
      c.id === courseId
        ? {
            ...c,
            title: editDraft.title.trim(),
            credits: editDraft.credits,
            grade: editDraft.grade,
          }
        : c,
    );

    persist({
      ...data,
      coursesBySemesterId: {
        ...data.coursesBySemesterId,
        [semesterId]: nextList,
      },
    });

    cancelInlineEdit();
  }

  function removeCourse(courseId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this course?",
    );
    if (!confirmed) return;

    const nextList = (data.coursesBySemesterId[semesterId] ?? []).filter(
      (c) => c.id !== courseId,
    );

    persist({
      ...data,
      coursesBySemesterId: {
        ...data.coursesBySemesterId,
        [semesterId]: nextList,
      },
    });

    if (editingCourseId === courseId) {
      cancelInlineEdit();
    }
  }

  const semTotals = useMemo(() => {
    return calcTotals(
      courses.map((c) => ({
        credits: Number(c.credits) || 0,
        grade: c.grade,
      })),
    );
  }, [courses]);

  const semesterGPA = semTotals.totalCredits > 0 ? format2(semTotals.gpa) : "—";
  const semesterQP =
    semTotals.totalCredits > 0 ? format2(semTotals.totalQP) : "—";

  const impact = useMemo(() => {
    const allCourses = Object.values(data.coursesBySemesterId).flat();

    const withoutThis = allCourses.filter(
      (c) => !courses.some((x) => x.id === c.id),
    );

    const before = calcTotals(withoutThis);
    const after = calcTotals(allCourses);

    const beforeCGPA = before.totalCredits > 0 ? before.gpa : 0;
    const afterCGPA = after.totalCredits > 0 ? after.gpa : 0;
    const delta = after.totalCredits > 0 ? afterCGPA - beforeCGPA : 0;

    return {
      beforeCredits: before.totalCredits,
      afterCredits: after.totalCredits,
      beforeCGPA,
      afterCGPA,
      delta,
      afterStanding: after.totalCredits > 0 ? classifyCGPA(afterCGPA) : "—",
      gapToNext: after.totalCredits > 0 ? distanceToNextClass(afterCGPA) : 0,
      hasResit: hasResitGrades(allCourses),
    };
  }, [data.coursesBySemesterId, courses]);

  return (
    <main className="min-h-screen bg-linear-to-b from-gray-50 to-white pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-8 lg:py-10">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <BackButton label="Back" />

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-left sm:text-right"
          >
            <h1 className="text-xl font-bold text-[#00004e] sm:text-2xl lg:text-3xl">
              Semester Details
            </h1>

            {semesterMeta ? (
              <p className="mt-1 text-sm text-gray-600 sm:text-base">
                <span className="font-medium">{semesterMeta.academicYear}</span>{" "}
                • Level {semesterMeta.level} • Sem {semesterMeta.semester}
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                Semester ID:{" "}
                <span className="font-mono text-[#00004e]">{semesterId}</span>
              </p>
            )}
          </motion.div>
        </div>

        {/* Quick Stats */}
        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <StatCard label="Courses" value={courses.length} />
          <StatCard label="Credits" value={semTotals.totalCredits} />
          <StatCard label="Q.P" value={semesterQP} />
          <StatCard label="GPA" value={semesterGPA} />
        </section>

        {/* CGPA Impact Card */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm sm:mt-6 sm:rounded-3xl"
        >
          <div className="border-b border-gray-100 bg-linear-to-r from-[#00004e]/5 to-transparent p-4 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-semibold text-[#00004e] sm:text-lg">
                CGPA Impact
              </h2>
              <p className="text-xs text-gray-600 sm:text-sm">
                Updates automatically
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-gray-100 sm:grid-cols-4">
            <div className="p-4 sm:p-6">
              <p className="text-xs text-gray-500">Before</p>
              <p className="mt-1 text-lg font-bold text-[#00004e] sm:text-xl">
                {impact.beforeCredits > 0 ? format2(impact.beforeCGPA) : "—"}
              </p>
            </div>
            <div className="p-4 sm:p-6">
              <p className="text-xs text-gray-500">After</p>
              <p className="mt-1 text-lg font-bold text-[#00004e] sm:text-xl">
                {impact.afterCredits > 0 ? format2(impact.afterCGPA) : "—"}
              </p>
            </div>
            <div className="p-4 sm:p-6">
              <p className="text-xs text-gray-500">Change</p>
              <p
                className={`mt-1 text-lg font-bold sm:text-xl ${
                  impact.delta > 0
                    ? "text-green-600"
                    : impact.delta < 0
                      ? "text-red-600"
                      : "text-[#00004e]"
                }`}
              >
                {impact.afterCredits > 0
                  ? (impact.delta > 0 ? "+" : "") + format2(impact.delta)
                  : "—"}
              </p>
            </div>
            <div className="p-4 sm:p-6">
              <p className="text-xs text-gray-500">Standing</p>
              <p className="mt-1 text-lg font-bold text-[#00004e] sm:text-xl">
                {impact.afterStanding}
              </p>
            </div>
          </div>

          {impact.hasResit && (
            <div className="border-t border-amber-200 bg-amber-50/50 px-4 py-3 text-xs text-amber-800 sm:px-6 sm:py-4 sm:text-sm">
              ⚠️ Low grades detected (D/F/X/Z) - these affect your CGPA
            </div>
          )}
        </motion.section>

        {/* Add Course Section */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`mt-4 overflow-hidden rounded-2xl bg-white shadow-sm transition-all sm:mt-6 sm:rounded-3xl ${
            shake ? "animate-shake" : ""
          }`}
        >
          <button
            onClick={() => setIsAddFormExpanded(!isAddFormExpanded)}
            className="flex w-full items-center justify-between p-4 text-left sm:p-6"
          >
            <div>
              <h2 className="text-base font-semibold text-[#00004e] sm:text-lg">
                Add New Course
              </h2>
              <p className="mt-1 text-xs text-gray-600 sm:text-sm">
                Expand to add a course to this semester
              </p>
            </div>
            <div
              className={`transform transition-transform duration-300 ${
                isAddFormExpanded ? "rotate-180" : ""
              }`}
            >
              <svg
                className="h-5 w-5 text-[#00004e]"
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
            </div>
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
                <div className="border-t border-gray-100 p-4 sm:p-6">
                  <div className="space-y-4">
                    {/* Course title */}
                    <div>
                      <label className="text-sm font-medium text-gray-700">
                        Course Title
                      </label>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Database Management Systems II"
                        className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm text-[#00004e] outline-none transition-all placeholder:text-gray-400 focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:text-base ${
                          errors.title
                            ? "border-red-400 bg-red-50/50"
                            : "border-gray-200 bg-white"
                        }`}
                      />
                      {errors.title && (
                        <p className="mt-1.5 text-xs text-red-600">
                          {errors.title}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {/* Credits */}
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Credits
                        </label>
                        <select
                          value={credits}
                          onChange={(e) => setCredits(Number(e.target.value))}
                          className={`mt-1.5 w-full rounded-xl border px-4 py-3 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:text-base ${
                            errors.credits
                              ? "border-red-400 bg-red-50/50"
                              : "border-gray-200 bg-white"
                          }`}
                        >
                          <option value={1}>1 Credit</option>
                          <option value={2}>2 Credits</option>
                          <option value={3}>3 Credits</option>
                          <option value={6}>6 Credits</option>
                        </select>
                        {errors.credits && (
                          <p className="mt-1.5 text-xs text-red-600">
                            {errors.credits}
                          </p>
                        )}
                      </div>

                      {/* Grade */}
                      <div>
                        <label className="text-sm font-medium text-gray-700">
                          Grade
                        </label>
                        <select
                          value={grade}
                          onChange={(e) =>
                            setGrade(e.target.value as GradeLetter)
                          }
                          className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:text-base"
                        >
                          {(Object.keys(pointPerCredit) as GradeLetter[]).map(
                            (g) => (
                              <option key={g} value={g}>
                                {g} ({pointPerCredit[g]} points)
                              </option>
                            ),
                          )}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={addCourse}
                      className="mt-2 w-full rounded-xl bg-[#ffb606] px-6 py-3.5 text-sm font-semibold text-[#00004e] transition-all hover:bg-[#ffb606]/90 active:scale-[0.98] sm:rounded-2xl sm:text-base"
                    >
                      Add Course
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* Courses List */}
        <section className="mt-6 sm:mt-8">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-semibold text-[#00004e] sm:text-lg">
              Courses
            </h2>
            <span className="rounded-full bg-[#00004e]/5 px-2.5 py-1 text-xs font-medium text-[#00004e] sm:text-sm">
              {sortedCourses.length}{" "}
              {sortedCourses.length === 1 ? "course" : "courses"}
            </span>
          </div>

          {sortedCourses.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 rounded-2xl border-2 border-dashed border-gray-200 bg-white/50 p-8 text-center sm:mt-6 sm:rounded-3xl sm:p-12"
            >
              <div className="mx-auto w-16 h-16 rounded-full bg-[#ffb606]/10 flex items-center justify-center mb-4">
                <svg
                  className="w-8 h-8 text-[#ffb606]"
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
              <p className="text-base font-semibold text-[#00004e] sm:text-lg">
                No courses yet
              </p>
              <p className="mt-2 text-sm text-gray-600">
                Add your first course using the form above
              </p>
            </motion.div>
          ) : (
            <div className="mt-4 space-y-3 sm:mt-6 sm:space-y-4">
              <AnimatePresence initial={false}>
                {sortedCourses.map((c, index) => {
                  const qp =
                    (Number(c.credits) || 0) * (pointPerCredit[c.grade] ?? 0);
                  const isEditing = editingCourseId === c.id;

                  return (
                    <motion.div
                      key={c.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2, delay: index * 0.03 }}
                      className="overflow-hidden rounded-2xl bg-white shadow-sm transition-all hover:shadow-md sm:rounded-3xl"
                    >
                      {/* Course Card */}
                      <div className="p-4 sm:p-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-bold text-[#00004e] wrap-break-word sm:text-lg">
                              {c.title}
                            </h3>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                                {c.credits}{" "}
                                {c.credits === 1 ? "credit" : "credits"}
                              </span>

                              <span className={getGradeBadgeClass(c.grade)}>
                                Grade {c.grade}
                              </span>

                              <span className="inline-flex items-center rounded-full bg-[#00004e]/5 px-2.5 py-1 text-xs font-medium text-[#00004e]">
                                {format2(qp)} QP
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                isEditing
                                  ? cancelInlineEdit()
                                  : startInlineEdit(c)
                              }
                              className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all sm:text-sm ${
                                isEditing
                                  ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                  : "bg-[#00004e]/5 text-[#00004e] hover:bg-[#00004e]/10"
                              }`}
                            >
                              {isEditing ? "Cancel" : "Edit"}
                            </button>

                            <button
                              onClick={() => removeCourse(c.id)}
                              className="px-4 py-2 text-xs font-semibold rounded-xl bg-red-50 text-red-600 transition-all hover:bg-red-100 sm:text-sm"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Inline Edit Panel */}
                        <AnimatePresence>
                          {isEditing && editDraft && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-4 rounded-xl bg-linear-to-br from-[#f8f9ff] to-white p-4 border border-[#00004e]/10 sm:rounded-2xl sm:p-5">
                                <p className="text-xs font-medium text-[#00004e] sm:text-sm">
                                  Edit Course
                                </p>

                                <div className="mt-3 space-y-3 sm:mt-4 sm:space-y-4">
                                  {/* Edit Title */}
                                  <div>
                                    <input
                                      value={editDraft.title}
                                      onChange={(e) =>
                                        setEditDraft((prev) =>
                                          prev
                                            ? { ...prev, title: e.target.value }
                                            : prev,
                                        )
                                      }
                                      className={`w-full rounded-xl border px-4 py-2.5 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:py-3 sm:text-base ${
                                        editErrors.title
                                          ? "border-red-400 bg-red-50/50"
                                          : "border-gray-200 bg-white"
                                      }`}
                                      placeholder="Course title"
                                    />
                                    {editErrors.title && (
                                      <p className="mt-1.5 text-xs text-red-600">
                                        {editErrors.title}
                                      </p>
                                    )}
                                  </div>

                                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                    {/* Edit Credits */}
                                    <div>
                                      <select
                                        value={editDraft.credits}
                                        onChange={(e) =>
                                          setEditDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  credits: Number(
                                                    e.target.value,
                                                  ),
                                                }
                                              : prev,
                                          )
                                        }
                                        className={`w-full rounded-xl border px-3 py-2.5 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:py-3 sm:text-base ${
                                          editErrors.credits
                                            ? "border-red-400 bg-red-50/50"
                                            : "border-gray-200 bg-white"
                                        }`}
                                      >
                                        <option value={1}>1 Credit</option>
                                        <option value={2}>2 Credits</option>
                                        <option value={3}>3 Credits</option>
                                        <option value={6}>6 Credits</option>
                                      </select>
                                      {editErrors.credits && (
                                        <p className="mt-1.5 text-xs text-red-600">
                                          {editErrors.credits}
                                        </p>
                                      )}
                                    </div>

                                    {/* Edit Grade */}
                                    <div>
                                      <select
                                        value={editDraft.grade}
                                        onChange={(e) =>
                                          setEditDraft((prev) =>
                                            prev
                                              ? {
                                                  ...prev,
                                                  grade: e.target
                                                    .value as GradeLetter,
                                                }
                                              : prev,
                                          )
                                        }
                                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-[#00004e] outline-none transition-all focus:border-[#ffb606] focus:ring-1 focus:ring-[#ffb606]/20 sm:rounded-2xl sm:py-3 sm:text-base"
                                      >
                                        {(
                                          Object.keys(
                                            pointPerCredit,
                                          ) as GradeLetter[]
                                        ).map((g) => (
                                          <option key={g} value={g}>
                                            {g}
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  </div>

                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => saveInlineEdit(c.id)}
                                      className="flex-1 rounded-xl bg-[#00004e] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#00004e]/90 active:scale-[0.98] sm:rounded-2xl sm:py-3 sm:text-sm"
                                    >
                                      Save Changes
                                    </button>
                                    <button
                                      onClick={cancelInlineEdit}
                                      className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#00004e] transition-all hover:bg-gray-50 sm:rounded-2xl sm:py-3 sm:text-sm"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
