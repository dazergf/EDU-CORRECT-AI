import { api, parseError } from "./api.js";
import { state, loadAllData } from "./state.js";
import { focusField, notify, reducedMotion, setBusy } from "./ui.js";
import { renderAll } from "./render.js";

async function refreshData() {
  const { failures } = await loadAllData();
  renderAll();
  if (failures) {
    notify("Certaines données n'ont pas pu être chargées.", "error");
  }
}

function initOptionForm() {
  const form = document.getElementById("optionForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    const name = document.getElementById("optionName").value.trim();
    const code = document.getElementById("optionCode").value.trim();

    setBusy(button, true);
    try {
      const created = await api("/options/", {
        method: "POST",
        body: JSON.stringify({ name, code }),
      });
      form.reset();
      state.selectedOptionId = created.id;
      await refreshData();
      notify("Filière créée.", "success");
      if (window.innerWidth < 960) {
        focusField("optionSubjectSelect");
      }
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function initSubjectForm() {
  const form = document.getElementById("subjectForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    const name = document.getElementById("subjectName").value.trim();
    const code = document.getElementById("subjectCode").value.trim();

    setBusy(button, true);
    try {
      await api("/subjects/", {
        method: "POST",
        body: JSON.stringify({ name, code }),
      });
      form.reset();
      await refreshData();
      notify("Matière créée.", "success");
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function initOptionSubjectForm() {
  const form = document.getElementById("optionSubjectForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.selectedOptionId) {
      notify("Sélectionnez d'abord une filière.", "error");
      return;
    }
    if (!form.reportValidity()) return;

    const button = form.querySelector('button[type="submit"]');
    const subjectId = document.getElementById("optionSubjectSelect").value;
    const coefficient = Number(document.getElementById("optionCoefficient").value);

    if (!subjectId) {
      notify("Sélectionnez une matière.", "error");
      focusField("optionSubjectSelect");
      return;
    }
    if (!coefficient || coefficient <= 0) {
      notify("Saisissez un coefficient supérieur à zéro.", "error");
      focusField("optionCoefficient");
      return;
    }

    setBusy(button, true);
    try {
      await api("/option-subjects/", {
        method: "POST",
        body: JSON.stringify({
          option_id: state.selectedOptionId,
          subject_id: subjectId,
          coefficient,
        }),
      });
      document.getElementById("optionCoefficient").value = "";
      await refreshData();
      notify("Matière associée à la filière.", "success");
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function initInviteTeacherForm() {
  const form = document.getElementById("inviteTeacherForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const password = document.getElementById("teacherPassword").value;
    if (password.length < 6) {
      notify("Le mot de passe provisoire doit contenir au moins 6 caractères.", "error");
      focusField("teacherPassword");
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true);
    try {
      await api("/auth/register/teacher", {
        method: "POST",
        body: JSON.stringify({
          full_name: document.getElementById("teacherName").value.trim(),
          email: document.getElementById("teacherEmail").value.trim(),
          password,
          institution_id: state.currentUser.institution_id,
          staff_no: document.getElementById("teacherStaffNo").value.trim(),
        }),
      });
      form.reset();
      await refreshData();
      notify("Enseignant invité.", "success");
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function initInviteStudentForm() {
  const form = document.getElementById("inviteStudentForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const password = document.getElementById("studentPassword").value;
    if (password.length < 6) {
      notify("Le mot de passe provisoire doit contenir au moins 6 caractères.", "error");
      focusField("studentPassword");
      return;
    }

    const optionId = document.getElementById("studentOption").value;
    if (!optionId) {
      notify("Sélectionnez une filière pour l'étudiant.", "error");
      focusField("studentOption");
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true);
    try {
      await api("/auth/register/student", {
        method: "POST",
        body: JSON.stringify({
          full_name: document.getElementById("studentName").value.trim(),
          email: document.getElementById("studentEmail").value.trim(),
          password,
          institution_id: state.currentUser.institution_id,
          registration_no: document.getElementById("studentRegistrationNo").value.trim(),
          option_id: optionId,
        }),
      });
      form.reset();
      await refreshData();
      notify("Étudiant inscrit.", "success");
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(button, false);
    }
  });
}

function initExamForm() {
  const form = document.getElementById("examForm");
  if (!form || form.dataset.submitBound === "1") return;
  form.dataset.submitBound = "1";

  const step1 = document.getElementById("examStep1");
  const step2 = document.getElementById("examStep2");
  const nextButton = document.getElementById("examNextBtn");
  const prevButton = document.getElementById("examPrevBtn");
  const submitButton = document.getElementById("examSubmitBtn");
  const cancelEditButton = document.getElementById("examCancelEditBtn");
  const formTitle = document.getElementById("examFormTitle");
  const formEyebrow = document.getElementById("examFormEyebrow");
  const stepButtons = Array.from(form.querySelectorAll(".step-btn"));
  const questionFileInput = document.getElementById("examQuestionFile");
  const answerFileInput = document.getElementById("examAnswerFile");

  const isEditing = () => Boolean(state.editingExamId);

  function setStep(step, options = {}) {
    if (step1) step1.hidden = step !== 1;
    if (step2) step2.hidden = step !== 2;
    if (prevButton) prevButton.hidden = step === 1;
    if (nextButton) nextButton.hidden = step === 2;
    if (submitButton) submitButton.hidden = step !== 2;
    stepButtons.forEach((button) => {
      const active = Number(button.dataset.step) === step;
      button.classList.toggle("active", active);
      if (active) {
        button.setAttribute("aria-current", "step");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    if (options.scroll) {
      form.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function validateStepOne() {
    const required = [
      ["examTitle", "le titre de l'examen"],
      ["examDate", "la date"],
      ["examMarks", "le barème"],
      ["examOption", "la classe / filière"],
      ["examSubject", "la matière"],
    ];
    for (const [id, label] of required) {
      const field = document.getElementById(id);
      if (!field || !field.value) {
        notify(`Renseignez ${label}.`, "error");
        focusField(id);
        return false;
      }
    }
    const marks = Number(document.getElementById("examMarks").value);
    if (!marks || marks <= 0) {
      notify("Le barème doit être supérieur à zéro.", "error");
      focusField("examMarks");
      return false;
    }
    const questionFile = questionFileInput?.files?.[0];
    if (!questionFile && !isEditing()) {
      notify("Ajoutez le fichier contenant les questions.", "error");
      focusField("examQuestionFile");
      return false;
    }
    if (questionFile && questionFile.size > 10 * 1024 * 1024) {
      notify("Le fichier des questions ne doit pas dépasser 10 Mo.", "error");
      focusField("examQuestionFile");
      return false;
    }
    return true;
  }

  function setEditingMode(editing) {
    state.editingExamId = editing ? state.editingExamId : null;
    if (formTitle) formTitle.textContent = editing ? "Modifier l'examen" : "Nouvel examen";
    if (formEyebrow) formEyebrow.textContent = editing ? "Édition" : "Configuration";
    if (submitButton) {
      submitButton.textContent = editing ? "Enregistrer les modifications" : "Créer l'examen";
    }
    if (cancelEditButton) cancelEditButton.hidden = !editing;
    if (questionFileInput) questionFileInput.required = !editing;
    if (answerFileInput) answerFileInput.required = !editing;
  }

  function resetExamForm() {
    if (!form.isConnected) return;
    form.reset();
    state.editingExamId = null;
    setEditingMode(false);
    setStep(1);
    if (questionFileInput) questionFileInput.required = true;
    if (answerFileInput) answerFileInput.required = true;
  }

  function startExamEdit(examId) {
    if (!form.isConnected) return;
    const exam = state.exams.find((item) => item.id === examId);
    if (!exam) return;

    state.editingExamId = exam.id;
    setEditingMode(true);
    setStep(1);

    document.getElementById("examTitle").value = exam.title || "";
    document.getElementById("examDate").value = exam.date || "";
    document.getElementById("examMarks").value = exam.total_marks ?? "";
    document.getElementById("examTeacher").value = exam.teacher_id || "";

    const optionSelect = document.getElementById("examOption");
    const subjectSelect = document.getElementById("examSubject");
    const link = state.optionSubjects.find(
      (item) => item.subject_id === exam.subject_id
    );
    if (optionSelect && link) {
      optionSelect.value = link.option_id;
      optionSelect.dispatchEvent(new Event("change"));
    }
    if (subjectSelect) {
      subjectSelect.value = exam.subject_id;
      subjectSelect.dispatchEvent(new Event("change"));
    }

    const guide = state.correctionGuides.find(
      (item) => item.id === exam.correction_guide_id
    );
    if (guide) {
      document.getElementById("examInstructions").value = guide.instructions || "";
      document.getElementById("examGuideVersion").value = guide.version || 1;
    }

    if (questionFileInput) {
      questionFileInput.value = "";
      questionFileInput.required = false;
    }
    if (answerFileInput) {
      answerFileInput.value = "";
      answerFileInput.required = false;
    }

    form.scrollIntoView({
      behavior: reducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    focusField("examTitle");
  }

  nextButton?.addEventListener("click", () => {
    if (validateStepOne()) setStep(2, { scroll: true });
  });

  prevButton?.addEventListener("click", () => setStep(1, { scroll: true }));

  stepButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = Number(button.dataset.step);
      if (target === 1) {
        setStep(1, { scroll: true });
      } else if (validateStepOne()) {
        setStep(2, { scroll: true });
      }
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validateStepOne()) {
      setStep(1);
      return;
    }

    const instructions = document.getElementById("examInstructions").value.trim();
    if (!instructions) {
      notify("Ajoutez les consignes de correction.", "error");
      focusField("examInstructions");
      return;
    }
    const answerFile = answerFileInput?.files?.[0];
    if (!answerFile && !isEditing()) {
      notify("Ajoutez le fichier contenant les réponses.", "error");
      focusField("examAnswerFile");
      return;
    }
    if (answerFile && answerFile.size > 10 * 1024 * 1024) {
      notify("Le fichier des réponses ne doit pas dépasser 10 Mo.", "error");
      focusField("examAnswerFile");
      return;
    }

    const version = Number(document.getElementById("examGuideVersion").value) || 1;
    const editingId = state.editingExamId;
    const existingExam = editingId
      ? state.exams.find((exam) => exam.id === editingId)
      : null;
    setBusy(submitButton, true);

    try {
      let uploadedQuestions = null;
      const questionFile = questionFileInput?.files?.[0];
      if (questionFile) {
        const questionForm = new FormData();
        questionForm.append("file", questionFile);
        uploadedQuestions = await api("/files/upload", {
          method: "POST",
          body: questionForm,
        });
      }

      let uploadedAnswers = null;
      if (answerFile) {
        const answerForm = new FormData();
        answerForm.append("file", answerFile);
        uploadedAnswers = await api("/files/upload", {
          method: "POST",
          body: answerForm,
        });
      }

      const examPayload = {
        title: document.getElementById("examTitle").value.trim(),
        date: document.getElementById("examDate").value,
        total_marks: Number(document.getElementById("examMarks").value),
        status: existingExam?.status || "DRAFT",
        institution_id: state.currentUser.institution_id,
        teacher_id: document.getElementById("examTeacher").value || null,
        subject_id: document.getElementById("examSubject").value,
        correction_guide_id: existingExam?.correction_guide_id || null,
        question_file:
          uploadedQuestions?.url || existingExam?.question_file || null,
      };

      if (editingId && existingExam) {
        const existingGuide = state.correctionGuides.find(
          (item) => item.id === existingExam.correction_guide_id
        );

        if (existingGuide) {
          await api(`/correction-guides/${existingGuide.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              version,
              instructions,
              rubric: existingGuide.rubric || null,
              correction_file:
                uploadedAnswers?.url || existingGuide.correction_file || null,
            }),
          });
        }

        await api(`/exams/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(examPayload),
        });

        notify(
          uploadedAnswers
            ? "Examen mis à jour. Pensez à réanalyser le corrigé depuis l'espace de correction."
            : "Examen mis à jour.",
          "success"
        );
      } else {
        const guide = await api("/correction-guides/", {
          method: "POST",
          body: JSON.stringify({
            version,
            instructions,
            correction_file: uploadedAnswers?.url || null,
          }),
        });

        await api("/exams/", {
          method: "POST",
          body: JSON.stringify({
            ...examPayload,
            correction_guide_id: guide.id,
          }),
        });

        notify("Examen créé avec ses consignes de correction.", "success");
      }

      form.reset();
      state.editingExamId = null;
      setEditingMode(false);
      setStep(1);
      await refreshData();
    } catch (error) {
      notify(parseError(error), "error");
    } finally {
      setBusy(submitButton, false);
    }
  });

  cancelEditButton?.addEventListener("click", resetExamForm);

  if (!window.__educorrectExamEditBound) {
    window.__educorrectExamEditBound = true;
    window.addEventListener("educorrect:edit-exam", (event) => {
      window.__educorrectExamEdit?.(event.detail?.examId);
    });
    window.addEventListener("educorrect:new-exam", () => {
      window.__educorrectExamNew?.();
    });
  }
  window.__educorrectExamEdit = startExamEdit;
  window.__educorrectExamNew = resetExamForm;

  resetExamForm();
  setStep(1);
}

export function initForms() {
  initOptionForm();
  initSubjectForm();
  initOptionSubjectForm();
  initInviteTeacherForm();
  initInviteStudentForm();
  initExamForm();
}
