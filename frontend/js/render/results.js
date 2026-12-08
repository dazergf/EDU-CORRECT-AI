import { api } from "../api.js";
import {
  institutionExams,
  institutionStudents,
  loadAverages,
  optionById,
  optionLinks,
  state,
  subjectById,
} from "../state.js";
import {
  createEl,
  emptyState,
  formatCoefficient,
  formatDate,
  initials,
  notify,
  plural,
  setBusy,
  setText,
} from "../ui.js";

const BULLETIN_SCALE = 20;

function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatAverage(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return "—";
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(number);
}

function normalizeForSearch(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr");
}

function selectedOptionFilter() {
  return document.getElementById("resultsOptionFilter")?.value || "";
}

function selectedSearch() {
  return document.getElementById("resultsSearch")?.value || "";
}

function selectedMissingFilter() {
  return document.getElementById("resultsMissingFilter")?.value || "";
}

function selectedSort() {
  return document.getElementById("resultsSort")?.value || "name";
}

function normalizedGrade(grade, exam) {
  if (!grade || grade.status !== "VALIDATED") return null;
  const total = Number(exam.total_marks);
  const score = Number(grade.score);
  if (!Number.isFinite(score)) return 0;
  if (!Number.isFinite(total) || total <= 0) return 0;
  return clamp((score / total) * BULLETIN_SCALE, 0, BULLETIN_SCALE);
}

function examEntry(student, exam) {
  const submission = state.submissions.find(
    (item) => item.exam_id === exam.id && item.student_id === student.id
  );
  const grade = submission
    ? state.examGrades.find((item) => item.submission_id === submission.id)
    : null;
  const normalized = normalizedGrade(grade, exam);
  const status =
    normalized !== null
      ? "validated"
      : grade
        ? "pending"
        : submission
          ? "missing"
          : "absent";

  return {
    exam,
    grade,
    normalized,
    status,
    missing: normalized === null,
  };
}

function buildBulletin(student) {
  const option = optionById(student.option_id);
  const exams = institutionExams().filter((exam) => exam.status !== "DRAFT");
  const links = optionLinks(student.option_id);

  const subjects = links
    .map((link) => ({
      subject: subjectById(link.subject_id),
      coefficient: Number(link.coefficient) || 0,
      entries: exams
        .filter((exam) => exam.subject_id === link.subject_id)
        .sort((a, b) => String(a.date).localeCompare(String(b.date)))
        .map((exam) => examEntry(student, exam)),
    }))
    // A subject with no exam has no note to count: it is not part of the
    // bulletin and does not weigh down the option average.
    .filter((subject) => subject.entries.length > 0)
    .map((subject) => {
      const average = round2(
        subject.entries.reduce(
          (total, entry) => total + (entry.normalized ?? 0),
          0
        ) / subject.entries.length
      );

      return {
        ...subject,
        average,
        points: round2(average * subject.coefficient),
        validatedCount: subject.entries.filter(
          (entry) => entry.status === "validated"
        ).length,
        missingCount: subject.entries.filter((entry) => entry.missing).length,
      };
    });

  const totalCoefficient = round2(
    subjects.reduce((total, subject) => total + subject.coefficient, 0)
  );
  const totalPoints = round2(
    subjects.reduce((total, subject) => total + subject.points, 0)
  );
  const weightedSum = subjects.reduce(
    (total, subject) => total + subject.average * subject.coefficient,
    0
  );
  const average =
    totalCoefficient > 0 ? round2(weightedSum / totalCoefficient) : 0;

  return {
    student,
    option,
    subjects,
    totalCoefficient,
    totalPoints,
    average,
    validatedCount: subjects.reduce(
      (total, subject) => total + subject.validatedCount,
      0
    ),
    missingCount: subjects.reduce(
      (total, subject) => total + subject.missingCount,
      0
    ),
  };
}

function filteredBulletins() {
  const optionId = selectedOptionFilter();
  const query = normalizeForSearch(selectedSearch());
  const missingFilter = selectedMissingFilter();

  const bulletins = institutionStudents()
    .filter((student) => !optionId || student.option_id === optionId)
    .filter((student) => {
      if (!query) return true;
      return normalizeForSearch(student.full_name).includes(query);
    })
    .map(buildBulletin);

  if (missingFilter === "with") {
    return bulletins.filter((bulletin) => bulletin.missingCount > 0);
  }
  if (missingFilter === "without") {
    return bulletins.filter((bulletin) => bulletin.missingCount === 0);
  }
  return bulletins;
}

function matchingStudents() {
  return filteredBulletins().map((bulletin) => bulletin.student);
}

function mentionFor(value) {
  const average = Number(value);
  if (average >= 16) return { label: "Très bien", className: "badge-success" };
  if (average >= 14) return { label: "Bien", className: "badge-primary" };
  if (average >= 12) return { label: "Assez bien", className: "badge-primary" };
  if (average >= 10) return { label: "Passable", className: "badge-warning" };
  return { label: "Insuffisant", className: "badge-danger" };
}

function sortBulletins(bulletins) {
  const sort = selectedSort();
  const byName = (a, b) =>
    String(a.student.full_name || "").localeCompare(
      String(b.student.full_name || ""),
      "fr"
    );

  return [...bulletins].sort((a, b) => {
    if (sort === "average-desc") {
      return b.average - a.average || byName(a, b);
    }
    if (sort === "average-asc") {
      return a.average - b.average || byName(a, b);
    }
    if (sort === "missing-desc") {
      return b.missingCount - a.missingCount || byName(a, b);
    }
    return byName(a, b);
  });
}

function renderResultStats(bulletins) {
  const validated = bulletins.reduce(
    (total, bulletin) => total + bulletin.validatedCount,
    0
  );
  const missing = bulletins.reduce(
    (total, bulletin) => total + bulletin.missingCount,
    0
  );
  const averages = bulletins.map((bulletin) => bulletin.average);
  const classAverage = averages.length
    ? round2(averages.reduce((total, value) => total + value, 0) / averages.length)
    : null;

  setText("resultsStudentCount", String(bulletins.length));
  setText("resultsGradeCount", String(validated));
  setText("resultsMissingCount", String(missing));
  setText(
    "resultsClassAverage",
    classAverage === null ? "—" : `${formatAverage(classAverage)} / 20`
  );

  const option = selectedOptionFilter() ? optionById(selectedOptionFilter()) : null;
  setText(
    "bulletinsSub",
    `${plural(bulletins.length, "bulletin", "bulletins")} · ${
      option ? option.name : "Toutes les filières"
    }`
  );
  setText(
    "bulletinsCount",
    plural(bulletins.length, "bulletin", "bulletins")
  );
}

function tableCell(label, className, text) {
  const cell = createEl("td", className, text);
  cell.dataset.label = label;
  return cell;
}

function examChip(entry) {
  const chip = createEl("span", "exam-chip");
  const title = entry.exam.title || "Examen";
  const date = formatDate(entry.exam.date);
  const note = formatAverage(
    entry.status === "validated" ? entry.normalized : 0
  );

  chip.append(
    createEl("span", "exam-chip-title", title),
    createEl("span", "exam-chip-date", date),
    createEl("span", "exam-chip-note", `${note} / 20`)
  );

  if (entry.status === "validated") {
    chip.classList.add("is-validated");
  } else if (entry.status === "pending") {
    chip.classList.add("is-pending");
    chip.title = "Note non validée : elle est comptée 0.";
  } else if (entry.status === "missing") {
    chip.classList.add("is-missing");
    chip.title = "Note manquante : elle est comptée 0.";
  } else {
    chip.classList.add("is-missing");
    chip.title = "Aucune copie déposée : la note est comptée 0.";
  }

  return chip;
}

function buildBulletinCard(bulletin) {
  const card = createEl("article", "bulletin");
  const titleId = `bulletin-title-${bulletin.student.id}`;
  card.setAttribute("aria-labelledby", titleId);

  const head = createEl("header", "bulletin-head");
  const identity = createEl("div", "bulletin-identity");
  const avatar = createEl(
    "span",
    "bulletin-avatar",
    initials(bulletin.student.full_name)
  );
  avatar.setAttribute("aria-hidden", "true");

  const titleWrap = createEl("div", "bulletin-title");
  const title = createEl("h3", "", bulletin.student.full_name || "Étudiant");
  title.id = titleId;
  titleWrap.append(
    title,
    createEl(
      "p",
      "",
      `${bulletin.student.registration_no || "Sans n° d'inscription"} · ${
        bulletin.option
          ? `${bulletin.option.name} (${bulletin.option.code})`
          : "Sans filière"
      }`
    )
  );
  identity.append(avatar, titleWrap);

  const mention = mentionFor(bulletin.average);
  const overall = createEl("div", "bulletin-overall");
  overall.append(
    createEl("span", "bulletin-overall-label", "Moyenne générale"),
    createEl("strong", "", `${formatAverage(bulletin.average)} / 20`),
    createEl("span", `badge ${mention.className}`, mention.label)
  );
  head.append(identity, overall);

  const meta = createEl("div", "bulletin-meta");
  meta.append(
    createEl(
      "span",
      "",
      `${plural(bulletin.subjects.length, "matière", "matières")} · coef. ${formatCoefficient(
        bulletin.totalCoefficient
      )}`
    )
  );
  if (bulletin.missingCount > 0) {
    meta.appendChild(
      createEl(
        "span",
        "badge badge-warning",
        plural(bulletin.missingCount, "note manquante", "notes manquantes")
      )
    );
  }
  if (bulletin.missingCount === 0) {
    meta.appendChild(createEl("span", "badge badge-success", "Bulletin complet"));
  }

  card.append(head, meta);

  if (!bulletin.subjects.length) {
    card.appendChild(
      emptyState({
        icon: "book",
        title: "Aucun examen dans cette filière",
        text: "Publiez un examen dans une matière de la filière pour construire le bulletin.",
      })
    );
    return card;
  }

  const wrap = createEl("div", "bulletin-table-wrap");
  const table = createEl("table", "bulletin-table");
  const caption = createEl(
    "caption",
    "sr-only",
    `Bulletin de ${bulletin.student.full_name || "l'étudiant"}`
  );
  table.appendChild(caption);

  const thead = createEl("thead");
  const headRow = createEl("tr");
  ["Matière", "Coef.", "Examens", "Moyenne / 20", "Points"].forEach(
    (label) => {
      const cell = createEl("th", "", label);
      cell.scope = "col";
      headRow.appendChild(cell);
    }
  );
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = createEl("tbody");
  bulletin.subjects.forEach((subject) => {
    const row = createEl("tr");
    const subjectCell = createEl("th", "bulletin-subject");
    subjectCell.scope = "row";
    subjectCell.append(
      createEl(
        "strong",
        "",
        subject.subject ? subject.subject.name : "Matière inconnue"
      )
    );
    if (subject.subject?.code) {
      subjectCell.appendChild(
        createEl("span", "bulletin-subject-code", subject.subject.code)
      );
    }

    const examsCell = createEl("td", "bulletin-exams-cell");
    examsCell.dataset.label = "Examens";
    const exams = createEl("div", "bulletin-exams");
    if (!subject.entries.length) {
      exams.appendChild(createEl("span", "exam-chip is-empty", "Aucun examen"));
    } else {
      subject.entries.forEach((entry) => exams.appendChild(examChip(entry)));
    }
    examsCell.appendChild(exams);

    row.append(
      subjectCell,
      tableCell("Coef.", "bulletin-coef", formatCoefficient(subject.coefficient)),
      examsCell,
      tableCell(
        "Moyenne / 20",
        "bulletin-average",
        `${formatAverage(subject.average)} / 20`
      ),
      tableCell("Points", "bulletin-points", formatAverage(subject.points))
    );
    tbody.appendChild(row);
  });
  table.appendChild(tbody);

  const tfoot = createEl("tfoot");
  const totalRow = createEl("tr");
  const totalLabel = createEl("th", "", "Total");
  totalLabel.scope = "row";
  totalRow.append(
    totalLabel,
    tableCell(
      "Coef. total",
      "bulletin-coef",
      formatCoefficient(bulletin.totalCoefficient)
    ),
    tableCell(
      "Notes",
      "bulletin-total-missing",
      bulletin.missingCount
        ? plural(bulletin.missingCount, "note manquante", "notes manquantes")
        : bulletin.validatedCount
          ? "Toutes les notes sont validées"
          : "Aucun examen"
    ),
    tableCell(
      "Moyenne",
      "bulletin-average",
      `${formatAverage(bulletin.average)} / 20`
    ),
    tableCell("Points", "bulletin-points", formatAverage(bulletin.totalPoints))
  );
  tfoot.appendChild(totalRow);
  table.appendChild(tfoot);

  wrap.appendChild(table);
  card.appendChild(wrap);
  return card;
}

function renderBulletins(bulletins) {
  const container = document.getElementById("bulletinList");
  if (!container) return;
  container.innerHTML = "";

  if (!bulletins.length) {
    container.appendChild(
      emptyState({
        icon: "award",
        title: "Aucun bulletin à afficher",
        text: "Modifiez la recherche ou les filtres, ou inscrivez des étudiants dans une filière.",
      })
    );
    return;
  }

  bulletins.forEach((bulletin) => {
    container.appendChild(buildBulletinCard(bulletin));
  });
}

function fillOptionFilter() {
  const select = document.getElementById("resultsOptionFilter");
  if (!select) return;
  const previous = select.value;
  select.innerHTML = "";
  select.add(new Option("Toutes les filières", ""));
  [...state.options]
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "fr"))
    .forEach((option) => {
      select.add(new Option(`${option.name} (${option.code})`, option.id));
    });
  if (previous && state.options.some((option) => option.id === previous)) {
    select.value = previous;
  }
}

async function computeAverages(button) {
  const period = state.selectedPeriod;
  const students = matchingStudents().filter((student) => student.option_id);
  if (!students.length) {
    notify("Aucun étudiant à calculer avec les filtres actuels.", "error");
    return;
  }

  setBusy(button, true);
  let success = 0;
  let failed = 0;

  for (const student of students) {
    try {
      await api(
        `/averages/option?student_id=${encodeURIComponent(
          student.id
        )}&option_id=${encodeURIComponent(
          student.option_id
        )}&period=${encodeURIComponent(period)}`,
        { method: "POST" }
      );
      success += 1;
    } catch (error) {
      failed += 1;
      console.warn(`Moyenne non calculée pour ${student.full_name}`, error);
    }
  }

  const { failures } = await loadAverages();
  renderResults();
  setBusy(button, false);

  if (success) {
    notify(
      `${plural(success, "moyenne", "moyennes")} enregistrée${
        success > 1 ? "s" : ""
      } pour ${period}. Les notes manquantes ont été comptées 0.`,
      "success"
    );
  }
  if (failed) {
    notify(
      `${plural(
        failed,
        "étudiant",
        "étudiants"
      )} sans moyenne calculable (filière sans examen ou incohérence).`,
      "info"
    );
  }
  if (failures) {
    notify(
      "Les moyennes sont enregistrées, mais leur rechargement a échoué. Rechargez la page.",
      "error"
    );
  }
}

function bindResultsActions() {
  fillOptionFilter();

  const form = document.getElementById("resultsFilterForm");
  if (form && form.dataset.bound !== "1") {
    form.dataset.bound = "1";
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      renderResults();
    });
  }

  const optionFilter = document.getElementById("resultsOptionFilter");
  if (optionFilter && optionFilter.dataset.bound !== "1") {
    optionFilter.dataset.bound = "1";
    optionFilter.addEventListener("change", renderResults);
  }

  const search = document.getElementById("resultsSearch");
  if (search && search.dataset.bound !== "1") {
    search.dataset.bound = "1";
    search.addEventListener("input", renderResults);
  }

  const missingFilter = document.getElementById("resultsMissingFilter");
  if (missingFilter && missingFilter.dataset.bound !== "1") {
    missingFilter.dataset.bound = "1";
    missingFilter.addEventListener("change", renderResults);
  }

  const sort = document.getElementById("resultsSort");
  if (sort && sort.dataset.bound !== "1") {
    sort.dataset.bound = "1";
    sort.addEventListener("change", renderResults);
  }

  const compute = document.getElementById("computeResultsBtn");
  if (compute && compute.dataset.bound !== "1") {
    compute.dataset.bound = "1";
    compute.addEventListener("click", () => computeAverages(compute));
  }
}

function renderResults() {
  if (!document.getElementById("tab-results")) return;
  if (!state.currentUser || state.currentUser.type === "student") return;

  bindResultsActions();

  const bulletins = sortBulletins(filteredBulletins());
  renderResultStats(bulletins);
  renderBulletins(bulletins);
}

export { computeAverages, renderResults };
