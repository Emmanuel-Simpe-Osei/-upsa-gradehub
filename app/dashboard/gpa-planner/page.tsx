"use client";

import { useMemo, useState, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, easeOut } from "framer-motion";
import BackButton from "@/components/BackButton";
import { getAppData, type GradeLetter } from "@/lib/appData";
import {
  calcTotals,
  classifyCGPA,
  format2,
  getTargetClassPoint,
  pointPerCredit,
  requiredGpaForTarget,
  type ClassTarget,
} from "@/lib/gpa";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// Types
type CurrentSemesterCourseInput = {
  id: string;
  title: string;
  credits: number;
};

type SuggestedGradeRow = {
  id: string;
  title: string;
  credits: number;
  grade: GradeLetter;
  qp: number;
  isResit?: boolean;
};

type WhatIfGrade = {
  courseId: string;
  courseTitle: string;
  credits: number;
  selectedGrade: GradeLetter;
};

type FailedCourse = {
  id: string;
  title: string;
  credits: number;
  currentGrade: GradeLetter;
  semesterId: string;
};

// Smooth animations
const animations = {
  page: {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: easeOut },
  },
  card: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: easeOut },
  },
  item: {
    initial: { opacity: 0, x: -10 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 10 },
    transition: { duration: 0.3, ease: easeOut },
  },
};

// Tooltip Component
function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  const [show, setShow] = useState(false);

  return (
    <div className="relative inline-block">
      <div
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="cursor-help border-b border-dashed border-gray-600"
      >
        {children}
      </div>

      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute bottom-full left-1/2 z-50 mb-2 w-72 -translate-x-1/2 transform rounded-2xl bg-gray-900 px-4 py-3 text-sm font-bold whitespace-normal text-white shadow-2xl"
          >
            {content}
            <div className="absolute top-full left-1/2 -translate-x-1/2 transform border-4 border-transparent border-t-gray-900" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Stat Card
function StatCard({
  label,
  value,
  sublabel,
  tooltip,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  tooltip?: string;
}) {
  return (
    <motion.div
      {...animations.card}
      className="rounded-2xl border border-gray-200 bg-white p-4 shadow-lg transition-shadow hover:shadow-xl"
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold text-gray-700">{label}</p>
        {tooltip ? <Tooltip content={tooltip}>ⓘ</Tooltip> : null}
      </div>
      <p className="mt-1 text-2xl font-bold text-[#00004e]">{value}</p>
      {sublabel ? (
        <p className="mt-1 text-xs font-bold text-gray-700">{sublabel}</p>
      ) : null}
    </motion.div>
  );
}

// Grade Badge
function GradeBadge({
  grade,
  isResit = false,
}: {
  grade: GradeLetter;
  isResit?: boolean;
}) {
  const colors: Record<GradeLetter, string> = {
    A: "bg-green-600 text-white font-bold",
    "B+": "bg-blue-600 text-white font-bold",
    B: "bg-blue-500 text-white font-bold",
    "B-": "bg-blue-400 text-white font-bold",
    "C+": "bg-yellow-600 text-white font-bold",
    C: "bg-yellow-500 text-white font-bold",
    "C-": "bg-yellow-400 text-white font-bold",
    D: "bg-orange-600 text-white font-bold",
    F: "bg-red-600 text-white font-bold",
    X: "bg-red-600 text-white font-bold",
    Z: "bg-red-600 text-white font-bold",
  };

  return (
    <div className="flex items-center gap-2">
      <span
        className={`rounded-xl border-2 border-gray-300 px-3 py-1.5 text-sm font-bold shadow-sm ${colors[grade] ?? "bg-gray-700 text-white font-bold"}`}
      >
        {grade}
      </span>
      {isResit ? (
        <span className="rounded-lg border-2 border-red-300 bg-red-100 px-2 py-1 text-xs font-bold text-red-700">
          RESIT
        </span>
      ) : null}
    </div>
  );
}

// Grade Select
function GradeSelect({
  value,
  onChange,
  className = "",
  includeResitGrades = false,
}: {
  value: GradeLetter;
  onChange: (value: GradeLetter) => void;
  className?: string;
  includeResitGrades?: boolean;
}) {
  const passingGrades: GradeLetter[] = ["A", "B+", "B", "B-", "C+", "C", "C-"];
  const allGrades: GradeLetter[] = [
    "A",
    "B+",
    "B",
    "B-",
    "C+",
    "C",
    "C-",
    "D",
    "F",
  ];

  const grades = includeResitGrades ? allGrades : passingGrades;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as GradeLetter)}
      className={`cursor-pointer appearance-none rounded-xl border-2 border-gray-300 bg-white px-3 py-2 pr-8 text-sm font-bold text-gray-900 shadow-sm outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e] ${className}`}
      style={{
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20' stroke='%2300004e' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M6 8l4 4 4-4'/%3E%3C/svg%3E")`,
        backgroundPosition: "right 0.5rem center",
        backgroundSize: "1rem",
        backgroundRepeat: "no-repeat",
      }}
    >
      {grades.map((g) => (
        <option key={g} value={g} className="font-bold">
          {g}
        </option>
      ))}
    </select>
  );
}

// Progress Bar
function ProgressBar({
  value,
  max = 4,
  label,
}: {
  value: number;
  max?: number;
  label?: string;
}) {
  const percentage = Math.max(0, Math.min(100, (value / max) * 100));

  return (
    <div className="space-y-1">
      {label ? (
        <p className="text-xs font-bold text-gray-700">{label}</p>
      ) : null}
      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="h-full rounded-full bg-linear-to-r from-[#00004e] to-[#ffb606]"
        />
      </div>
    </div>
  );
}

// Performance Graph
function PerformanceGraph({
  data,
  labels,
}: {
  data: number[];
  labels: string[];
}) {
  const maxValue = Math.max(4, ...data);

  return (
    <div className="mt-4 space-y-3">
      <div className="flex h-24 items-end justify-between gap-1">
        {data.map((value, index) => {
          const height = (value / maxValue) * 100;

          return (
            <div
              key={index}
              className="group flex flex-1 flex-col items-center gap-1"
            >
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="relative w-full rounded-t-lg"
                style={{
                  background: `linear-gradient(to top, ${
                    value >= 3.6
                      ? "#059669"
                      : value >= 3.0
                        ? "#2563eb"
                        : value >= 2.0
                          ? "#d97706"
                          : "#dc2626"
                  }, ${
                    value >= 3.6
                      ? "#10b981"
                      : value >= 3.0
                        ? "#3b82f6"
                        : value >= 2.0
                          ? "#f59e0b"
                          : "#ef4444"
                  })`,
                }}
              >
                <div className="absolute -top-5 left-1/2 -translate-x-1/2 transform rounded bg-gray-900 px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100">
                  {value.toFixed(2)}
                </div>
              </motion.div>
              <span className="text-[10px] font-bold text-gray-700">
                {labels[index]}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap justify-center gap-2 text-[10px] font-bold">
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-green-600" />
          <span className="text-gray-700">First Class</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-blue-600" />
          <span className="text-gray-700">Second Upper</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-yellow-600" />
          <span className="text-gray-700">Second Lower</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="h-2 w-2 rounded-full bg-red-600" />
          <span className="text-gray-700">Below</span>
        </div>
      </div>
    </div>
  );
}

// Calculate required semester GPA from CGPA target
function calculateRequiredSemesterGPA(
  currentCGPA: number,
  completedCredits: number,
  targetCGPA: number,
  semesterCredits: number,
): { requiredGPA: number; maxPossible: number; isPossible: boolean } {
  if (completedCredits === 0 || semesterCredits === 0) {
    return { requiredGPA: 0, maxPossible: 4.0, isPossible: true };
  }

  const currentQP = currentCGPA * completedCredits;
  const totalCreditsAfter = completedCredits + semesterCredits;
  const targetTotalQP = targetCGPA * totalCreditsAfter;
  const requiredQP = targetTotalQP - currentQP;
  const requiredGPA = requiredQP / semesterCredits;

  const maxQP = currentQP + 4.0 * semesterCredits;
  const maxPossibleCGPA = maxQP / totalCreditsAfter;

  return {
    requiredGPA,
    maxPossible: maxPossibleCGPA,
    isPossible: requiredGPA <= 4.0 && requiredGPA > 0,
  };
}

// Generate realistic grade distribution based on required GPA
function generateRealisticGrades(
  courses: CurrentSemesterCourseInput[],
  requiredGPA: number,
): SuggestedGradeRow[] | null {
  if (courses.length === 0) return null;

  const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);

  let possibleGrades: GradeLetter[];

  if (requiredGPA >= 3.7) {
    possibleGrades = ["A"];
  } else if (requiredGPA >= 3.4) {
    possibleGrades = ["A", "B+"];
  } else if (requiredGPA >= 3.1) {
    possibleGrades = ["B+", "B"];
  } else if (requiredGPA >= 2.8) {
    possibleGrades = ["B", "B-"];
  } else if (requiredGPA >= 2.5) {
    possibleGrades = ["B-", "C+"];
  } else if (requiredGPA >= 2.2) {
    possibleGrades = ["C+", "C"];
  } else {
    possibleGrades = ["C", "C-"];
  }

  const targetTotalQP = requiredGPA * totalCredits;

  const distribution: GradeLetter[] = [];
  const courseCount = courses.length;

  const higherGrade = possibleGrades[0];
  const lowerGrade = possibleGrades[possibleGrades.length - 1];

  const higherGradePoints = pointPerCredit[higherGrade];

  for (let i = 0; i < courseCount; i++) {
    distribution.push(lowerGrade);
  }

  let currentQP = distribution.reduce(
    (sum, grade, i) => sum + courses[i].credits * pointPerCredit[grade],
    0,
  );

  let attempts = 0;
  const maxAttempts = 50;

  while (currentQP < targetTotalQP - 0.1 && attempts < maxAttempts) {
    let bestIndex = -1;
    let bestGain = 0;

    for (let i = 0; i < courseCount; i++) {
      if (distribution[i] === higherGrade) continue;

      const potentialGain =
        courses[i].credits *
        (higherGradePoints - pointPerCredit[distribution[i]]);
      if (
        potentialGain > bestGain &&
        currentQP + potentialGain <= targetTotalQP + 0.5
      ) {
        bestGain = potentialGain;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) break;

    distribution[bestIndex] = higherGrade;
    currentQP += bestGain;
    attempts++;
  }

  const higherCount = distribution.filter((g) => g === higherGrade).length;
  const lowerCount = courseCount - higherCount;

  const finalDistribution: GradeLetter[] = [];
  for (let i = 0; i < higherCount; i++) finalDistribution.push(higherGrade);
  for (let i = 0; i < lowerCount; i++) finalDistribution.push(lowerGrade);

  for (let i = finalDistribution.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [finalDistribution[i], finalDistribution[j]] = [
      finalDistribution[j],
      finalDistribution[i],
    ];
  }

  const courseIndices = courses.map((_, i) => i);
  courseIndices.sort((a, b) => courses[b].credits - courses[a].credits);

  const creditSortedDistribution: GradeLetter[] = new Array(courseCount);
  for (let i = 0; i < courseCount; i++) {
    creditSortedDistribution[courseIndices[i]] = finalDistribution[i];
  }

  return courses.map((course, index) => {
    const grade = creditSortedDistribution[index];
    return {
      id: course.id,
      title: course.title,
      credits: course.credits,
      grade,
      qp: course.credits * pointPerCredit[grade],
      isResit: false,
    };
  });
}

// Main Component
export default function GpaPlannerPage() {
  const data = useMemo(() => getAppData(), []);
  const reportRef = useRef<HTMLDivElement>(null);

  const [targetClass, setTargetClass] =
    useState<ClassTarget>("Second Class Upper");
  const [totalGraduationCredits, setTotalGraduationCredits] =
    useState<number>(120);
  const [targetCgpaAfterSemester, setTargetCgpaAfterSemester] = useState<
    number | ""
  >("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCredits, setCourseCredits] = useState<number>(3);
  const [currentSemesterCourses, setCurrentSemesterCourses] = useState<
    CurrentSemesterCourseInput[]
  >([]);
  const [courseError, setCourseError] = useState<string>("");

  const [whatIfGrades, setWhatIfGrades] = useState<WhatIfGrade[]>([]);

  const [selectedFailedCourse, setSelectedFailedCourse] =
    useState<FailedCourse | null>(null);
  const [retakeGrade, setRetakeGrade] = useState<GradeLetter>("C");

  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [showPDFSuccess, setShowPDFSuccess] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const allCourses = useMemo(
    () => Object.values(data.coursesBySemesterId).flat(),
    [data],
  );

  const currentTotals = useMemo(() => {
    return calcTotals(
      allCourses.map((course) => ({
        credits: Number(course.credits) || 0,
        grade: course.grade,
      })),
    );
  }, [allCourses]);

  const currentCGPA = currentTotals.totalCredits > 0 ? currentTotals.gpa : 0;
  const currentClass =
    currentTotals.totalCredits > 0 ? classifyCGPA(currentCGPA) : "No courses";

  const targetCGPAForClass = getTargetClassPoint(targetClass);
  const remainingCredits = totalGraduationCredits - currentTotals.totalCredits;

  const failedCourses = useMemo(() => {
    const failed: FailedCourse[] = [];

    Object.entries(data.coursesBySemesterId).forEach(
      ([semesterId, courses]) => {
        courses.forEach((c) => {
          if (["F", "X", "Z"].includes(c.grade)) {
            failed.push({
              id: c.id,
              title: c.title,
              credits: Number(c.credits),
              currentGrade: c.grade,
              semesterId,
            });
          }
        });
      },
    );

    return failed;
  }, [data]);

  const graduationPlan = useMemo(() => {
    return requiredGpaForTarget({
      currentCGPA,
      completedCredits: currentTotals.totalCredits,
      totalGraduationCredits,
      targetCGPA: targetCGPAForClass,
    });
  }, [
    currentCGPA,
    currentTotals.totalCredits,
    totalGraduationCredits,
    targetCGPAForClass,
  ]);

  const isTargetAttainable =
    graduationPlan.requiredGPA <= 4.0 && graduationPlan.requiredGPA > 0;

  const maxPossibleCGPA = useMemo(() => {
    const currentQP = currentCGPA * currentTotals.totalCredits;
    const maxQP = currentQP + 4.0 * remainingCredits;
    const totalCreditsAfter = currentTotals.totalCredits + remainingCredits;
    return totalCreditsAfter > 0 ? maxQP / totalCreditsAfter : currentCGPA;
  }, [currentCGPA, currentTotals.totalCredits, remainingCredits]);

  const currentSemesterCredits = useMemo(() => {
    return currentSemesterCourses.reduce(
      (sum, course) => sum + (Number(course.credits) || 0),
      0,
    );
  }, [currentSemesterCourses]);

  const semesterPlan = useMemo(() => {
    if (targetCgpaAfterSemester === "" || currentSemesterCredits === 0) {
      return null;
    }

    return calculateRequiredSemesterGPA(
      currentCGPA,
      currentTotals.totalCredits,
      Number(targetCgpaAfterSemester),
      currentSemesterCredits,
    );
  }, [
    currentCGPA,
    currentTotals.totalCredits,
    targetCgpaAfterSemester,
    currentSemesterCredits,
  ]);

  const isSemesterTargetAttainable = semesterPlan
    ? semesterPlan.requiredGPA <= 4.0 && semesterPlan.requiredGPA > 0
    : false;

  const suggestedGradeMix = useMemo(() => {
    if (
      !semesterPlan ||
      !semesterPlan.requiredGPA ||
      currentSemesterCourses.length === 0
    ) {
      return null;
    }

    if (semesterPlan.requiredGPA > 4.0 || semesterPlan.requiredGPA <= 0) {
      return null;
    }

    return generateRealisticGrades(
      currentSemesterCourses,
      semesterPlan.requiredGPA,
    );
  }, [currentSemesterCourses, semesterPlan]);

  const whatIfResult = useMemo(() => {
    if (whatIfGrades.length === 0) return null;

    const totalQP = whatIfGrades.reduce(
      (sum, g) => sum + g.credits * (pointPerCredit[g.selectedGrade] ?? 0),
      0,
    );
    const totalCredits = whatIfGrades.reduce((sum, g) => sum + g.credits, 0);
    const whatIfGPA = totalQP / totalCredits;

    const newTotalCredits = currentTotals.totalCredits + totalCredits;
    const newTotalQP = currentCGPA * currentTotals.totalCredits + totalQP;
    const whatIfCGPA = newTotalQP / newTotalCredits;

    return { semesterGPA: whatIfGPA, newCGPA: whatIfCGPA };
  }, [whatIfGrades, currentCGPA, currentTotals.totalCredits]);

  const replacementResult = useMemo(() => {
    if (!selectedFailedCourse) return null;

    const oldQP =
      selectedFailedCourse.credits *
      (pointPerCredit[selectedFailedCourse.currentGrade] ?? 0);
    const newQP =
      selectedFailedCourse.credits * (pointPerCredit[retakeGrade] ?? 0);
    const qpDifference = newQP - oldQP;

    const newTotalQP = currentCGPA * currentTotals.totalCredits + qpDifference;
    const newCGPA = newTotalQP / currentTotals.totalCredits;

    return {
      improvement: newCGPA - currentCGPA,
      newCGPA,
      class: classifyCGPA(newCGPA),
    };
  }, [
    selectedFailedCourse,
    retakeGrade,
    currentCGPA,
    currentTotals.totalCredits,
  ]);

  const trendData = useMemo(() => {
    const gpas: number[] = [];
    const labels: string[] = [];

    Object.entries(data.coursesBySemesterId).forEach(
      ([semesterId, courses]) => {
        const totals = calcTotals(
          courses.map((c) => ({ credits: Number(c.credits), grade: c.grade })),
        );

        if (totals.totalCredits > 0) {
          const semester = data.semesters.find((s) => s.id === semesterId);
          gpas.push(totals.gpa);
          labels.push(
            semester
              ? `${semester.level}-${semester.semester}`
              : semesterId.slice(0, 4),
          );
        }
      },
    );

    return { gpas, labels };
  }, [data]);

  const alternativeTargets = useMemo(() => {
    const targets: Array<{ class: ClassTarget; gpa: number }> = [
      { class: "First Class", gpa: 3.6 },
      { class: "Second Class Upper", gpa: 3.0 },
      { class: "Second Class Lower", gpa: 2.5 },
      { class: "Third Class", gpa: 2.0 },
      { class: "Pass", gpa: 1.0 },
    ];

    return targets
      .map((t) => {
        const plan = requiredGpaForTarget({
          currentCGPA,
          completedCredits: currentTotals.totalCredits,
          totalGraduationCredits,
          targetCGPA: t.gpa,
        });

        let status: "achieved" | "possible" | "impossible" = "impossible";
        if (currentCGPA >= t.gpa) status = "achieved";
        else if (plan.requiredGPA <= 4.0 && plan.requiredGPA > 0)
          status = "possible";

        return { ...t, status, requiredGPA: plan.requiredGPA };
      })
      .filter((t) => t.status !== "impossible");
  }, [currentCGPA, currentTotals.totalCredits, totalGraduationCredits]);

  function addCurrentSemesterCourse() {
    if (!courseTitle.trim()) {
      setCourseError("Please enter a course title");
      return;
    }

    setCurrentSemesterCourses((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).slice(2),
        title: courseTitle.trim(),
        credits: courseCredits,
      },
    ]);

    setCourseTitle("");
    setCourseCredits(3);
    setCourseError("");
  }

  function removeCurrentSemesterCourse(id: string) {
    setCurrentSemesterCourses((prev) => prev.filter((c) => c.id !== id));
    setWhatIfGrades((prev) => prev.filter((g) => g.courseId !== id));
  }

  function addToWhatIf(course: CurrentSemesterCourseInput) {
    setWhatIfGrades((prev) => {
      const exists = prev.some((g) => g.courseId === course.id);
      if (exists) return prev;

      return [
        ...prev,
        {
          courseId: course.id,
          courseTitle: course.title,
          credits: course.credits,
          selectedGrade: "A",
        },
      ];
    });

    setTimeout(() => {
      document
        .getElementById("whatif")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  }

  function updateWhatIfGrade(courseId: string, grade: GradeLetter) {
    setWhatIfGrades((prev) =>
      prev.map((g) =>
        g.courseId === courseId ? { ...g, selectedGrade: grade } : g,
      ),
    );
  }

  function removeFromWhatIf(courseId: string) {
    setWhatIfGrades((prev) => prev.filter((g) => g.courseId !== courseId));
  }

  function selectFailedCourse(courseId: string) {
    const course = failedCourses.find((c) => c.id === courseId);
    if (course) {
      setSelectedFailedCourse(course);
      setRetakeGrade("C");
    }
  }

  const generatePDF = async () => {
    if (!reportRef.current) {
      setPdfError("Report content not found");
      return;
    }

    setIsGeneratingPDF(true);
    setPdfError(null);

    try {
      reportRef.current.style.display = "block";
      reportRef.current.style.position = "absolute";
      reportRef.current.style.left = "-9999px";
      reportRef.current.style.top = "0";
      reportRef.current.style.width = "800px";
      reportRef.current.style.backgroundColor = "white";
      reportRef.current.style.padding = "30px";

      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
        logging: false,
        allowTaint: false,
        useCORS: true,
        windowWidth: 800,
        windowHeight: 1200,
      });

      reportRef.current.style.display = "none";
      reportRef.current.style.position = "static";

      const imgData = canvas.toDataURL("image/png");
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
      });

      pdf.addImage(
        imgData,
        "PNG",
        0,
        0,
        imgWidth,
        imgHeight,
        undefined,
        "FAST",
      );

      pdf.setFontSize(10);
      pdf.setTextColor(0, 0, 78);
      pdf.text(
        `Generated on ${new Date().toLocaleDateString()}`,
        10,
        pageHeight - 10,
      );

      pdf.save(`academic-plan-${new Date().toISOString().slice(0, 10)}.pdf`);

      setShowPDFSuccess(true);
      setTimeout(() => setShowPDFSuccess(false), 3000);
    } catch (error) {
      console.error("PDF generation failed:", error);
      setPdfError("Failed to generate PDF. Please try again.");

      if (reportRef.current) {
        reportRef.current.style.display = "none";
        reportRef.current.style.position = "static";
      }
    }

    setIsGeneratingPDF(false);
  };

  return (
    <main className="min-h-screen bg-gray-100">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-6 md:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          {...animations.page}
          className="mb-4 flex items-center justify-between"
        >
          <BackButton label="Back" />
          <div className="text-center">
            <h1 className="text-lg font-bold text-[#00004e] sm:text-xl">
              Academic Planner
            </h1>
            <p className="mt-0.5 text-xs font-bold text-gray-700">
              Plan your path to graduation
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={generatePDF}
            disabled={isGeneratingPDF}
            className="flex items-center gap-1 rounded-xl border-2 border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 shadow-md transition-all hover:border-[#00004e] hover:bg-gray-50"
          >
            <span className="text-sm">📄</span>
            <span className="hidden sm:inline">
              {isGeneratingPDF ? "Generating..." : "Get Study Plan PDF"}
            </span>
          </motion.button>
        </motion.div>

        {/* Success/Error Messages */}
        <AnimatePresence>
          {showPDFSuccess ? (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-3 rounded-xl border-2 border-green-400 bg-green-100 p-3 text-xs font-bold text-green-800"
            >
              ✅ Your study plan has been downloaded! Check your downloads
              folder.
            </motion.div>
          ) : null}

          {pdfError ? (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-3 rounded-xl border-2 border-red-400 bg-red-100 p-3 text-xs font-bold text-red-800"
            >
              ❌ {pdfError}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Progress Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-4"
        >
          <ProgressBar value={currentCGPA} label="Current CGPA Progress" />
        </motion.div>

        {/* Stats Grid */}
        <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCard
            label="Current CGPA"
            value={currentTotals.totalCredits > 0 ? format2(currentCGPA) : "—"}
            sublabel={currentClass}
            tooltip="Your Cumulative Grade Point Average"
          />
          <StatCard
            label="Credits"
            value={currentTotals.totalCredits}
            sublabel={`${remainingCredits} left to graduate`}
            tooltip="Total credit hours earned"
          />
          <StatCard
            label="Target Class"
            value={targetClass.split(" ")[0]}
            sublabel={`Need ${format2(targetCGPAForClass)} CGPA`}
            tooltip="Your degree class goal"
          />
          <StatCard
            label="Courses"
            value={currentSemesterCourses.length}
            sublabel={`${currentSemesterCredits} credits this sem`}
            tooltip="Courses you're taking this semester"
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Graduation Planner */}
            <motion.section
              {...animations.card}
              className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-xl"
            >
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#00004e]">
                <span className="text-xl">🎓</span>
                Graduation Goal
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    <Tooltip content="Select the degree class you want to achieve">
                      Target Class
                    </Tooltip>
                  </label>
                  <select
                    value={targetClass}
                    onChange={(e) =>
                      setTargetClass(e.target.value as ClassTarget)
                    }
                    className="w-full rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 transition-all outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e]"
                  >
                    <option value="First Class" className="font-bold">
                      First Class (3.60–4.00)
                    </option>
                    <option value="Second Class Upper" className="font-bold">
                      Second Class Upper (3.00–3.59)
                    </option>
                    <option value="Second Class Lower" className="font-bold">
                      Second Class Lower (2.50–2.99)
                    </option>
                    <option value="Third Class" className="font-bold">
                      Third Class (2.00–2.49)
                    </option>
                    <option value="Pass" className="font-bold">
                      Pass (1.00–1.99)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    <Tooltip content="Total credits required for your program">
                      Total Credits
                    </Tooltip>
                  </label>
                  <input
                    type="number"
                    value={totalGraduationCredits}
                    onChange={(e) =>
                      setTotalGraduationCredits(Number(e.target.value) || 120)
                    }
                    className="w-full rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 transition-all outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e]"
                  />
                </div>

                <div className="rounded-xl border-2 border-gray-200 bg-gray-50 p-3">
                  <p className="mb-1 text-xs font-bold text-gray-700">
                    GRADUATION FORECAST
                  </p>
                  {currentTotals.totalCredits === 0 ? (
                    <p className="text-sm font-bold text-gray-700">
                      Add courses to see forecast
                    </p>
                  ) : !isTargetAttainable ? (
                    <div>
                      <p className="text-base font-bold text-orange-600">
                        ❌ Target not attainable
                      </p>
                      <p className="mt-1 text-xs font-bold text-gray-700">
                        Even with straight A&apos;s, max CGPA ={" "}
                        {format2(maxPossibleCGPA)}
                      </p>
                    </div>
                  ) : graduationPlan.requiredGPA <= 0 ? (
                    <p className="text-base font-bold text-green-600">
                      ✓ You already qualify for {targetClass}!
                    </p>
                  ) : (
                    <div>
                      <p className="text-2xl font-bold text-[#00004e]">
                        {format2(graduationPlan.requiredGPA)}
                      </p>
                      <p className="mt-1 text-xs font-bold text-gray-700">
                        You need this GPA in your remaining {remainingCredits}{" "}
                        credits
                      </p>
                    </div>
                  )}
                </div>

                {/* Alternative Targets */}
                {alternativeTargets.length > 0 ? (
                  <div className="rounded-xl border-2 border-green-400 bg-green-100 p-3">
                    <p className="mb-2 text-xs font-bold text-green-800">
                      ✨ Realistic targets you CAN achieve:
                    </p>
                    <div className="space-y-1.5">
                      {alternativeTargets.map((t) => (
                        <div
                          key={t.class}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="font-bold text-green-800">
                            {t.class}
                          </span>
                          <span className="rounded-lg border-2 border-green-400 bg-white px-2 py-0.5 font-bold text-green-700">
                            {t.status === "achieved"
                              ? "✓ Already achieved!"
                              : `Need ${format2(t.requiredGPA)} GPA`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.section>

            {/* Semester Planner */}
            <motion.section
              {...animations.card}
              className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-xl"
            >
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#00004e]">
                <span className="text-xl">📚</span>
                This Semester Plan
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold text-gray-700">
                    <Tooltip content="Enter the CGPA you want after this semester">
                      Target CGPA After This Semester
                    </Tooltip>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4"
                    value={targetCgpaAfterSemester}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetCgpaAfterSemester(val === "" ? "" : Number(val));
                    }}
                    placeholder="e.g., 3.20"
                    className="w-full rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 transition-all outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e]"
                  />
                </div>

                {/* Add Course */}
                <div className="rounded-xl border-2 border-gray-200 bg-gray-100 p-3">
                  <p className="mb-2 text-xs font-bold text-gray-700">
                    ➕ Add Your Current Courses
                  </p>
                  <div className="space-y-2">
                    <input
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="e.g., Database Systems"
                      className="w-full rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e]"
                    />
                    <div className="flex gap-2">
                      <select
                        value={courseCredits}
                        onChange={(e) =>
                          setCourseCredits(Number(e.target.value))
                        }
                        className="flex-1 rounded-xl border-2 border-gray-300 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#00004e] focus:ring-2 focus:ring-[#00004e]"
                      >
                        <option value={1} className="font-bold">
                          1 credit
                        </option>
                        <option value={2} className="font-bold">
                          2 credits
                        </option>
                        <option value={3} className="font-bold">
                          3 credits
                        </option>
                        <option value={6} className="font-bold">
                          6 credits
                        </option>
                      </select>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={addCurrentSemesterCourse}
                        className="whitespace-nowrap rounded-xl border-2 border-[#ffb606] bg-[#00004e] px-4 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#00004e]/90"
                      >
                        Add Course
                      </motion.button>
                    </div>
                    {courseError ? (
                      <p className="text-xs font-bold text-red-600">
                        {courseError}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Course List with Suggested Grades */}
                {currentSemesterCourses.length > 0 ? (
                  <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                    <p className="sticky top-0 bg-white py-1 text-xs font-bold text-gray-700">
                      Your Courses &amp; Target Grades:
                    </p>
                    <AnimatePresence>
                      {currentSemesterCourses.map((course) => {
                        const suggested = suggestedGradeMix?.find(
                          (s) => s.id === course.id,
                        );

                        return (
                          <motion.div
                            key={course.id}
                            {...animations.item}
                            className="rounded-xl border-2 border-gray-200 bg-white p-3 shadow-sm"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-gray-900">
                                  {course.title}
                                </p>
                                <p className="text-xs font-bold text-gray-600">
                                  {course.credits} credits
                                </p>
                              </div>

                              {suggested ? (
                                <div className="flex items-center gap-2 rounded-lg border-2 border-blue-200 bg-blue-50 px-2 py-1">
                                  <span className="text-xs font-bold text-[#00004e]">
                                    TARGET:
                                  </span>
                                  <span
                                    className={`rounded-lg px-2 py-0.5 text-xs font-bold text-white ${
                                      suggested.grade === "A"
                                        ? "bg-green-600"
                                        : suggested.grade === "B+"
                                          ? "bg-blue-600"
                                          : suggested.grade === "B"
                                            ? "bg-blue-500"
                                            : suggested.grade === "B-"
                                              ? "bg-blue-400"
                                              : suggested.grade === "C+"
                                                ? "bg-yellow-600"
                                                : suggested.grade === "C"
                                                  ? "bg-yellow-500"
                                                  : suggested.grade === "C-"
                                                    ? "bg-yellow-400"
                                                    : "bg-gray-600"
                                    }`}
                                  >
                                    {suggested.grade}
                                  </span>
                                  <span className="text-xs font-bold text-[#00004e]">
                                    {format2(suggested.qp)} QP
                                  </span>
                                </div>
                              ) : null}

                              <div className="flex gap-1">
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() => addToWhatIf(course)}
                                  className="rounded-lg border-2 border-purple-400 bg-purple-100 px-2 py-1 text-xs font-bold text-purple-800 transition-colors hover:bg-purple-200"
                                >
                                  What If
                                </motion.button>
                                <motion.button
                                  whileHover={{ scale: 1.05 }}
                                  whileTap={{ scale: 0.95 }}
                                  onClick={() =>
                                    removeCurrentSemesterCourse(course.id)
                                  }
                                  className="rounded-lg border-2 border-red-400 bg-red-100 px-2 py-1 text-xs font-bold text-red-800 transition-colors hover:bg-red-200"
                                >
                                  ✕
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                ) : null}

                {/* Semester Result */}
                {semesterPlan &&
                currentSemesterCourses.length > 0 &&
                targetCgpaAfterSemester ? (
                  <div className="rounded-xl border-2 border-gray-200 bg-gray-100 p-3">
                    <p className="mb-1 text-xs font-bold text-gray-700">
                      THIS SEMESTER FORECAST
                    </p>
                    {!isSemesterTargetAttainable ? (
                      <div>
                        <p className="text-base font-bold text-orange-600">
                          ❌ Target not possible this semester
                        </p>
                        <p className="mt-1 text-xs font-bold text-gray-700">
                          Even with straight A&apos;s, max CGPA ={" "}
                          {format2(semesterPlan.maxPossible)}
                        </p>
                      </div>
                    ) : semesterPlan.requiredGPA <= 0 ? (
                      <p className="text-base font-bold text-green-600">
                        ✓ You already achieved this target!
                      </p>
                    ) : (
                      <div>
                        <p className="text-2xl font-bold text-[#00004e]">
                          {format2(semesterPlan.requiredGPA)}
                        </p>
                        <p className="mt-1 text-xs font-bold text-gray-700">
                          This is the GPA you need this semester to reach your
                          goal
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </motion.section>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* What-If Scenario */}
            <motion.section
              id="whatif"
              {...animations.card}
              className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#00004e]">
                  <span className="text-xl">🔮</span>
                  What-If Experiment
                </h2>
                <Tooltip content="Try different grades to see how they affect your CGPA">
                  <span className="text-xs font-bold text-gray-600">ⓘ</span>
                </Tooltip>
              </div>

              <div className="space-y-3">
                {whatIfGrades.length === 0 ? (
                  <p className="rounded-xl border-2 border-dashed border-gray-300 py-4 text-center text-xs font-bold text-gray-600">
                    Click &quot;What If&quot; on any course to experiment
                  </p>
                ) : (
                  <>
                    <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                      {whatIfGrades.map((grade) => (
                        <motion.div
                          key={grade.courseId}
                          {...animations.item}
                          className="flex items-center justify-between rounded-xl border-2 border-purple-400 bg-purple-100 p-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-gray-900">
                              {grade.courseTitle}
                            </p>
                            <p className="text-[10px] font-bold text-gray-600">
                              {grade.credits} credits
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <GradeSelect
                              value={grade.selectedGrade}
                              onChange={(g) =>
                                updateWhatIfGrade(grade.courseId, g)
                              }
                              includeResitGrades={true}
                              className="px-2 py-1 text-xs"
                            />
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => removeFromWhatIf(grade.courseId)}
                              className="rounded-lg border-2 border-red-400 bg-red-100 px-1.5 py-1 text-xs font-bold text-red-800"
                            >
                              ✕
                            </motion.button>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    {whatIfResult ? (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl border-2 border-purple-400 bg-linear-to-br from-purple-700 to-purple-900 p-3 shadow-xl"
                      >
                        <p className="mb-2 text-[10px] font-bold text-purple-200">
                          EXPERIMENT RESULT
                        </p>
                        <div className="space-y-1 text-xs">
                          <div className="flex justify-between">
                            <span className="font-bold text-white">
                              Your semester GPA:
                            </span>
                            <span className="font-bold text-white">
                              {format2(whatIfResult.semesterGPA)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-bold text-white">
                              Your new CGPA:
                            </span>
                            <span className="font-bold text-white">
                              {format2(whatIfResult.newCGPA)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-purple-500 pt-1">
                            <span className="font-bold text-white">
                              Change:
                            </span>
                            <span
                              className={`font-bold ${
                                whatIfResult.newCGPA > currentCGPA
                                  ? "text-green-300"
                                  : "text-red-300"
                              }`}
                            >
                              {whatIfResult.newCGPA > currentCGPA ? "+" : ""}
                              {format2(whatIfResult.newCGPA - currentCGPA)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </>
                )}
              </div>
            </motion.section>

            {/* Grade Replacement */}
            <motion.section
              {...animations.card}
              className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-xl"
            >
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-[#00004e]">
                <span className="text-xl">🔄</span>
                Retake Failed Courses
              </h2>

              <div className="space-y-3">
                {failedCourses.length === 0 ? (
                  <div className="rounded-xl border-2 border-green-400 bg-green-100 p-3 text-center">
                    <p className="text-xs font-bold text-green-800">
                      ✅ No failed courses! Great job!
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-bold text-red-600">
                      ⚠️ You must retake these failed courses (F, X, Z)
                    </p>

                    <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                      {failedCourses.map((course) => (
                        <motion.button
                          key={course.id}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.99 }}
                          onClick={() => selectFailedCourse(course.id)}
                          className={`w-full rounded-xl border-2 p-2 text-left transition-all ${
                            selectedFailedCourse?.id === course.id
                              ? "border-orange-500 bg-orange-100"
                              : "border-gray-300 bg-gray-100 hover:border-orange-400"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-gray-900">
                                {course.title}
                              </p>
                              <p className="text-[10px] font-bold text-gray-600">
                                {course.credits} credits
                              </p>
                            </div>
                            <GradeBadge
                              grade={course.currentGrade}
                              isResit={true}
                            />
                          </div>
                        </motion.button>
                      ))}
                    </div>

                    {selectedFailedCourse ? (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-3"
                      >
                        <div>
                          <label className="mb-1 block text-xs font-bold text-gray-700">
                            If you retake and get:
                          </label>
                          <GradeSelect
                            value={retakeGrade}
                            onChange={(g) => setRetakeGrade(g)}
                            includeResitGrades={false}
                            className="w-full"
                          />
                        </div>

                        {replacementResult ? (
                          <div className="rounded-xl border-2 border-orange-400 bg-linear-to-br from-orange-600 to-orange-700 p-3 shadow-xl">
                            <p className="mb-2 text-[10px] font-bold text-orange-200">
                              YOUR NEW CGPA
                            </p>
                            <div className="space-y-1 text-xs">
                              <div className="flex justify-between">
                                <span className="font-bold text-white">
                                  New CGPA:
                                </span>
                                <span className="font-bold text-white">
                                  {format2(replacementResult.newCGPA)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span className="font-bold text-white">
                                  Improvement:
                                </span>
                                <span className="font-bold text-green-300">
                                  +{format2(replacementResult.improvement)}
                                </span>
                              </div>
                              <div className="flex justify-between border-t border-orange-500 pt-1">
                                <span className="font-bold text-white">
                                  Your new class:
                                </span>
                                <span className="font-bold text-white">
                                  {replacementResult.class}
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </motion.div>
                    ) : null}
                  </>
                )}
              </div>
            </motion.section>

            {/* Performance Graph */}
            {trendData.gpas.length > 0 ? (
              <motion.section
                {...animations.card}
                className="rounded-2xl border-2 border-gray-200 bg-white p-4 shadow-xl"
              >
                <h2 className="mb-2 flex items-center gap-2 text-base font-bold text-[#00004e]">
                  <span className="text-xl">📈</span>
                  Your Performance History
                </h2>

                <PerformanceGraph
                  data={trendData.gpas}
                  labels={trendData.labels}
                />
              </motion.section>
            ) : null}
          </div>
        </div>

        {/* Reference Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 rounded-2xl border-2 border-[#ffb606] bg-linear-to-br from-[#00004e] to-[#1a1a8d] p-4 text-white shadow-2xl"
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h3 className="text-sm font-bold">UPSA Degree Classification</h3>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            <div>
              <p className="font-bold text-white">First Class</p>
              <p className="font-bold text-white">3.60 – 4.00</p>
            </div>
            <div>
              <p className="font-bold text-white">Second Upper</p>
              <p className="font-bold text-white">3.00 – 3.59</p>
            </div>
            <div>
              <p className="font-bold text-white">Second Lower</p>
              <p className="font-bold text-white">2.50 – 2.99</p>
            </div>
            <div>
              <p className="font-bold text-white">Third Class</p>
              <p className="font-bold text-white">2.00 – 2.49</p>
            </div>
            <div>
              <p className="font-bold text-white">Pass</p>
              <p className="font-bold text-white">1.00 – 1.99</p>
            </div>
            <div>
              <p className="font-bold text-white">Fail</p>
              <p className="font-bold text-white">Below 1.00</p>
            </div>
          </div>
        </motion.div>

        {/* PDF STUDY PLAN */}
        <div
          ref={reportRef}
          style={{
            position: "absolute",
            left: "-9999px",
            top: "0",
            width: "750px",
            backgroundColor: "white",
            padding: "40px",
            fontFamily: "Arial, sans-serif",
            display: "none",
          }}
        >
          {/* Header */}
          <div
            style={{
              textAlign: "center",
              marginBottom: "30px",
              borderBottom: "3px solid #ffb606",
              paddingBottom: "20px",
            }}
          >
            <h1
              style={{
                color: "#00004e",
                fontSize: "32px",
                fontWeight: "bold",
                margin: "0",
              }}
            >
              YOUR ACADEMIC STUDY PLAN
            </h1>
            <p
              style={{
                color: "#00004e",
                fontSize: "16px",
                fontWeight: "bold",
                marginTop: "5px",
              }}
            >
              University of Professional Studies, Accra
            </p>
            <p
              style={{
                color: "#333",
                fontSize: "14px",
                fontWeight: "bold",
                marginTop: "10px",
              }}
            >
              Generated on: {new Date().toLocaleDateString()}
            </p>
          </div>

          {/* Current Status */}
          <div
            style={{
              marginBottom: "30px",
              backgroundColor: "#f8f9ff",
              padding: "20px",
              borderRadius: "10px",
              border: "2px solid #00004e",
            }}
          >
            <h2
              style={{
                color: "#00004e",
                fontSize: "20px",
                fontWeight: "bold",
                marginTop: "0",
                marginBottom: "15px",
              }}
            >
              📊 YOUR CURRENT STANDING
            </h2>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                <tr>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#333",
                      width: "40%",
                    }}
                  >
                    Current CGPA:
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#00004e",
                      fontSize: "18px",
                    }}
                  >
                    {format2(currentCGPA)}
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#333",
                      width: "40%",
                    }}
                  >
                    Current Class:
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#00004e",
                      fontSize: "18px",
                    }}
                  >
                    {currentClass}
                  </td>
                </tr>
                <tr>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#333",
                    }}
                  >
                    Credits Completed:
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#00004e",
                    }}
                  >
                    {currentTotals.totalCredits}
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#333",
                    }}
                  >
                    Credits Remaining:
                  </td>
                  <td
                    style={{
                      padding: "8px",
                      fontWeight: "bold",
                      color: "#00004e",
                    }}
                  >
                    {remainingCredits}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Your Goal */}
          <div style={{ marginBottom: "30px" }}>
            <h2
              style={{
                color: "#00004e",
                fontSize: "20px",
                fontWeight: "bold",
                borderBottom: "2px solid #ffb606",
                paddingBottom: "8px",
              }}
            >
              🎯 YOUR GRADUATION GOAL
            </h2>
            <p style={{ fontWeight: "bold", color: "#333", fontSize: "16px" }}>
              You want to graduate with:{" "}
              <span style={{ color: "#00004e", fontSize: "20px" }}>
                {targetClass}
              </span>
            </p>
            <p style={{ fontWeight: "bold", color: "#333", fontSize: "16px" }}>
              Minimum CGPA needed:{" "}
              <span style={{ color: "#00004e", fontSize: "20px" }}>
                {format2(targetCGPAForClass)}
              </span>
            </p>

            {isTargetAttainable ? (
              <div
                style={{
                  backgroundColor: "#e6f7e6",
                  padding: "15px",
                  borderRadius: "8px",
                  marginTop: "10px",
                  border: "2px solid #00a000",
                }}
              >
                <p
                  style={{
                    fontWeight: "bold",
                    color: "#006400",
                    fontSize: "16px",
                    margin: "0",
                  }}
                >
                  ✅ Good news! This target is achievable.
                </p>
                <p
                  style={{
                    fontWeight: "bold",
                    color: "#333",
                    fontSize: "14px",
                    marginTop: "5px",
                  }}
                >
                  You need to maintain an average of{" "}
                  <span style={{ color: "#00004e", fontSize: "18px" }}>
                    {format2(graduationPlan.requiredGPA)} GPA
                  </span>{" "}
                  in your remaining {remainingCredits} credits.
                </p>
              </div>
            ) : (
              <div
                style={{
                  backgroundColor: "#ffe6e6",
                  padding: "15px",
                  borderRadius: "8px",
                  marginTop: "10px",
                  border: "2px solid #ff0000",
                }}
              >
                <p
                  style={{
                    fontWeight: "bold",
                    color: "#cc0000",
                    fontSize: "16px",
                    margin: "0",
                  }}
                >
                  ❌ This target is not attainable with your remaining credits.
                </p>
                <p
                  style={{
                    fontWeight: "bold",
                    color: "#333",
                    fontSize: "14px",
                    marginTop: "5px",
                  }}
                >
                  Even with straight A&apos;s, your maximum CGPA would be{" "}
                  {format2(maxPossibleCGPA)}.
                </p>
              </div>
            )}
          </div>

          {/* THIS SEMESTER PLAN */}
          {semesterPlan && suggestedGradeMix ? (
            <div
              style={{
                marginBottom: "30px",
                backgroundColor: "#fff9e6",
                padding: "20px",
                borderRadius: "10px",
                border: "3px solid #ffb606",
              }}
            >
              <h2
                style={{
                  color: "#00004e",
                  fontSize: "24px",
                  fontWeight: "bold",
                  marginTop: "0",
                  marginBottom: "15px",
                  textAlign: "center",
                }}
              >
                📚 YOUR PERSONALIZED STUDY PLAN FOR THIS SEMESTER
              </h2>

              <div style={{ textAlign: "center", marginBottom: "20px" }}>
                <p
                  style={{
                    fontSize: "18px",
                    fontWeight: "bold",
                    color: "#333",
                  }}
                >
                  To raise your CGPA from{" "}
                  <span style={{ color: "#00004e" }}>
                    {format2(currentCGPA)}
                  </span>{" "}
                  to{" "}
                  <span style={{ color: "#00004e" }}>
                    {format2(Number(targetCgpaAfterSemester))}
                  </span>
                </p>
                <p
                  style={{
                    fontSize: "22px",
                    fontWeight: "bold",
                    color: "#00004e",
                    backgroundColor: "#ffb606",
                    display: "inline-block",
                    padding: "10px 20px",
                    borderRadius: "50px",
                  }}
                >
                  You Need: {format2(semesterPlan.requiredGPA)} GPA This
                  Semester
                </p>
              </div>

              <p
                style={{
                  fontWeight: "bold",
                  color: "#333",
                  fontSize: "16px",
                  marginBottom: "15px",
                }}
              >
                Here are the exact grades you should aim for in each course:
              </p>

              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  backgroundColor: "white",
                  borderRadius: "8px",
                  overflow: "hidden",
                  border: "2px solid #00004e",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#00004e" }}>
                    <th
                      style={{
                        padding: "12px",
                        textAlign: "left",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "14px",
                      }}
                    >
                      COURSE
                    </th>
                    <th
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "14px",
                      }}
                    >
                      CREDITS
                    </th>
                    <th
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "14px",
                      }}
                    >
                      TARGET GRADE
                    </th>
                    <th
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        color: "white",
                        fontWeight: "bold",
                        fontSize: "14px",
                      }}
                    >
                      QUALITY POINTS
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {suggestedGradeMix.map((course, index) => (
                    <tr
                      key={course.id}
                      style={{
                        backgroundColor: index % 2 === 0 ? "#f9f9f9" : "white",
                        borderBottom: "1px solid #ddd",
                      }}
                    >
                      <td
                        style={{
                          padding: "12px",
                          fontWeight: "bold",
                          color: "#333",
                        }}
                      >
                        {course.title}
                      </td>
                      <td
                        style={{
                          padding: "12px",
                          textAlign: "center",
                          fontWeight: "bold",
                          color: "#333",
                        }}
                      >
                        {course.credits}
                      </td>
                      <td style={{ padding: "12px", textAlign: "center" }}>
                        <span
                          style={{
                            fontWeight: "bold",
                            fontSize: "16px",
                            color: "white",
                            backgroundColor:
                              course.grade === "A"
                                ? "#059669"
                                : course.grade === "B+"
                                  ? "#2563eb"
                                  : course.grade === "B"
                                    ? "#3b82f6"
                                    : course.grade === "B-"
                                      ? "#60a5fa"
                                      : course.grade === "C+"
                                        ? "#d97706"
                                        : course.grade === "C"
                                          ? "#f59e0b"
                                          : course.grade === "C-"
                                            ? "#fbbf24"
                                            : course.grade === "D"
                                              ? "#f97316"
                                              : "#6b7280",
                            padding: "5px 15px",
                            borderRadius: "20px",
                            display: "inline-block",
                          }}
                        >
                          {course.grade}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "12px",
                          textAlign: "center",
                          fontWeight: "bold",
                          color: "#00004e",
                          fontSize: "16px",
                        }}
                      >
                        {format2(course.qp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: "#ffb606" }}>
                    <td
                      colSpan={2}
                      style={{
                        padding: "12px",
                        fontWeight: "bold",
                        color: "#00004e",
                        textAlign: "right",
                      }}
                    >
                      TOTAL:
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        fontWeight: "bold",
                        color: "#00004e",
                      }}
                    >
                      {suggestedGradeMix.length} Courses
                    </td>
                    <td
                      style={{
                        padding: "12px",
                        textAlign: "center",
                        fontWeight: "bold",
                        color: "#00004e",
                      }}
                    >
                      {format2(
                        suggestedGradeMix.reduce((sum, c) => sum + c.qp, 0),
                      )}{" "}
                      QP
                    </td>
                  </tr>
                </tfoot>
              </table>

              <div
                style={{
                  marginTop: "20px",
                  backgroundColor: "#00004e",
                  padding: "15px",
                  borderRadius: "8px",
                  textAlign: "center",
                }}
              >
                <p
                  style={{
                    color: "white",
                    fontWeight: "bold",
                    fontSize: "18px",
                    margin: "0",
                  }}
                >
                  If you achieve these grades, your semester GPA will be:{" "}
                  {format2(semesterPlan.requiredGPA)}
                </p>
                <p
                  style={{
                    color: "#ffb606",
                    fontWeight: "bold",
                    fontSize: "16px",
                    marginTop: "5px",
                  }}
                >
                  And your CGPA will become:{" "}
                  {format2(Number(targetCgpaAfterSemester))}
                </p>
              </div>
            </div>
          ) : null}

          {/* Study Tips */}
          <div
            style={{
              marginTop: "30px",
              backgroundColor: "#e6f3ff",
              padding: "15px",
              borderRadius: "8px",
              border: "2px solid #00004e",
            }}
          >
            <h3
              style={{
                color: "#00004e",
                fontSize: "18px",
                fontWeight: "bold",
                marginTop: "0",
              }}
            >
              📝 TIPS TO ACHIEVE THESE GRADES
            </h3>
            <ul style={{ paddingLeft: "20px" }}>
              <li
                style={{
                  marginBottom: "8px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                • Attend all lectures - 70% attendance is mandatory
              </li>
              <li
                style={{
                  marginBottom: "8px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                • Submit all assignments on time - they contribute significantly
              </li>
              <li
                style={{
                  marginBottom: "8px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                • Form study groups for difficult courses
              </li>
              <li
                style={{
                  marginBottom: "8px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                • Start revision at least 2 weeks before exams
              </li>
              <li
                style={{
                  marginBottom: "8px",
                  fontWeight: "bold",
                  color: "#333",
                }}
              >
                • Focus more on high-credit courses - they impact your CGPA more
              </li>
            </ul>
          </div>

          {/* Footer */}
          <div
            style={{
              marginTop: "40px",
              textAlign: "center",
              borderTop: "2px solid #ffb606",
              paddingTop: "15px",
            }}
          >
            <p style={{ color: "#333", fontWeight: "bold", fontSize: "12px" }}>
              This plan was generated by the UPSA Academic Planner. All
              calculations are estimates based on your academic data.
            </p>
            <p
              style={{
                color: "#00004e",
                fontWeight: "bold",
                fontSize: "12px",
                marginTop: "5px",
              }}
            >
              Study smart, stay consistent, and you WILL achieve your goals!
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
