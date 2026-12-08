import { api, parseError } from "../api.js";
import {
  currentStudent,
  institutionExams,
  optionById,
  optionLinks,
  state,
  subjectById,
} from "../state.js";
import {
  emptyState,
  firstName,
  formatCoefficient,
  formatDate,
  formatMarks,
  listRow,
  notify,
  plural,
  setBusy,
  setText,
} from "../ui.js";

const SUBMISSION_STATUS = {
  UPLOADED: { label: "Déposée", className: "badge-info" },
  PROCESSING: { label: "En correction", className: "badge-warning" },
  GRADED: { label: "Corrigée", className: "badge-success" },
  FAILED: { label: "Erreur", className: "badge-danger" },
};

function studentExams(student) {
  if (!student) return [];
  const subjectIds = optionLinks(student.option_id).map((link) => link.subject_id);
  return institutionExams().filter(
    (exam) => exam.status === "PUBLISHED" && subjectIds.includes(exam.subject_id)
  );
}

function mySubmissions(student) {
  if (!student) return [];
  return state.submissions
    .filter((submission) => submission.student_id === student.id)
    .sort((a, b) => {
      const examA = state.exams.find((exam) => exam.id === a.exam_id);
      const examB = state.exams.find((exam) => exam.id === b.exam_id);
      return String(examB?.date || "").localeCompare(String(examA?.date || ""));
    });
}

function gradeFor(submission) {
  return state.examGrades.find((grade) => grade.submission_id === submission.id);
}

function renderStudentStats(student, submissions) {
  const validated = submissions.filter((submission) => {
    const grade = gradeFor(submission);
    return grade?.status === "VALIDATED";
  }).length;
  const optionAverages = student
    ? state.optionAverages.filter((average) => average.student_id === student.id)
    : [];
  const latest = [...optionAverages].sort((a, b) =>
    String(a.period).localeCompare(String(b.period))
  ).at(-1);

  setText("studentSubmissionCount", String(submissions.length));
  setText("studentValidatedCount", String(validated));
  setText(
    "studentAverage",
    latest ? `${formatCoefficient(latest.average)} / 20` : "—"
  );
}

function fillExamSelect(student, submissions) {
  const select = document.getElementById("studentExam");
  if (!select) return;
  const hint = document.getElementById("studentExamHint");
  const submit = document.getElementById("studentSubmitBtn");
  const exams = studentExams(student);
  const previous = select.value;

  select.innerHTML = "";
  if (!student) {
    select.add(new Option("Profil étudiant indisponible", ""));
    select.disabled = true;
    if (submit) submit.disabled = true;
    if (hint) {
      hint.hidden = false;
      hint.textContent =
        "Votre profil étudiant est introuvable. Contactez votre établissement.";
    }
    return;
  }

  if (!exams.length) {
    select.add(new Option("Aucun examen publié", ""));
    select.disabled = true;
    if (submit) submit.disabled = true;
    if (hint) {
      hint.hidden = false;
      hint.textContent =
        "Aucun examen publié n'est disponible pour les matières de votre filière.";
    }
    return;
  }

  select.add(new Option("Sélectionner un examen", ""));
  let available = 0;
  exams.forEach((exam) => {
    const subject = subjectById(exam.subject_id);
    const count = submissions.filter((submission) => submission.exam_id === exam.id).length;
    const suffix = count ? " · copie déjà déposée" : "";
    const option = new Option(
      `${exam.title} · ${subject ? subject.name : "Matière"} · ${formatDate(
        exam.date
      )}${suffix}`,
      exam.id
    );
    option.disabled = count > 0;
    if (!count) available += 1;
    select.add(option);
  });

  if (!available) {
    select.add(new Option("Toutes les copies ont été déposées", ""));
    select.disabled = true;
    if (submit) submit.disabled = true;
    if (hint) {
      hint.hidden = false;
      hint.textContent =
        "Vous avez déjà déposé une copie pour chaque examen publié de votre filière.";
    }
    return;
  }

  select.disabled = false;
  if (submit) submit.disabled = false;
  if (hint) hint.hidden = true;

  const previousOption = Array.from(select.options).find(
    (option) => option.value === previous
  );
  if (previous && previousOption && !previousOption.disabled) {
    select.value = previous;
  }
}

function renderStudentCopies(student, submissions) {
  const container = document.getElementById("studentSubmissionList");
  const badge = document.getElementById("studentCopiesBadge");
  if (badge) badge.textContent = String(submissions.length);
  if (!container) return;
  container.innerHTML = "";

  if (!submissions.length) {
    container.appendChild(
      emptyState({
        icon: "upload",
        title: "Aucune copie déposée",
        text: "Choisissez un examen publié et déposez votre copie pour lancer la correction.",
      })
    );
    return;
  }

  submissions.forEach((submission) => {
    const exam = state.exams.find((item) => item.id === submission.exam_id);
    const subject = exam ? subjectById(exam.subject_id) : null;
    const grade = gradeFor(submission);
    const status = SUBMISSION_STATUS[submission.status] || SUBMISSION_STATUS.UPLOADED;
    const validated = grade?.status === "VALIDATED";

    if (validated) {
      container.appendChild(
        listRow({
          icon: "check-circle",
          title: exam ? exam.title : "Examen",
          meta: `${subject ? subject.name : "Matière"} · ${formatDate(exam?.date)}`,
          badge: {
            label: `${formatCoefficient(grade.score)} / ${formatMarks(exam?.total_marks)}`,
            className: "badge-success",
          },
        })
      );
    } else {
      const rejected = grade?.status === "REJECTED";
      const metaSuffix = rejected
        ? "Correction rejetée — en attente d'une nouvelle correction"
        : grade
          ? "En attente de validation"
          : "En attente de correction";
      container.appendChild(
        listRow({
          icon: "file",
          title: exam ? exam.title : "Examen",
          meta: `${subject ? subject.name : "Matière"} · ${formatDate(
            exam?.date
          )} · ${metaSuffix}`,
          badge: rejected
            ? { label: "Rejetée", className: "badge-danger" }
            : { label: status.label, className: status.className },
        })
      );
    }
  });
}

function renderStudentResults(student) {
  const subjectContainer = document.getElementById("studentSubjectResults");
  const optionContainer = document.getElementById("studentOptionResults");
  if (!subjectContainer || !optionContainer) return;

  const subjectAverages = student
    ? [...state.subjectAverages]
        .filter((average) => average.student_id === student.id)
        .sort((a, b) => {
          const subjectA = subjectById(a.subject_id)?.name || "";
          const subjectB = subjectById(b.subject_id)?.name || "";
          return subjectA.localeCompare(subjectB, "fr");
        })
    : [];
  const optionAverages = student
    ? state.optionAverages.filter((average) => average.student_id === student.id)
    : [];

  subjectContainer.innerHTML = "";
  if (!subjectAverages.length) {
    subjectContainer.appendChild(
      emptyState({
        icon: "book",
        title: "Aucune moyenne disponible",
        text: "Vos moyennes apparaîtront après validation de vos notes par un enseignant.",
      })
    );
  } else {
    subjectAverages.forEach((average) => {
      const subject = subjectById(average.subject_id);
      subjectContainer.appendChild(
        listRow({
          icon: "book",
          title: subject ? subject.name : "Matière inconnue",
          meta: `Période ${average.period}`,
          badge: {
            label: `${formatCoefficient(average.average)} / 20`,
            className: "badge-primary",
          },
        })
      );
    });
  }

  optionContainer.innerHTML = "";
  if (!optionAverages.length) {
    optionContainer.appendChild(
      emptyState({
        icon: "award",
        title: "Aucune moyenne de filière",
        text: "La moyenne pondérée de votre filière sera publiée par votre établissement.",
      })
    );
  } else {
    optionAverages.forEach((average) => {
      const option = optionById(average.option_id);
      optionContainer.appendChild(
        listRow({
          icon: "award",
          title: option ? option.name : "Filière inconnue",
          meta: `Période ${average.period}`,
          badge: {
            label: `${formatCoefficient(average.average)} / 20`,
            className: "badge-success",
          },
        })
      );
    });
  }
}

function bindStudentForm() {
  const form = document.getElementById("studentSubmissionForm");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const student = currentStudent();
    if (!student) {
      notify("Votre profil étudiant est introuvable.", "error");
      return;
    }

    const examId = document.getElementById("studentExam")?.value;
    const fileInput = document.getElementById("studentSubmissionFile");
    const file = fileInput?.files?.[0];
    const button = document.getElementById("studentSubmitBtn");

    if (!examId) {
      notify("Sélectionnez un examen.", "error");
      document.getElementById("studentExam")?.focus();
      return;
    }
    if (!file) {
      notify("Ajoutez le fichier de votre copie.", "error");
      fileInput?.focus();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Votre copie ne doit pas dépasser 10 Mo.", "error");
      fileInput?.focus();
      return;
    }

    setBusy(button, true);
    try {
      const body = new FormData();
      body.append("file", file);
      const uploaded = await api("/files/upload", { method: "POST", body });

      await api("/submissions/", {
        method: "POST",
        body: JSON.stringify({
          document_uri: uploaded.url,
          exam_id: examId,
          student_id: student.id,
          status: "UPLOADED",
        }),
      });

      form.reset();
      notify("Votre copie a bien été déposée.", "success");
      window.dispatchEvent(new CustomEvent("educorrect:refresh"));
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function renderStudentSpace() {
  if (!document.getElementById("tab-student")) return;
  const student = currentStudent();
  const submissions = mySubmissions(student);

  if (state.currentUser) {
    setText(
      "studentGreeting",
      `Bonjour, ${firstName(state.currentUser.full_name)}.`
    );
  }

  renderStudentStats(student, submissions);
  fillExamSelect(student, submissions);
  renderStudentCopies(student, submissions);
  renderStudentResults(student);
  bindStudentForm();

  if (!student) {
    const container = document.getElementById("studentSubmissionList");
    if (container) {
      container.innerHTML = "";
      container.appendChild(
        emptyState({
          icon: "alert-circle",
          title: "Profil étudiant introuvable",
          text: "Votre compte n'est pas rattaché à une fiche étudiant. Contactez votre établissement.",
        })
      );
    }
  } else if (!submissions.length) {
    // The empty state already explains the next step.
    setText("studentCopiesBadge", plural(0, "copie", "copies"));
  }
}

export { renderStudentSpace };
