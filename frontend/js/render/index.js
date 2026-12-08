import { renderProfile } from "./profile.js";
import {
  createExamFromOption,
  openOption,
  renderOptionDetail,
  renderOptions,
} from "./options.js";
import { renderSubjects } from "./subjects.js";
import { renderExamSelects, renderExams } from "./exams.js";
import {
  renderStudentOptionSelect,
  renderStudents,
  renderTeachers,
} from "./team.js";
import { buildOnboardingSteps, renderOverview } from "./overview.js";
import { renderResults } from "./results.js";
import { renderStudentSpace } from "./student.js";

export function renderAll() {
  renderProfile();
  renderOptions();
  renderSubjects();
  renderOptionDetail();
  renderExamSelects();
  renderExams();
  renderTeachers();
  renderStudents();
  renderStudentOptionSelect();
  renderOverview();
  renderResults();
  renderStudentSpace();
}

export { buildOnboardingSteps, createExamFromOption, openOption };
