import { STATUS_INFO } from "../config.js";
import {
  institutionExams,
  institutionStudents,
  institutionTeachers,
  optionLinks,
  state,
  studentById,
  subjectById,
  teacherById,
} from "../state.js";
import { api, parseError } from "../api.js";
import {
  createEl,
  createIcon,
  emptyState,
  focusField,
  formatDate,
  formatCoefficient,
  formatMarks,
  notify,
  plural,
  setBusy,
} from "../ui.js";

const SUBMISSION_STATUS = {
  UPLOADED: { label: "À traiter", className: "badge-info" },
  PROCESSING: { label: "En traitement", className: "badge-warning" },
  GRADED: { label: "Notée", className: "badge-success" },
  FAILED: { label: "Erreur", className: "badge-danger" },
};

const GRADE_STATUS = {
  AI_PROPOSED: { label: "Proposition IA", className: "badge-warning" },
  UNDER_REVIEW: { label: "À vérifier", className: "badge-info" },
  VALIDATED: { label: "Validée", className: "badge-success" },
  REJECTED: { label: "Rejetée", className: "badge-danger" },
};

function selectedExam() {
  return institutionExams().find((exam) => exam.id === state.selectedExamId) || null;
}

function examGuide(exam) {
  if (!exam) return null;
  return (
    state.correctionGuides.find((guide) => guide.id === exam.correction_guide_id) ||
    null
  );
}

function examPayload(exam, overrides = {}) {
  return {
    title: exam.title,
    date: exam.date,
    total_marks: exam.total_marks,
    question_file: exam.question_file || null,
    status: exam.status,
    institution_id: exam.institution_id,
    teacher_id: exam.teacher_id || null,
    subject_id: exam.subject_id,
    correction_guide_id: exam.correction_guide_id,
    ...overrides,
  };
}

function scheduleRefresh(delay = 900) {
  window.setTimeout(() => {
    window.dispatchEvent(new CustomEvent("educorrect:refresh"));
  }, delay);
}

function renderExamSelects() {
  const teacherSelect = document.getElementById("examTeacher");
  if (teacherSelect) {
    const allTeachers = institutionTeachers();
    const teachers =
      state.currentUser?.type === "teacher"
        ? allTeachers.filter((teacher) => teacher.id === state.currentUser.id)
        : allTeachers;
    const previous = teacherSelect.value;
    const hint = document.getElementById("examTeacherHint");
    teacherSelect.innerHTML = "";
    teacherSelect.add(new Option("Choisir un enseignant", ""));

    teachers.forEach((teacher) => {
      const suffix = teacher.id === state.currentUser.id ? " (vous)" : "";
      teacherSelect.add(new Option(`${teacher.full_name}${suffix}`, teacher.id));
    });

    let next = previous && teachers.some((teacher) => teacher.id === previous)
      ? previous
      : "";
    if (!next && state.currentUser.type === "teacher") {
      next = teachers.some((teacher) => teacher.id === state.currentUser.id)
        ? state.currentUser.id
        : "";
    }
    if (!next && teachers.length) next = teachers[0].id;

    teacherSelect.value = next;
    teacherSelect.disabled = !teachers.length;
    if (hint) {
      hint.hidden = teachers.length > 0;
      hint.textContent =
        state.currentUser.type === "teacher"
          ? "Votre compte enseignant crée des examens en son nom."
          : "Invitez un enseignant depuis l'onglet Équipe.";
    }
  }

  const optionSelect = document.getElementById("examOption");
  const subjectSelect = document.getElementById("examSubject");
  const coefficientInput = document.getElementById("examCoefficient");
  const optionHint = document.getElementById("examOptionHint");
  const subjectHint = document.getElementById("examSubjectHint");

  if (optionSelect) {
    const previous = optionSelect.value;
    optionSelect.innerHTML = "";
    optionSelect.add(new Option("Choisir une classe / filière", ""));
    state.options.forEach((option) => {
      optionSelect.add(new Option(`${option.name} (${option.code})`, option.id));
    });
    if (previous && state.options.some((option) => option.id === previous)) {
      optionSelect.value = previous;
    }
    optionSelect.disabled = !state.options.length;
    if (optionHint) optionHint.hidden = state.options.length > 0;
  }

  function updateSubjectsAndCoefficient() {
    if (!subjectSelect) return;
    const previous = subjectSelect.value;
    const optionId = optionSelect?.value || "";
    const links = optionId ? optionLinks(optionId) : [];
    const availableSubjects = links
      .map((link) => subjectById(link.subject_id))
      .filter(Boolean);

    subjectSelect.innerHTML = "";
    subjectSelect.add(new Option("Choisir une matière", ""));
    availableSubjects.forEach((subject) => {
      subjectSelect.add(new Option(`${subject.name} (${subject.code})`, subject.id));
    });
    if (previous && availableSubjects.some((subject) => subject.id === previous)) {
      subjectSelect.value = previous;
    }
    subjectSelect.disabled = !optionId || !availableSubjects.length;
    if (subjectHint) {
      subjectHint.hidden = Boolean(optionId) && availableSubjects.length > 0;
      subjectHint.textContent = optionId
        ? "Associez une matière à cette filière depuis l'onglet Filières."
        : "Sélectionnez d'abord une classe / filière.";
    }
    updateCoefficient();
  }

  function updateCoefficient() {
    if (!coefficientInput) return;
    const optionId = optionSelect?.value || "";
    const subjectId = subjectSelect?.value || "";
    if (!optionId || !subjectId) {
      coefficientInput.value = "Sélectionnez une matière";
      return;
    }
    const link = optionLinks(optionId).find((item) => item.subject_id === subjectId);
    coefficientInput.value = link
      ? formatCoefficient(link.coefficient)
      : "Coefficient indisponible";
  }

  if (optionSelect && optionSelect.dataset.bound !== "1") {
    optionSelect.dataset.bound = "1";
    optionSelect.addEventListener("change", updateSubjectsAndCoefficient);
  }
  if (subjectSelect && subjectSelect.dataset.bound !== "1") {
    subjectSelect.dataset.bound = "1";
    subjectSelect.addEventListener("change", updateCoefficient);
  }
  updateSubjectsAndCoefficient();
}

function renderExams() {
  const container = document.getElementById("examList");
  const count = document.getElementById("examCount");
  const exams = institutionExams();
  if (!container) return;

  if (!exams.length) {
    state.selectedExamId = null;
  } else if (
    !state.selectedExamId ||
    !exams.some((exam) => exam.id === state.selectedExamId)
  ) {
    state.selectedExamId = exams[0].id;
  }

  const searchInput = document.getElementById("examSearch");
  const statusFilter = document.getElementById("examStatusFilter");
  if (searchInput && searchInput.dataset.bound !== "1") {
    searchInput.dataset.bound = "1";
    searchInput.addEventListener("input", renderExams);
  }
  if (statusFilter && statusFilter.dataset.bound !== "1") {
    statusFilter.dataset.bound = "1";
    statusFilter.addEventListener("change", renderExams);
  }

  const query = searchInput?.value.trim().toLowerCase() || "";
  const filterStatus = statusFilter?.value || "";
  const visibleExams = exams.filter((exam) => {
    const subject = subjectById(exam.subject_id);
    const teacher = teacherById(exam.teacher_id);
    const haystack =
      `${exam.title} ${subject?.name || ""} ${subject?.code || ""} ${teacher?.full_name || ""}`
        .toLowerCase();
    return (
      (!query || haystack.includes(query)) &&
      (!filterStatus || exam.status === filterStatus)
    );
  });

  if (count) count.textContent = String(exams.length);
  container.innerHTML = "";

  if (!visibleExams.length) {
    container.appendChild(
      emptyState({
        icon: "clipboard",
        title: exams.length ? "Aucun résultat" : "Aucun examen pour le moment",
        text: exams.length
          ? "Modifiez votre recherche ou votre filtre."
          : "Créez votre premier examen et ajoutez ses consignes de correction.",
        actionLabel: exams.length ? null : "Créer un examen",
        onAction: exams.length ? null : () => focusField("examTitle"),
      })
    );
  } else {
    visibleExams.forEach((exam) => {
      const subject = subjectById(exam.subject_id);
      const teacher = teacherById(exam.teacher_id);
      const status = STATUS_INFO[exam.status] || STATUS_INFO.DRAFT;
      const submissions = state.submissions.filter(
        (submission) => submission.exam_id === exam.id
      );
      const graded = submissions.filter((submission) =>
        state.examGrades.some((grade) => grade.submission_id === submission.id)
      ).length;
      const progress = submissions.length
        ? Math.round((graded / submissions.length) * 100)
        : 0;

      const card = createEl(
        "button",
        `exam-card${exam.id === state.selectedExamId ? " is-selected" : ""}`
      );
      card.type = "button";
      card.setAttribute(
        "aria-pressed",
        exam.id === state.selectedExamId ? "true" : "false"
      );

      const top = createEl("span", "exam-card-top");
      const icon = createEl("span", "exam-card-icon");
      icon.appendChild(createIcon("clipboard"));
      top.append(icon);

      const heading = createEl("span", "exam-card-heading");
      heading.append(
        createEl("strong", "", exam.title),
        createEl(
          "span",
          "",
          `${subject ? subject.name : "Matière"} · ${formatDate(exam.date)}`
        )
      );
      top.append(heading);

      const statusBadge = createEl(
        "span",
        `badge ${status.className || ""}`.trim(),
        status.label
      );
      top.append(statusBadge);

      const details = createEl("span", "exam-card-details");
      details.append(
        createEl("span", "", `Barème ${formatMarks(exam.total_marks)}`),
        createEl("span", "", teacher ? teacher.full_name : "Enseignant à définir"),
        createEl("span", "", exam.question_file ? "Sujet joint" : "Sujet manquant")
      );

      const progressRow = createEl("span", "exam-progress");
      progressRow.append(
        createEl(
          "span",
          "exam-progress-label",
          `${plural(submissions.length, "copie", "copies")} · ${graded} corrigée${
            graded > 1 ? "s" : ""
          }`
        )
      );

      const track = createEl("span", "exam-progress-track");
      const fill = createEl("span");
      fill.style.width = `${progress}%`;
      track.appendChild(fill);
      progressRow.append(track);

      card.append(top, details, progressRow);
      card.addEventListener("click", () => {
        state.selectedExamId = exam.id;
        renderExams();
      });
      container.appendChild(card);
    });
  }

  renderCorrectionWorkspace();
}

function bindCorrectionToolbar() {
  const statusSelect = document.getElementById("examStatusSelect");
  if (statusSelect && statusSelect.dataset.bound !== "1") {
    statusSelect.dataset.bound = "1";
    statusSelect.addEventListener("change", async () => {
      const exam = selectedExam();
      if (!exam) return;
      const previous = exam.status;
      statusSelect.disabled = true;
      try {
        await api(`/exams/${exam.id}`, {
          method: "PATCH",
          body: JSON.stringify(examPayload(exam, { status: statusSelect.value })),
        });
        notify("Statut de l'examen mis à jour.", "success");
        window.dispatchEvent(new CustomEvent("educorrect:refresh"));
      } catch (error) {
        statusSelect.value = previous;
        notify(parseError(error), "error");
      } finally {
        statusSelect.disabled = false;
      }
    });
  }

  const prepareButton = document.getElementById("prepareReferenceBtn");
  if (prepareButton && prepareButton.dataset.bound !== "1") {
    prepareButton.dataset.bound = "1";
    prepareButton.addEventListener("click", async () => {
      const exam = selectedExam();
      const guide = examGuide(exam);
      if (!guide || !guide.correction_file) {
        notify("Ajoutez d'abord un fichier de corrigé à l'examen.", "error");
        return;
      }
      const force = Boolean(guide.reference_json);
      setBusy(prepareButton, true);
      try {
        await api(
          `/correction-guides/${guide.id}/analyze-reference?document_uri=${encodeURIComponent(
            guide.correction_file
          )}${force ? "&force=true" : ""}`,
          { method: "POST" }
        );
        notify("Corrigé prêt. Les copies peuvent être corrigées.", "success");
        window.dispatchEvent(new CustomEvent("educorrect:refresh"));
      } catch (error) {
        notify(parseError(error), "error");
      } finally {
        setBusy(prepareButton, false);
      }
    });
  }

  const editButton = document.getElementById("editExamBtn");
  if (editButton && editButton.dataset.bound !== "1") {
    editButton.dataset.bound = "1";
    editButton.addEventListener("click", () => {
      const exam = selectedExam();
      if (!exam) return;
      window.dispatchEvent(
        new CustomEvent("educorrect:edit-exam", { detail: { examId: exam.id } })
      );
      document.getElementById("examFormPanel")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  const deleteButton = document.getElementById("deleteExamBtn");
  if (deleteButton && deleteButton.dataset.bound !== "1") {
    deleteButton.dataset.bound = "1";
    deleteButton.addEventListener("click", async () => {
      const exam = selectedExam();
      if (!exam) return;
      if (
        !window.confirm(
          `Supprimer l'examen « ${exam.title} » et son espace de correction ?`
        )
      ) {
        return;
      }
      setBusy(deleteButton, true);
      try {
        await api(`/exams/${exam.id}`, { method: "DELETE" });
        state.selectedExamId = null;
        if (state.editingExamId === exam.id) {
          state.editingExamId = null;
          window.dispatchEvent(new CustomEvent("educorrect:new-exam"));
        }
        notify("Examen supprimé.", "success");
        window.dispatchEvent(new CustomEvent("educorrect:refresh"));
      } catch (error) {
        setBusy(deleteButton, false);
        notify(parseError(error), "error");
      }
    });
  }
}

function fillSubmissionStudents(exam) {
  const select = document.getElementById("submissionStudent");
  if (!select) return;
  const hint = document.getElementById("submissionImportHint");
  const previous = select.value;
  const linkedOptionIds = state.optionSubjects
    .filter((link) => link.subject_id === exam.subject_id)
    .map((link) => link.option_id);
  const students = institutionStudents().filter(
    (student) =>
      !linkedOptionIds.length || linkedOptionIds.includes(student.option_id)
  );

  select.innerHTML = "";
  if (!students.length) {
    select.add(new Option("Aucun étudiant disponible", ""));
    select.disabled = true;
    if (hint) {
      hint.textContent = linkedOptionIds.length
        ? "Aucun étudiant n'est inscrit dans une filière contenant cette matière."
        : "Inscrivez d'abord un étudiant depuis l'onglet Étudiants.";
    }
    return;
  }

  select.add(new Option("Sélectionner un étudiant", ""));
  students.forEach((student) => {
    const option = state.options.find((item) => item.id === student.option_id);
    select.add(
      new Option(
        `${student.full_name} · ${student.registration_no}${
          option ? ` · ${option.name}` : ""
        }`,
        student.id
      )
    );
  });
  select.disabled = false;
  if (previous && students.some((student) => student.id === previous)) {
    select.value = previous;
  }
  if (hint) {
    hint.textContent =
      "PDF, Word ou image · 10 Mo maximum. Un seul fichier par copie.";
  }
}

function bindSubmissionForm() {
  const form = document.getElementById("submissionForm");
  if (!form || form.dataset.bound === "1") return;
  form.dataset.bound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const exam = selectedExam();
    if (!exam) return;
    const studentId = document.getElementById("submissionStudent")?.value;
    const fileInput = document.getElementById("submissionFile");
    const file = fileInput?.files?.[0];
    const button = form.querySelector('button[type="submit"]');

    if (!studentId) {
      notify("Sélectionnez un étudiant.", "error");
      document.getElementById("submissionStudent")?.focus();
      return;
    }
    if (!file) {
      notify("Ajoutez la copie de l'étudiant.", "error");
      fileInput?.focus();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("La copie ne doit pas dépasser 10 Mo.", "error");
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
          exam_id: exam.id,
          student_id: studentId,
          status: "UPLOADED",
        }),
      });

      form.reset();
      notify("Copie importée. Vous pouvez lancer sa correction.", "success");
      window.dispatchEvent(new CustomEvent("educorrect:refresh"));
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function gradeDetails(grade) {
  if (!grade?.details) return null;
  const summary = grade.details.summary;
  if (!summary) return null;

  const details = createEl("details", "grade-details");
  const label = createEl("summary", "", "Détails de la correction");
  details.appendChild(label);

  const body = createEl("div", "grade-detail-body");
  body.appendChild(createEl("p", "grade-summary", summary));

  details.appendChild(body);
  return details;
}

function buildScoreCell(grade, exam) {
  const cell = createEl("div", "correction-score");
  const label = createEl("label", "score-label", "Note");
  const input = createEl("input", "score-input");
  input.type = "number";
  input.min = "0";
  input.max = String(exam.total_marks);
  input.step = "0.01";
  input.value = grade ? String(grade.score) : "";
  input.disabled =
    !grade || grade.status === "VALIDATED" || grade.status === "REJECTED";
  input.setAttribute(
    "aria-label",
    grade ? "Note proposée" : "Aucune note proposée"
  );
  label.appendChild(input);
  cell.append(label, createEl("span", "score-max", `/ ${formatMarks(exam.total_marks)}`));
  return { cell, input };
}

function renderCorrectionWorkspace() {
  const title = document.getElementById("correctionTitle");
  const meta = document.getElementById("correctionMeta");
  const count = document.getElementById("correctionCount");
  const container = document.getElementById("correctionList");
  const toolbar = document.getElementById("correctionToolbar");
  const statusSelect = document.getElementById("examStatusSelect");
  const referenceBadge = document.getElementById("examReferenceStatus");
  const prepareButton = document.getElementById("prepareReferenceBtn");
  const importDetails = document.getElementById("submissionImportDetails");
  const importBadge = document.getElementById("submissionImportBadge");
  if (!title || !meta || !count || !container) return;

  const exam = selectedExam();
  if (!exam) {
    title.textContent = "Sélectionnez un examen";
    meta.textContent = "Les copies et propositions de notes apparaîtront ici.";
    count.textContent = "0 copie";
    container.innerHTML = "";
    container.appendChild(
      emptyState({
        icon: "clipboard",
        title: "Aucune correction à afficher",
        text: "Créez ou sélectionnez un examen pour ouvrir son espace de correction.",
      })
    );
    if (toolbar) toolbar.hidden = true;
    if (importDetails) importDetails.hidden = true;
    return;
  }

  if (toolbar) toolbar.hidden = false;
  if (statusSelect) statusSelect.value = exam.status;

  const guide = examGuide(exam);
  const referenceReady = Boolean(guide?.reference_json && guide?.correction_file);
  if (referenceBadge) {
    if (referenceReady) {
      referenceBadge.className = "badge badge-success";
      referenceBadge.textContent = "Corrigé prêt";
    } else if (guide?.correction_file) {
      referenceBadge.className = "badge badge-warning";
      referenceBadge.textContent = "Corrigé à analyser";
    } else {
      referenceBadge.className = "badge badge-danger";
      referenceBadge.textContent = "Corrigé manquant";
    }
  }
  if (prepareButton) {
    prepareButton.disabled = !guide?.correction_file;
    prepareButton.title = guide?.correction_file
      ? "Préparer le corrigé pour lancer la correction IA"
      : "Aucun fichier de corrigé n'est joint à cet examen";
    const prepareLabel = document.getElementById("prepareReferenceLabel");
    if (prepareLabel) {
      prepareLabel.textContent = guide?.reference_json
        ? "Mettre à jour le corrigé"
        : "Préparer le corrigé";
    }
  }

  const subject = subjectById(exam.subject_id);
  const teacher = teacherById(exam.teacher_id);
  const submissions = state.submissions.filter(
    (submission) => submission.exam_id === exam.id
  );
  title.textContent = exam.title;
  meta.textContent = `${subject ? subject.name : "Matière"} · ${
    teacher ? teacher.full_name : "Enseignant"
  } · Barème ${formatMarks(exam.total_marks)} · ${formatDate(exam.date)}`;
  count.textContent = plural(submissions.length, "copie", "copies");
  container.innerHTML = "";

  bindCorrectionToolbar();

  if (importDetails) {
    importDetails.hidden = false;
    fillSubmissionStudents(exam);
    bindSubmissionForm();
    if (importBadge) importBadge.textContent = String(submissions.length);
  }

  const documentActions = createEl("div", "exam-document-actions");
  if (exam.question_file) {
    const questionLink = createEl(
      "a",
      "btn btn-secondary btn-sm",
      "Télécharger le sujet"
    );
    questionLink.href = exam.question_file;
    questionLink.target = "_blank";
    questionLink.rel = "noopener";
    documentActions.appendChild(questionLink);
  }
  if (guide?.correction_file) {
    const answerLink = createEl("a", "btn btn-secondary btn-sm", "Voir le corrigé");
    answerLink.href = guide.correction_file;
    answerLink.target = "_blank";
    answerLink.rel = "noopener";
    documentActions.appendChild(answerLink);
  }
  if (!referenceReady) {
    documentActions.appendChild(
      createEl(
        "span",
        "correction-hint",
        guide?.correction_file
          ? "Préparez le corrigé avant de lancer la correction IA."
          : "Ajoutez un corrigé à l'examen pour lancer la correction IA."
      )
    );
  }
  if (documentActions.children.length) container.appendChild(documentActions);

  if (!submissions.length) {
    container.appendChild(
      emptyState({
        icon: "users",
        title: "Aucune copie importée",
        text: "Importez une copie étudiante pour lancer sa correction.",
      })
    );
    return;
  }

  const makeCorrectButton = (submission, label) => {
    const correct = createEl("button", "btn btn-primary btn-sm", label);
    correct.type = "button";
    correct.disabled = !referenceReady || submission.status === "PROCESSING";
    if (!referenceReady) {
      correct.title = "Préparez d'abord le corrigé de référence.";
    }
    correct.addEventListener("click", async () => {
      correct.disabled = true;
      try {
        await api(`/submissions/${submission.id}/correct`, { method: "POST" });
        notify("Correction IA programmée.", "success");
        scheduleRefresh(1200);
      } catch (error) {
        correct.disabled = false;
        notify(parseError(error), "error");
      }
    });
    return correct;
  };

  submissions.forEach((submission) => {
    const student = studentById(submission.student_id);
    const grade = state.examGrades.find(
      (item) => item.submission_id === submission.id
    );
    const submissionStatus =
      SUBMISSION_STATUS[submission.status] || SUBMISSION_STATUS.UPLOADED;
    const gradeStatus = grade
      ? GRADE_STATUS[grade.status] || GRADE_STATUS.AI_PROPOSED
      : null;

    const row = createEl("article", "correction-row");
    const studentBlock = createEl("div", "correction-student");
    const avatar = createEl(
      "span",
      "correction-avatar",
      student?.full_name
        ? student.full_name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase()
        : "?"
    );
    const studentCopy = createEl("div", "correction-copy");
    studentCopy.append(
      createEl("strong", "", student?.full_name || "Étudiant inconnu"),
      createEl("span", "", student?.registration_no || "N° d'inscription indisponible")
    );
    studentBlock.append(avatar, studentCopy);

    const states = createEl("div", "correction-states");
    states.append(
      createEl(
        "span",
        `badge ${submissionStatus.className}`.trim(),
        submissionStatus.label
      )
    );
    if (gradeStatus) {
      states.append(
        createEl("span", `badge ${gradeStatus.className}`.trim(), gradeStatus.label)
      );
    }
    if (grade?.validated_at) {
      states.append(
        createEl("span", "badge", `Validée le ${formatDate(grade.validated_at.slice(0, 10))}`)
      );
    }

    const { cell: score, input: scoreInput } = buildScoreCell(grade, exam);

    const actions = createEl("div", "correction-actions");
    if (submission.document_uri) {
      const view = createEl("a", "btn btn-secondary btn-sm", "Voir la copie");
      view.href = submission.document_uri;
      view.target = "_blank";
      view.rel = "noopener";
      actions.appendChild(view);
    }

    if (!grade) {
      actions.appendChild(
        makeCorrectButton(
          submission,
          submission.status === "FAILED" ? "Relancer" : "Corriger"
        )
      );
    } else if (grade.status === "AI_PROPOSED" || grade.status === "UNDER_REVIEW") {
      const validate = createEl("button", "btn btn-primary btn-sm", "Valider");
      validate.type = "button";
      validate.addEventListener("click", async () => {
        const value = scoreInput.value.trim();
        const numeric = value === "" ? null : Number(value);
        if (
          numeric !== null &&
          (!Number.isFinite(numeric) || numeric < 0 || numeric > Number(exam.total_marks))
        ) {
          notify(`La note doit être comprise entre 0 et ${exam.total_marks}.`, "error");
          scoreInput.focus();
          return;
        }
        setBusy(validate, true);
        try {
          const query = numeric === null ? "" : `?score=${encodeURIComponent(numeric)}`;
          await api(`/exam-grades/${grade.id}/validate${query}`, { method: "POST" });
          notify("Note validée.", "success");
          window.dispatchEvent(new CustomEvent("educorrect:refresh"));
        } catch (error) {
          setBusy(validate, false);
          notify(parseError(error), "error");
        }
      });
      const reject = createEl("button", "btn btn-ghost btn-sm", "Rejeter");
      reject.type = "button";
      reject.addEventListener("click", async () => {
        setBusy(reject, true);
        try {
          await api(`/exam-grades/${grade.id}/reject`, { method: "POST" });
          notify("Note rejetée.", "success");
          window.dispatchEvent(new CustomEvent("educorrect:refresh"));
        } catch (error) {
          setBusy(reject, false);
          notify(parseError(error), "error");
        }
      });
      actions.append(reject, validate);
    } else if (grade.status === "REJECTED") {
      actions.appendChild(makeCorrectButton(submission, "Relancer la correction"));
    }

    const details = gradeDetails(grade);
    row.append(studentBlock, states, score, actions);
    if (details) row.appendChild(details);
    container.appendChild(row);
  });

  // Correction runs asynchronously on the backend. Refresh periodically so
  // the row leaves the "En traitement" state without a manual reload.
  if (submissions.some((submission) => submission.status === "PROCESSING")) {
    scheduleRefresh(2500);
  }
}

export { renderExamSelects, renderExams };
