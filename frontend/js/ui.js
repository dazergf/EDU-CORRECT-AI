import { API_BASE, ROLE_LABELS } from "./config.js";

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function setBusy(button, busy) {
  if (!button) return;
  button.disabled = busy;
  button.classList.toggle("is-busy", busy);
  if (busy) {
    button.setAttribute("aria-busy", "true");
  } else {
    button.removeAttribute("aria-busy");
  }
}

export function createEl(tag, className = "", text = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

export function createIcon(name) {
  const wrapper = createEl("span", "icon");
  wrapper.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#i-${name}`);
  svg.appendChild(use);
  wrapper.appendChild(svg);
  return wrapper;
}

function removeToast(toast) {
  if (!toast || !toast.parentNode) return;
  toast.classList.remove("is-visible");
  window.setTimeout(() => toast.remove(), 180);
}

export function notify(message, type = "info") {
  const toastRegion = document.getElementById("toastRegion");
  if (!toastRegion) return;
  const toast = createEl("div", `toast toast-${type}`);
  toast.setAttribute("role", type === "error" ? "alert" : "status");

  const iconName =
    type === "success" ? "check-circle" : type === "error" ? "alert-circle" : "info";
  const icon = createEl("span", "toast-icon");
  icon.appendChild(createIcon(iconName));
  toast.appendChild(icon);

  toast.appendChild(createEl("p", "", message));

  const close = createEl("button", "toast-close");
  close.type = "button";
  close.setAttribute("aria-label", "Fermer la notification");
  close.appendChild(createIcon("x"));
  close.addEventListener("click", () => removeToast(toast));
  toast.appendChild(close);

  toastRegion.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  window.setTimeout(() => removeToast(toast), 5000);
}

export function initials(name) {
  if (!name) return "—";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "—";
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function roleLabel(type) {
  return ROLE_LABELS[type] || type || "—";
}

export function firstName(name) {
  if (!name) return "";
  return name.trim().split(/\s+/)[0];
}

export function formatDate(value) {
  if (!value) return "Date à définir";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatMarks(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return "—";
  return `${number} pts`;
}

export function formatCoefficient(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return String(value ?? "—");
  return new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 2,
  }).format(number);
}

export function plural(count, singular, pluralForm) {
  return `${count} ${count > 1 ? pluralForm : singular}`;
}

export function focusField(id) {
  const field = document.getElementById(id);
  if (!field) return;
  window.setTimeout(() => {
    field.focus({ preventScroll: true });
    field.scrollIntoView({
      behavior: reducedMotion() ? "auto" : "smooth",
      block: "center",
    });
  }, 80);
}

export function emptyState({ icon, title, text, actionLabel, onAction }) {
  const wrapper = createEl("div", "empty-state");
  const iconWrapper = createEl("span", "empty-icon");
  iconWrapper.setAttribute("aria-hidden", "true");
  iconWrapper.appendChild(createIcon(icon));
  wrapper.append(iconWrapper, createEl("strong", "", title), createEl("p", "", text));
  if (actionLabel && onAction) {
    const button = createEl("button", "btn btn-secondary btn-sm", actionLabel);
    button.type = "button";
    button.addEventListener("click", onAction);
    wrapper.appendChild(button);
  }
  return wrapper;
}

export function listRow({ icon, title, meta, badge, tag = "div", actions = [] }) {
  const row = createEl(tag, "list-row");
  const iconWrapper = createEl("span", "list-icon");
  iconWrapper.setAttribute("aria-hidden", "true");
  iconWrapper.appendChild(createIcon(icon));
  const copy = createEl("div", "list-copy");
  copy.append(createEl("strong", "", title), createEl("span", "", meta));
  row.append(iconWrapper, copy);
  if (badge) {
    row.appendChild(createEl("span", `badge ${badge.className || ""}`.trim(), badge.label));
  }
  if (actions.length) {
    const group = createEl("div", "list-row-actions");
    actions.forEach((action) => {
      const button = createEl("button", `icon-btn ${action.className || ""}`.trim());
      button.type = "button";
      button.title = action.title || action.label;
      button.setAttribute("aria-label", action.title || action.label);
      button.appendChild(createIcon(action.icon || "x"));
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        action.onClick(button);
      });
      group.appendChild(button);
    });
    row.appendChild(group);
  }
  return row;
}

export function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

export function renderLogo(id, institution) {
  const container = document.getElementById(id);
  if (!container) return;
  container.innerHTML = "";
  if (institution && institution.logo_url) {
    const image = document.createElement("img");
    const logoUrl = institution.logo_url.startsWith("/")
      ? `${API_BASE}${institution.logo_url}`
      : institution.logo_url;
    image.src = logoUrl;
    image.alt = institution.name ? `Logo de ${institution.name}` : "";
    image.addEventListener("error", () => {
      container.innerHTML = "";
      container.appendChild(createIcon("school"));
    });
    container.appendChild(image);
  } else {
    container.appendChild(createIcon("school"));
  }
}
