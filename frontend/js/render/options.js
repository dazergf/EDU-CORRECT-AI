import { STATUS_INFO } from "../config.js";
import {
  optionById,
  optionExams,
  optionLinks,
  state,
  subjectById,
} from "../state.js";
import {
  createEl,
  createIcon,
  emptyState,
  focusField,
  formatCoefficient,
  formatDate,
  listRow,
  notify,
  plural,
  reducedMotion,
  setBusy,
  setText,
} from "../ui.js";
import { api, parseError } from "../api.js";
import { loadAllData } from "../state.js";
import { showTab } from "../navigation.js";
import { renderStudentOptionSelect } from "./team.js";

function renderOptions() {
  const container = document.getElementById("optionCards");
  const count = document.getElementById("optionCount");
  if (count) count.textContent = String(state.options.length);
  if (!container) return;

  container.innerHTML = "";

  if (state.selectedOptionId && !optionById(state.selectedOptionId)) {
    state.selectedOptionId = null;
  }

  if (!state.options.length) {
    container.appendChild(
      emptyState({
        icon: "layers",
        title: "Aucune filière pour le moment",
        text: "Créez votre première filière pour organiser les matières et les examens.",
        actionLabel: "Créer une filière",
        onAction: () => focusField("optionName"),
      })
    );
  } else {
    state.options.forEach((option) => {
      const links = optionLinks(option.id);
      const exams = optionExams(option.id);
      const button = createEl("button", "option-card");
      button.type = "button";
      button.setAttribute(
        "aria-pressed",
        String(option.id === state.selectedOptionId)
      );
      if (option.id === state.selectedOptionId) {
        button.classList.add("is-selected");
      }

      const top = createEl("span", "option-card-top");
      top.append(
        createEl("strong", "", option.name),
        createEl("span", "badge badge-primary", option.code)
      );

      const meta = createEl(
        "span",
        "option-card-meta",
        `${plural(links.length, "matière", "matières")} · ${plural(
          exams.length,
          "examen",
          "examens"
        )}`
      );

      const arrow = createEl("span", "option-card-arrow");
      arrow.appendChild(createIcon("arrow-right"));
      button.append(top, meta, arrow);
      button.addEventListener("click", () => openOption(option));
      container.appendChild(button);
    });
  }

  renderStudentOptionSelect();
  renderOptionDetail();
}

function openOption(option) {
  state.selectedOptionId = option.id;
  renderOptions();
  showTab("options", { scroll: false });
  if (window.innerWidth < 960) {
    window.requestAnimationFrame(() => {
      document.getElementById("optionDetailPanel")?.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    });
  }
}

function renderOptionDetail() {
  const empty = document.getElementById("optionDetailEmpty");
  const detail = document.getElementById("optionDetail");
  if (!empty || !detail) return;

  const option = optionById(state.selectedOptionId);
  const editForm = document.getElementById("optionEditForm");
  if (editForm) editForm.hidden = true;

  if (!option) {
    empty.hidden = false;
    detail.hidden = true;
    return;
  }

  empty.hidden = true;
  detail.hidden = false;

  const links = optionLinks(option.id);
  const exams = optionExams(option.id);

  setText("selectedOptionTitle", option.name);
  setText(
    "selectedOptionMeta",
    `${plural(links.length, "matière", "matières")} · ${plural(
      exams.length,
      "examen",
      "examens"
    )}`
  );
  setText("selectedOptionCode", option.code);

  const subjectList = document.getElementById("optionSubjectList");
  if (subjectList) {
    subjectList.innerHTML = "";
    if (!links.length) {
      const row = document.createElement("li");
      row.appendChild(
        emptyState({
          icon: "book",
          title: "Aucune matière associée",
          text:
            state.subjects.length > 0
              ? "Choisissez une matière et son coefficient pour compléter la filière."
              : "Créez d'abord une matière dans le catalogue.",
          actionLabel:
            state.subjects.length > 0 ? "Associer une matière" : "Créer une matière",
          onAction: () => {
            if (state.subjects.length > 0) {
              focusField("optionSubjectSelect");
            } else {
              showTab("subjects");
              focusField("subjectName");
            }
          },
        })
      );
      subjectList.appendChild(row);
    } else {
      links.forEach((link) => {
        const subject = subjectById(link.subject_id);
        subjectList.appendChild(
          listRow({
            tag: "li",
            icon: "book",
            title: subject ? subject.name : "Matière inconnue",
            meta: `Coefficient ${formatCoefficient(link.coefficient)}`,
            badge: subject
              ? { label: subject.code, className: "badge" }
              : null,
            actions: [
              {
                label: "Retirer",
                title: "Retirer cette matière de la filière",
                icon: "trash",
                className: "btn-danger-ghost",
                onClick: async (button) => {
                  if (
                    !window.confirm(
                      `Retirer « ${
                        subject ? subject.name : "cette matière"
                      } » de la filière ?`
                    )
                  ) {
                    return;
                  }
                  setBusy(button, true);
                  try {
                    await api(
                      `/option-subjects/${option.id}/${link.subject_id}`,
                      { method: "DELETE" }
                    );
                    const { failures } = await loadAllData();
                    renderOptions();
                    renderOptionDetail();
                    renderStudentOptionSelect();
                    if (failures) {
                      notify("Certaines données n'ont pas pu être chargées.", "error");
                    }
                    notify("Matière retirée de la filière.", "success");
                  } catch (error) {
                    setBusy(button, false);
                    notify(parseError(error), "error");
                  }
                },
              },
            ],
          })
        );
      });
    }
  }

  const select = document.getElementById("optionSubjectSelect");
  const coefficient = document.getElementById("optionCoefficient");
  const form = document.getElementById("optionSubjectForm");
  if (select && coefficient && form) {
    const previous = select.value;
    const available = state.subjects.filter(
      (subject) => !links.some((link) => link.subject_id === subject.id)
    );
    select.innerHTML = "";
    select.add(new Option("Sélectionner une matière", ""));

    if (!state.subjects.length) {
      select.add(new Option("Aucune matière disponible", ""));
      select.disabled = true;
      coefficient.disabled = true;
      form.querySelector('button[type="submit"]').disabled = true;
    } else if (!available.length) {
      select.add(new Option("Toutes les matières sont associées", ""));
      select.disabled = true;
      coefficient.disabled = true;
      form.querySelector('button[type="submit"]').disabled = true;
    } else {
      available.forEach((subject) => {
        select.add(new Option(`${subject.name} (${subject.code})`, subject.id));
      });
      select.disabled = false;
      coefficient.disabled = false;
      form.querySelector('button[type="submit"]').disabled = false;
      if (previous && available.some((subject) => subject.id === previous)) {
        select.value = previous;
      }
    }
  }

  const examList = document.getElementById("optionExamList");
  if (examList) {
    examList.innerHTML = "";
    if (!exams.length) {
      examList.appendChild(
        emptyState({
          icon: "clipboard",
          title: "Aucun examen dans cette filière",
          text: "Créez un examen pour l'une des matières associées.",
          actionLabel: links.length ? "Créer un examen" : null,
          onAction: links.length ? createExamFromOption : null,
        })
      );
    } else {
      exams.forEach((exam) => {
        const subject = subjectById(exam.subject_id);
        const status = STATUS_INFO[exam.status] || STATUS_INFO.DRAFT;
        examList.appendChild(
          listRow({
            icon: "clipboard",
            title: exam.title,
            meta: `${subject ? subject.name : "Matière"} · ${formatDate(exam.date)}`,
            badge: { label: status.label, className: status.className },
          })
        );
      });
    }
  }

  const createButton = document.getElementById("createExamFromOptionBtn");
  if (createButton) createButton.disabled = !links.length;

  bindOptionDetailActions();
}

function bindOptionDetailActions() {
  const editBtn = document.getElementById("editOptionBtn");
  const deleteBtn = document.getElementById("deleteOptionBtn");
  const editForm = document.getElementById("optionEditForm");
  const nameInput = document.getElementById("editOptionName");
  const codeInput = document.getElementById("editOptionCode");
  const cancelBtn = document.getElementById("cancelEditOptionBtn");

  if (editBtn && !editBtn.dataset.bound) {
    editBtn.dataset.bound = "1";
    editBtn.addEventListener("click", () => {
      const option = optionById(state.selectedOptionId);
      if (!option || !editForm || !nameInput || !codeInput) return;
      nameInput.value = option.name;
      codeInput.value = option.code;
      editForm.hidden = false;
      nameInput.focus();
    });
  }

  if (cancelBtn && !cancelBtn.dataset.bound) {
    cancelBtn.dataset.bound = "1";
    cancelBtn.addEventListener("click", () => {
      if (editForm) editForm.hidden = true;
    });
  }

  if (editForm && !editForm.dataset.bound) {
    editForm.dataset.bound = "1";
    editForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const option = optionById(state.selectedOptionId);
      if (!option) return;
      const name = nameInput.value.trim();
      const code = codeInput.value.trim();
      if (!name || !code) {
        notify("Renseignez le nom et le code.", "error");
        return;
      }
      const button = editForm.querySelector('button[type="submit"]');
      setBusy(button, true);
      try {
        await api(`/options/${option.id}`, {
          method: "PATCH",
          body: JSON.stringify({ name, code }),
        });
        editForm.hidden = true;
        const { failures } = await loadAllData();
        renderOptions();
        renderOptionDetail();
        renderStudentOptionSelect();
        if (failures) notify("Certaines données n'ont pas pu être chargées.", "error");
        notify("Filière modifiée.", "success");
      } catch (error) {
        notify(parseError(error), "error");
      } finally {
        setBusy(button, false);
      }
    });
  }

  if (deleteBtn && !deleteBtn.dataset.bound) {
    deleteBtn.dataset.bound = "1";
    deleteBtn.addEventListener("click", async () => {
      const option = optionById(state.selectedOptionId);
      if (!option) return;
      if (!window.confirm(`Supprimer la filière « ${option.name} » ?`)) return;
      setBusy(deleteBtn, true);
      try {
        await api(`/options/${option.id}`, { method: "DELETE" });
        state.selectedOptionId = null;
        const { failures } = await loadAllData();
        renderOptions();
        renderOptionDetail();
        renderStudentOptionSelect();
        if (failures) notify("Certaines données n'ont pas pu être chargées.", "error");
        notify("Filière supprimée.", "success");
      } catch (error) {
        notify(parseError(error), "error");
      } finally {
        setBusy(deleteBtn, false);
      }
    });
  }
}

async function createExamFromOption() {
  const option = optionById(state.selectedOptionId);
  if (!option) {
    await showTab("exams");
    focusField("examTitle");
    return;
  }
  const links = optionLinks(option.id);
  if (!links.length) {
    notify("Associez d'abord une matière à cette filière.", "error");
    return;
  }
  await showTab("exams");

  const optionSelect = document.getElementById("examOption");
  if (optionSelect) {
    optionSelect.value = option.id;
    optionSelect.dispatchEvent(new Event("change"));
  }

  const subjectSelect = document.getElementById("examSubject");
  if (subjectSelect) {
    subjectSelect.value = links[0].subject_id;
    subjectSelect.dispatchEvent(new Event("change"));
  }

  focusField("examTitle");
}

export {
  createExamFromOption,
  openOption,
  renderOptionDetail,
  renderOptions,
};
