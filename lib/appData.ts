// lib/appData.ts
import { loadFromStorage, saveToStorage } from "./storage";

export type Semester = {
  id: string;
  academicYear: string;
  level: number;
  semester: 1 | 2;
  createdAt: number;
};

export type GradeLetter =
  | "A"
  | "B+"
  | "B"
  | "B-"
  | "C+"
  | "C"
  | "C-"
  | "D"
  | "F"
  | "X"
  | "Z";

export type Course = {
  id: string;
  title: string;
  credits: number;
  grade: GradeLetter;
  createdAt: number;
};

export type AppData = {
  semesters: Semester[];
  coursesBySemesterId: Record<string, Course[]>;
};

export const EMPTY_DATA: AppData = {
  semesters: [],
  coursesBySemesterId: {},
};

export function getAppData(): AppData {
  return loadFromStorage<AppData>(EMPTY_DATA);
}

export function setAppData(next: AppData) {
  saveToStorage<AppData>(next);
}