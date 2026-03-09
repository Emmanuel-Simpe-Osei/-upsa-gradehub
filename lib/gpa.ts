// lib/gpa.ts
import type { GradeLetter } from "./appData";

export type CourseLike = {
  credits: number;
  grade: GradeLetter;
};

export type ClassTarget =
  | "First Class"
  | "Second Class Upper"
  | "Second Class Lower"
  | "Third Class"
  | "Pass";

/**
 * UPSA GPA uses per-credit grade points.
 * Example:
 * A in a 3-credit course = 4.0 × 3 = 12.0 Q.P
 */
export const pointPerCredit: Record<GradeLetter, number> = {
  A: 4.0,
  "B+": 3.5,
  B: 3.0,
  "B-": 2.5,
  "C+": 2.0,
  C: 1.5,
  "C-": 1.0,
  D: 0.5,
  F: 0.0,
  X: 0.0,
  Z: 0.0,
};

export function calcTotals(courses: CourseLike[]) {
  const totalCredits = courses.reduce(
    (sum, course) => sum + (Number(course.credits) || 0),
    0,
  );

  const totalQP = courses.reduce((sum, course) => {
    const credits = Number(course.credits) || 0;
    const gp = pointPerCredit[course.grade] ?? 0;
    return sum + credits * gp;
  }, 0);

  const gpa = totalCredits > 0 ? totalQP / totalCredits : 0;

  return { totalCredits, totalQP, gpa };
}

export function format2(n: number) {
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}

/**
 * Degree classification by CGPA (UPSA current classification)
 */
export function classifyCGPA(cgpa: number) {
  if (cgpa >= 3.6) return "First Class";
  if (cgpa >= 3.0) return "Second Class Upper";
  if (cgpa >= 2.5) return "Second Class Lower";
  if (cgpa >= 2.0) return "Third Class";
  if (cgpa >= 1.0) return "Pass";
  return "Fail";
}

export function distanceToNextClass(cgpa: number) {
  if (cgpa >= 3.6) return 0;
  if (cgpa >= 3.0) return 3.6 - cgpa;
  if (cgpa >= 2.5) return 3.0 - cgpa;
  if (cgpa >= 2.0) return 2.5 - cgpa;
  if (cgpa >= 1.0) return 2.0 - cgpa;
  return 1.0 - cgpa;
}

export function hasResitGrades(courses: CourseLike[]) {
  return courses.some(
    (course) =>
      course.grade === "D" ||
      course.grade === "F" ||
      course.grade === "X" ||
      course.grade === "Z",
  );
}

export function getTargetClassPoint(target: ClassTarget) {
  switch (target) {
    case "First Class":
      return 3.6;
    case "Second Class Upper":
      return 3.0;
    case "Second Class Lower":
      return 2.5;
    case "Third Class":
      return 2.0;
    case "Pass":
      return 1.0;
    default:
      return 0;
  }
}

export function requiredGpaForTarget(params: {
  currentCGPA: number;
  completedCredits: number;
  totalGraduationCredits: number;
  targetCGPA: number;
}) {
  const { currentCGPA, completedCredits, totalGraduationCredits, targetCGPA } =
    params;

  const remainingCredits = totalGraduationCredits - completedCredits;

  if (remainingCredits <= 0) {
    return {
      remainingCredits: 0,
      requiredGPA: 0,
      possible: currentCGPA >= targetCGPA,
    };
  }

  const currentTotalQP = currentCGPA * completedCredits;
  const targetTotalQP = targetCGPA * totalGraduationCredits;
  const neededQP = targetTotalQP - currentTotalQP;
  const requiredGPA = neededQP / remainingCredits;

  return {
    remainingCredits,
    requiredGPA,
    possible: requiredGPA <= 4.0,
  };
}
