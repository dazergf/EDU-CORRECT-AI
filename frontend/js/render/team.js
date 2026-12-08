import {
  institutionStudents,
  institutionTeachers,
  optionById,
  state,
} from "../state.js";
import { api, parseError } from "../api.js";
import { emptyState, focusField, listRow, notify, setBusy } from "../ui.js";

function canDeleteUsers() {
  return state.currentUser?.type === "admin";
}

function deleteUserRow(kind, user, button) {
  const labels = {
    teacher: "cet enseignant",
    student: "cet étudiant",
  };
  if (!window.confirm(`Supprimer ${labels[kind]} « ${user.full_name} » ?`)) {
    return;
  }
  const path = kind === "teacher" ? "teachers" : "students";
  setBusy(button, true);
  api(`/${path}/${user.id}`, { method: "DELETE" })
    .then(() => {
      notify(
        kind === "teacher" ? "Enseignant supprimé." : "Étudiant supprimé.",
        "success"
      );
      window.dispatchEvent(new CustomEvent("educorrect:refresh"));
    })
    .catch((error) => {
      setBusy(button, false);
      notify(parseError(error), "error");
    });
}

function renderStudentOptionSelect() {
  const select = document.getElementById("studentOption");
  if (!select) return;
  const hint = document.getElementById("studentOptionHint");
  const previous = select.value;

  select.innerHTML = "";
  select.add(new Option("Sélectionner une filière", ""));
  state.options.forEach((option) => {
    select.add(new Option(`${option.name} (${option.code})`, option.id));
  });

  if (previous && state.options.some((option) => option.id === previous)) {
    select.value = previous;
  }

  select.disabled = !state.options.length;
  if (hint) hint.hidden = state.options.length > 0;
}

function renderTeachers() {
  const teachers = institutionTeachers();

  const teacherCount = document.getElementById("teacherCount");
  if (teacherCount) teacherCount.textContent = String(teachers.length);

  const teacherList = document.getElementById("teacherList");
  if (teacherList) {
    teacherList.innerHTML = "";
    if (!teachers.length) {
      teacherList.appendChild(
        emptyState({
          icon: "users",
          title: "Aucun enseignant invité",
          text: "Invitez un enseignant pour lui confier la création des examens.",
          actionLabel: "Inviter un enseignant",
          onAction: () => focusField("teacherName"),
        })
      );
    } else {
      teachers.forEach((teacher) => {
        const actions =
          canDeleteUsers() && teacher.id !== state.currentUser.id
            ? [
                {
                  label: "Supprimer",
                  title: "Supprimer cet enseignant",
                  icon: "trash",
                  className: "btn-danger-ghost",
                  onClick: (button) => deleteUserRow("teacher", teacher, button),
                },
              ]
            : [];
        teacherList.appendChild(
          listRow({
            icon: "users",
            title: teacher.full_name,
            meta: `${teacher.email} · N° ${teacher.staff_no}`,
            badge:
              teacher.id === state.currentUser.id
                ? { label: "Vous", className: "badge-primary" }
                : null,
            actions,
          })
        );
      });
    }
  }
}

function renderStudents() {
  const students = institutionStudents();

  const studentCount = document.getElementById("studentCount");
  if (studentCount) studentCount.textContent = String(students.length);

  const studentList = document.getElementById("studentList");
  if (studentList) {
    studentList.innerHTML = "";
    if (!students.length) {
      studentList.appendChild(
        emptyState({
          icon: "user",
          title: "Aucun étudiant inscrit",
          text: "Inscrivez un étudiant et rattachez-le à sa filière.",
          actionLabel: "Inscrire un étudiant",
          onAction: () => focusField("studentName"),
        })
      );
    } else {
      students.forEach((student) => {
        const option = optionById(student.option_id);
        const actions = canDeleteUsers()
          ? [
              {
                label: "Supprimer",
                title: "Supprimer cet étudiant",
                icon: "trash",
                className: "btn-danger-ghost",
                onClick: (button) => deleteUserRow("student", student, button),
              },
            ]
          : [];
        studentList.appendChild(
          listRow({
            icon: "user",
            title: student.full_name,
            meta: `${student.email} · N° ${student.registration_no} · ${
              option ? option.name : "Sans filière"
            }`,
            actions,
          })
        );
      });
    }
  }
}

export { renderStudentOptionSelect, renderTeachers, renderStudents };
