import { STATUS_INFO } from "../config.js";
import {
  institutionExams,
  institutionStudents,
  institutionTeachers,
  isOnboardingDismissed,
  optionLinks,
  state,
  subjectById,
} from "../state.js";
import {
  createEl,
  createIcon,
  emptyState,
  firstName,
  focusField,
  formatDate,
  listRow,
  plural,
  setText,
} from "../ui.js";
import { showTab } from "../navigation.js";

function buildOnboardingSteps() {
  const teachers = institutionTeachers();
  const otherTeachers = teachers.filter(
    (teacher) => teacher.id !== state.currentUser.id
  );
  const students = institutionStudents();
  const exams = institutionExams();

  const teacherDone =
    state.currentUser.type === "teacher"
      ? otherTeachers.length > 0
      : teachers.length > 0;

  return [
    {
      id: "option",
      title: "Créer une filière",
      description: "Une filière regroupe les matières et leurs coefficients.",
      done: state.options.length > 0,
      tab: "options",
      focus: "optionName",
      cta: "Créer une filière",
    },
    {
      id: "subjects",
      title: "Ajouter les matières",
      description:
        state.subjects.length === 0
          ? "Créez vos matières, puis associez-les à une filière avec leur coefficient."
          : "Associez les matières à la filière avec leur coefficient.",
      done: state.optionSubjects.length > 0,
      tab: state.subjects.length === 0 ? "subjects" : "options",
      focus: state.subjects.length === 0 ? "subjectName" : "optionSubjectSelect",
      cta: state.subjects.length === 0 ? "Créer une matière" : "Associer une matière",
    },
    {
      id: "teacher",
      title: "Inviter un enseignant",
      description: "Votre équipe pourra créer et corriger les examens.",
      done: teacherDone,
      tab: "team",
      focus: "teacherName",
      cta: "Inviter un enseignant",
    },
    {
      id: "student",
      title: "Inscrire un étudiant",
      description: "Rattachez chaque étudiant à sa filière.",
      done: students.length > 0,
      tab: "students",
      focus: "studentName",
      cta: "Inscrire un étudiant",
    },
    {
      id: "exam",
      title: "Créer un examen",
      description: "Ajoutez le sujet, le barème et les consignes de correction.",
      done: exams.length > 0,
      tab: "exams",
      focus: "examTitle",
      cta: "Créer un examen",
    },
  ];
}

function renderOnboarding() {
  const steps = buildOnboardingSteps();
  const completed = steps.filter((step) => step.done).length;
  const total = steps.length;
  const dismissed = isOnboardingDismissed();

  const panel = document.getElementById("onboardingPanel");
  const collapsed = document.getElementById("onboardingCollapsed");
  const title = document.getElementById("onboardingTitle");
  const subtitle = document.getElementById("onboardingSub");
  const progressText = document.getElementById("onboardingProgressText");
  const progress = document.getElementById("onboardingProgress");
  const progressBar = document.getElementById("onboardingProgressBar");
  const footer = document.getElementById("onboardingFooter");
  const list = document.getElementById("onboardingSteps");

  if (progressText) progressText.textContent = `${completed} / ${total}`;
  if (progressBar) progressBar.style.width = `${(completed / total) * 100}%`;
  if (progress) progress.setAttribute("aria-valuenow", String(completed));

  if (panel) panel.hidden = dismissed;
  if (collapsed) collapsed.hidden = !dismissed;

  if (title) {
    title.textContent =
      completed === total
        ? "Votre établissement est prêt"
        : "Configurez votre établissement";
  }
  if (subtitle) {
    subtitle.textContent =
      completed === total
        ? "Toutes les étapes sont complétées. Vous pouvez créer vos examens."
        : "Cinq étapes pour lancer votre première correction.";
  }
  if (footer) footer.hidden = completed === total;

  if (collapsed) {
    setText(
      "collapsedOnboardingTitle",
      completed === total ? "Mise en route terminée" : "Mise en route en pause"
    );
    setText(
      "collapsedOnboardingText",
      completed === total
        ? "Toutes les étapes sont complétées."
        : `${completed} / ${total} étapes complétées.`
    );
  }

  if (!list) return;
  list.innerHTML = "";

  const currentIndex = steps.findIndex((step) => !step.done);

  steps.forEach((step, index) => {
    const item = createEl("li", "onboarding-step");
    if (step.done) item.classList.add("is-done");
    if (!step.done && index === currentIndex) item.classList.add("is-current");

    const marker = createEl("span", "step-marker");
    if (step.done) {
      marker.appendChild(createIcon("check"));
    } else {
      marker.textContent = String(index + 1);
    }

    const copy = createEl("div", "step-copy");
    copy.append(
      createEl("strong", "", step.title),
      createEl("p", "", step.description)
    );

    const button = createEl(
      "button",
      step.done || index !== currentIndex
        ? "btn btn-ghost btn-sm"
        : "btn btn-secondary btn-sm",
      step.done ? "Voir" : index === currentIndex ? step.cta : "Ouvrir"
    );
    button.type = "button";
    button.dataset.stepAction = step.tab;
    button.dataset.stepFocus = step.focus;

    item.append(marker, copy, button);
    list.appendChild(item);
  });
}

function renderStats() {
  setText("statOptions", String(state.options.length));
  setText("statSubjects", String(state.subjects.length));
  setText("statExams", String(institutionExams().length));
  setText("statTeachers", String(institutionTeachers().length));
  setText("statStudents", String(institutionStudents().length));
}

function renderRecentOptions() {
  const container = document.getElementById("recentOptions");
  if (!container) return;
  container.innerHTML = "";
  const recent = state.options.slice(0, 3);
  if (!recent.length) {
    container.appendChild(
      emptyState({
        icon: "layers",
        title: "Aucune filière",
        text: "Votre première filière apparaîtra ici.",
        actionLabel: "Créer une filière",
        onAction: () => {
          showTab("options");
          focusField("optionName");
        },
      })
    );
    return;
  }
  recent.forEach((option) => {
    const links = optionLinks(option.id);
    container.appendChild(
      listRow({
        icon: "layers",
        title: option.name,
        meta: plural(links.length, "matière", "matières"),
        badge: { label: option.code, className: "badge-primary" },
      })
    );
  });
}

function renderRecentExams() {
  const container = document.getElementById("recentExams");
  if (!container) return;
  container.innerHTML = "";
  const recent = institutionExams().slice(0, 3);
  if (!recent.length) {
    container.appendChild(
      emptyState({
        icon: "clipboard",
        title: "Aucun examen",
        text: "Vos examens récents apparaîtront ici.",
        actionLabel: "Créer un examen",
        onAction: () => {
          showTab("exams");
          focusField("examTitle");
        },
      })
    );
    return;
  }
  recent.forEach((exam) => {
    const subject = subjectById(exam.subject_id);
    const status = STATUS_INFO[exam.status] || STATUS_INFO.DRAFT;
    container.appendChild(
      listRow({
        icon: "clipboard",
        title: exam.title,
        meta: `${subject ? subject.name : "Matière"} · ${formatDate(exam.date)}`,
        badge: { label: status.label, className: status.className },
      })
    );
  });
}

function renderOverview() {
  if (!state.currentUser) return;
  const steps = buildOnboardingSteps();
  const completed = steps.filter((step) => step.done).length;
  const remaining = steps.length - completed;
  const dismissed = isOnboardingDismissed();

  setText("heroGreeting", `Bonjour, ${firstName(state.currentUser.full_name)}.`);

  const title = document.getElementById("heroTitle");
  const text = document.getElementById("heroText");
  const primary = document.getElementById("heroPrimaryBtn");
  const secondary = document.getElementById("heroSecondaryBtn");

  if (completed === steps.length) {
    if (title) title.textContent = "Votre établissement est prêt.";
    if (text) {
      text.textContent =
        "Toutes les étapes sont complétées. Créez un examen ou consultez vos filières.";
    }
    if (primary) primary.textContent = "Créer un examen";
  } else if (dismissed) {
    if (title) title.textContent = "Reprenez votre mise en route.";
    if (text) {
      text.textContent = `Encore ${plural(
        remaining,
        "étape",
        "étapes"
      )} pour lancer votre première correction.`;
    }
    if (primary) primary.textContent = "Reprendre la mise en route";
  } else {
    if (title) title.textContent = "Votre établissement, prêt à corriger.";
    if (text) {
      text.textContent = `Encore ${plural(
        remaining,
        "étape",
        "étapes"
      )} pour lancer votre première correction.`;
    }
    if (primary) primary.textContent = "Continuer la configuration";
  }
  if (secondary) secondary.textContent = "Voir les filières";

  renderOnboarding();
  renderStats();
  renderRecentOptions();
  renderRecentExams();
}

export { buildOnboardingSteps, renderOverview };
