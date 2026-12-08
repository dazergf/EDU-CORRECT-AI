export const API_BASE =
  window.location.origin && window.location.origin !== "null"
    ? window.location.origin
    : "http://localhost:8000";

export const ERROR_MESSAGES = {
  "Invalid credentials": "Email ou mot de passe incorrect.",
  "Email already registered": "Cet email est déjà utilisé par un autre compte.",
  "Password is required": "Le mot de passe est obligatoire.",
  "Institution not found": "Établissement introuvable.",
  "Missing filename": "Le fichier envoyé est invalide.",
  "Failed to fetch": "Impossible de joindre le serveur. Vérifiez que l'API est démarrée.",
};

export function getToken() {
  return localStorage.getItem("access_token");
}

export function setToken(token) {
  localStorage.setItem("access_token", token);
}

export function clearToken() {
  localStorage.removeItem("access_token");
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch (error) {
    throw new Error("Impossible de joindre le serveur. Vérifiez que l'API est démarrée.");
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  if (response.status === 204) return null;
  return response.json();
}

export function parseError(error) {
  try {
    const parsed = JSON.parse(error.message);
    if (parsed && parsed.detail) {
      if (typeof parsed.detail === "string") {
        return ERROR_MESSAGES[parsed.detail] || parsed.detail;
      }
      if (Array.isArray(parsed.detail)) {
        return parsed.detail
          .map((item) => item.msg || "Champ invalide")
          .join(" · ");
      }
    }
  } catch (e) {
    // Not JSON.
  }
  const message = error.message || "Une erreur est survenue.";
  return ERROR_MESSAGES[message] || message;
}

export function showAlert(container, message, type = "error") {
  if (!container) return;
  container.textContent = message;
  container.hidden = false;
  container.classList.remove("alert-success", "alert-error", "alert-info");
  container.classList.add(`alert-${type}`);
}

export function hideAlert(container) {
  if (!container) return;
  container.hidden = true;
  container.textContent = "";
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

export function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function safeNext(raw) {
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch (e) {
    // Keep the raw value.
  }
  try {
    const url = new URL(decoded, window.location.href);
    if (url.origin !== window.location.origin) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch (e) {
    return null;
  }
}

export function initPasswordToggles() {
  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;

    button.addEventListener("click", () => {
      const visible = input.type === "text";
      input.type = visible ? "password" : "text";
      button.setAttribute("aria-pressed", String(!visible));
      button.setAttribute(
        "aria-label",
        visible ? "Afficher le mot de passe" : "Masquer le mot de passe"
      );
      button.querySelector(".eye-open")?.toggleAttribute("hidden", !visible);
      button.querySelector(".eye-off")?.toggleAttribute("hidden", visible);
      input.focus({ preventScroll: true });
    });
  });
}

