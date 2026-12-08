import {
  API_BASE,
  parseError,
  safeNext,
  setBusy,
  setToken,
  showAlert,
  hideAlert,
} from "./shared.js";

export function initLoginPage() {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const alertBox = document.getElementById("authAlert");
  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const submitButton = form.querySelector('button[type="submit"]');
  const params = new URLSearchParams(window.location.search);

  if (params.get("registered") === "1") {
    showAlert(
      alertBox,
      "Votre établissement est créé. Connectez-vous pour finaliser la configuration.",
      "success"
    );
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAlert(alertBox);

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    if (!email || !emailInput.checkValidity()) {
      showAlert(alertBox, "Saisissez une adresse email valide.", "error");
      emailInput.focus();
      return;
    }
    if (!password) {
      showAlert(alertBox, "Saisissez votre mot de passe.", "error");
      passwordInput.focus();
      return;
    }

    setBusy(submitButton, true);
    try {
      const body = new URLSearchParams();
      body.append("username", email);
      body.append("password", password);

      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!response.ok) throw new Error(await response.text());

      const data = await response.json();
      setToken(data.access_token);

      const next = safeNext(params.get("next"));
      const target =
        next ||
        (params.get("registered") === "1"
          ? "./index.html?welcome=1"
          : "./index.html");
      window.location.assign(target);
    } catch (error) {
      showAlert(alertBox, `Connexion échouée : ${parseError(error)}`, "error");
      setBusy(submitButton, false);
      passwordInput.focus();
    }
  });
}

