const API_BASE = window.location.origin && window.location.origin !== "null"
  ? window.location.origin
  : "http://localhost:8000";

const statusText = document.getElementById("statusText");

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || response.statusText);
  }
  if (response.status === 204) return null;
  return response.json();
}

document.getElementById("adminRegisterForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  statusText.textContent = "Création en cours...";
  try {
    const institution = await api("/institutions/", {
      method: "POST",
      body: JSON.stringify({ name: document.getElementById("institutionName").value }),
    });

    await api("/auth/register/admin", {
      method: "POST",
      body: JSON.stringify({
        full_name: document.getElementById("adminName").value,
        email: document.getElementById("adminEmail").value,
        password: document.getElementById("adminPassword").value,
        institution_id: institution.id,
      }),
    });

    statusText.textContent = `Institution et compte administrateur créés. ID institution : ${institution.id}`;
  } catch (error) {
    console.error(error);
    statusText.textContent = `Erreur : ${error.message}`;
  }
});
