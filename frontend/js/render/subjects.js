import { state } from "../state.js";
import { emptyState, focusField, listRow, plural } from "../ui.js";

function renderSubjects() {
  const container = document.getElementById("subjectList");
  const count = document.getElementById("subjectCount");
  if (count) count.textContent = String(state.subjects.length);
  if (!container) return;

  container.className = "data-list subject-list";
  container.innerHTML = "";

  if (!state.subjects.length) {
    const row = document.createElement("li");
    row.appendChild(
      emptyState({
        icon: "book",
        title: "Aucune matière pour le moment",
        text: "Ajoutez les matières enseignées dans votre établissement.",
        actionLabel: "Créer une matière",
        onAction: () => focusField("subjectName"),
      })
    );
    container.appendChild(row);
    return;
  }

  state.subjects.forEach((subject) => {
    const usage = state.optionSubjects.filter(
      (link) => link.subject_id === subject.id
    ).length;
    container.appendChild(
      listRow({
        tag: "li",
        icon: "book",
        title: subject.name,
        meta: plural(usage, "filière", "filières"),
        badge: { label: subject.code, className: "badge" },
      })
    );
  });
}

export { renderSubjects };
