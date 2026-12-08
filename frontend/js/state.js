import { api } from "./api.js";
import { defaultPeriod } from "./config.js";

export const state = {
  currentUser: null,
  institution: null,
  options: [],
  subjects: [],
  optionSubjects: [],
  exams: [],
  teachers: [],
  students: [],
  submissions: [],
  examGrades: [],
  correctionGuides: [],
  questions: [],
  subjectAverages: [],
  optionAverages: [],
  selectedOptionId: null,
  selectedExamId: null,
  selectedPeriod: readStoredPeriod(),
  editingExamId: null,
};

function readStoredPeriod() {
  try {
    return localStorage.getItem("educorrect-period") || defaultPeriod();
  } catch (e) {
    return defaultPeriod();
  }
}

export function storePeriod(period) {
  state.selectedPeriod = period;
  try {
    localStorage.setItem("educorrect-period", period);
  } catch (e) {
    // Storage unavailable.
  }
}

export function currentStudent() {
  if (!state.currentUser || state.currentUser.type !== "student") return null;
  return state.students.find((student) => student.id === state.currentUser.id) || null;
}

export function isAdmin() {
  return state.currentUser?.type === "admin";
}

export function isTeacher() {
  return state.currentUser?.type === "teacher";
}

export function isStudent() {
  return state.currentUser?.type === "student";
}

export function institutionTeachers() {
  if (!state.currentUser) return [];
  return state.teachers.filter(
    (teacher) => teacher.institution_id === state.currentUser.institution_id
  );
}

export function institutionStudents() {
  if (!state.currentUser) return [];
  return state.students.filter(
    (student) => student.institution_id === state.currentUser.institution_id
  );
}

export function institutionExams() {
  if (!state.currentUser) return [];
  return state.exams
    .filter((exam) => exam.institution_id === state.currentUser.institution_id)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

export function subjectById(id) {
  return state.subjects.find((subject) => subject.id === id) || null;
}

export function teacherById(id) {
  return state.teachers.find((teacher) => teacher.id === id) || null;
}

export function studentById(id) {
  return state.students.find((student) => student.id === id) || null;
}

export function optionById(id) {
  return state.options.find((option) => option.id === id) || null;
}

export function optionLinks(optionId) {
  return state.optionSubjects.filter((link) => link.option_id === optionId);
}

export function optionExams(optionId) {
  const subjectIds = optionLinks(optionId).map((link) => link.subject_id);
  return institutionExams().filter((exam) => subjectIds.includes(exam.subject_id));
}

export async function loadInstitution() {
  if (!state.currentUser) return;
  try {
    state.institution = await api(`/institutions/${state.currentUser.institution_id}`);
  } catch (error) {
    console.error(error);
    state.institution = {
      id: state.currentUser.institution_id,
      name: "Établissement",
      logo_url: null,
    };
  }
}

const DATA_ENDPOINTS = [
  ["options", "/options/"],
  ["subjects", "/subjects/"],
  ["optionSubjects", "/option-subjects/"],
  ["exams", "/exams/"],
  ["teachers", "/teachers/"],
  ["students", "/students/"],
  ["submissions", "/submissions/"],
  ["examGrades", "/exam-grades/"],
  ["correctionGuides", "/correction-guides/"],
  ["questions", "/questions/"],
  ["subjectAverages", "/subject-averages/"],
  ["optionAverages", "/option-averages/"],
];

const AVERAGE_ENDPOINTS = [
  ["subjectAverages", "/subject-averages/"],
  ["optionAverages", "/option-averages/"],
];

async function loadEndpoints(endpoints) {
  const results = await Promise.allSettled(
    endpoints.map(([, path]) => api(path))
  );
  let failures = 0;
  results.forEach((result, index) => {
    const [key] = endpoints[index];
    if (result.status === "fulfilled") {
      state[key] = result.value || [];
    } else {
      failures += 1;
      console.error(result.reason);
    }
  });
  return { failures };
}

export async function loadAllData() {
  return loadEndpoints(DATA_ENDPOINTS);
}

export async function loadAverages() {
  return loadEndpoints(AVERAGE_ENDPOINTS);
}

export function onboardingKey() {
  if (!state.currentUser) return null;
  return `onboarding_dismissed_${state.currentUser.institution_id}`;
}

export function isOnboardingDismissed() {
  const key = onboardingKey();
  if (!key) return false;
  try {
    return localStorage.getItem(key) === "1";
  } catch (e) {
    return false;
  }
}

export function setOnboardingDismissed(dismissed) {
  const key = onboardingKey();
  if (!key) return;
  try {
    if (dismissed) {
      localStorage.setItem(key, "1");
    } else {
      localStorage.removeItem(key);
    }
  } catch (e) {
    // Storage unavailable.
  }
}
