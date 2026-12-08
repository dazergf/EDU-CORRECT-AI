import { API_BASE, ERROR_MESSAGES } from "./config.js";

export function getToken() {
  return localStorage.getItem("access_token");
}

export function clearToken() {
  localStorage.removeItem("access_token");
}

export function redirectToLogin() {
  window.location.replace("./login.html");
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

  if (response.status === 401) {
    clearToken();
    redirectToLogin();
    throw new Error("Session expirée.");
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
        return parsed.detail.map((item) => item.msg || "Champ invalide").join(" · ");
      }
    }
  } catch (e) {
    // Not JSON.
  }
  const message = error.message || "Une erreur est survenue.";
  return ERROR_MESSAGES[message] || message;
}
