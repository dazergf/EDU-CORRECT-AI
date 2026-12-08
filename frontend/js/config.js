export const API_BASE =
  window.location.origin && window.location.origin !== "null"
    ? window.location.origin
    : "http://localhost:8000";

export const TAB_TITLES = {
  overview: "Vue d'ensemble",
  options: "Filières",
  subjects: "Matières",
  exams: "Examens",
  results: "Résultats",
  students: "Étudiants",
  team: "Équipe",
  student: "Mon espace",
};

export const TAB_ROLES = {
  overview: ["admin", "teacher"],
  options: ["admin", "teacher"],
  subjects: ["admin", "teacher"],
  exams: ["admin", "teacher"],
  results: ["admin", "teacher"],
  students: ["admin", "teacher"],
  team: ["admin", "teacher"],
  student: ["student"],
};

export const ROLE_LABELS = {
  teacher: "Enseignant",
  admin: "Administrateur",
  student: "Étudiant",
};

export const STATUS_INFO = {
  DRAFT: { label: "Brouillon", className: "badge-warning" },
  PUBLISHED: { label: "Publié", className: "badge-success" },
  CLOSED: { label: "Clôturé", className: "badge-info" },
  ARCHIVED: { label: "Archivé", className: "badge" },
};

export const ERROR_MESSAGES = {
  "Invalid credentials": "Email ou mot de passe incorrect.",
  "Email already registered": "Cet email est déjà utilisé par un autre compte.",
  "Teachers may only create exams": "Votre compte ne permet pas cette action.",
  "Teachers may only create exams for themselves":
    "Un enseignant ne peut créer un examen que pour lui-même.",
  "Insufficient permissions": "Votre compte ne permet pas cette action.",
  "Administrators only": "Cette action est réservée aux administrateurs.",
  "Link already exists": "Cette matière est déjà associée à la filière.",
  "Option not found": "Filière introuvable.",
  "Subject not found": "Matière introuvable.",
  "Teacher not found": "Enseignant introuvable.",
  "Student not found": "Étudiant introuvable.",
  "Institution not found": "Établissement introuvable.",
  "Exam not found": "Examen introuvable.",
  "Submission not found": "Copie introuvable.",
  "Exam grade not found": "Note introuvable.",
  "Grade already exists": "Une note existe déjà pour cette copie.",
  "Submission already exists": "Vous avez déjà déposé une copie pour cet examen.",
  "Correction reference is not available":
    "Le corrigé de référence n'est pas encore prêt.",
  "Reference has already been analyzed":
    "Le corrigé a déjà été analysé. Relancez l'analyse si nécessaire.",
  "No validated grades found for this student and subject":
    "Aucune note validée pour cet étudiant dans cette matière.",
  "No validated subject averages found for this option":
    "Aucune moyenne de matière validée pour cette filière.",
  "No subjects linked to this option":
    "Aucune matière n'est associée à cette filière.",
  "No exams found for this subject":
    "Aucun examen n'est disponible pour cette matière.",
  "No exams linked to this option":
    "Aucun examen n'est disponible pour les matières de cette filière.",
  "Subject is not linked to the student's option":
    "Cette matière n'est pas associée à la filière de l'étudiant.",
  "Student does not belong to this option":
    "L'étudiant n'appartient pas à cette filière.",
  "Students may only submit submissions":
    "Votre compte étudiant permet uniquement de déposer des copies.",
  "Password is required": "Le mot de passe est obligatoire.",
  "Correction guide not found": "Corrigé introuvable.",
  "Question not found": "Question introuvable.",
  "Document not found": "Document introuvable.",
  "File exceeds 10 MB": "Le fichier ne doit pas dépasser 10 Mo.",
  "Unsupported file type": "Ce type de fichier n'est pas pris en charge.",
};

export function isTabAllowed(tab, role) {
  const roles = TAB_ROLES[tab];
  return Boolean(roles && roles.includes(role));
}

export function defaultTabFor(role) {
  return role === "student" ? "student" : "overview";
}

export function defaultPeriod() {
  const now = new Date();
  const startYear = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-S1`;
}
