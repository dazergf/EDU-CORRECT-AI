import { api, parseError, reducedMotion, setBusy, showAlert, hideAlert } from "./shared.js";

export function initRegisterPage() {
  const form = document.getElementById("registerForm");
  if (!form) return;

  const alertBox = document.getElementById("authAlert");
  const card = form.closest(".auth-card");
  const progress = document.querySelector(".auth-progress");
  const progressBar = document.getElementById("regProgressBar");
  const successPanel = document.getElementById("registerSuccess");
  const stepFields = [
    document.getElementById("regStep1"),
    document.getElementById("regStep2"),
    document.getElementById("regStep3"),
  ];
  const stepButtons = Array.from(document.querySelectorAll("[data-step-target]"));
  const prevButton = document.getElementById("regPrevBtn");
  const nextButton = document.getElementById("regNextBtn");
  const submitButton = document.getElementById("regSubmitBtn");

  const institutionInput = document.getElementById("regInstitutionName");
  const logoInput = document.getElementById("regLogo");
  const logoDrop = document.getElementById("logoDrop");
  const logoPreview = document.getElementById("logoPreview");
  const logoFileName = document.getElementById("logoFileName");
  const logoRemoveButton = document.getElementById("logoRemoveBtn");

  const nameInput = document.getElementById("regName");
  const emailInput = document.getElementById("regEmail");
  const passwordInput = document.getElementById("regPassword");
  const confirmInput = document.getElementById("regPasswordConfirm");
  const passwordLengthHint = document.getElementById("passwordLengthHint");
  const passwordMatchHint = document.getElementById("passwordMatchHint");

  const uploadIcon =
    '<svg class="icon" aria-hidden="true"><use href="#i-upload"></use></svg>';
  const defaultLogoText = "PNG, JPG ou SVG · 5 Mo maximum";

  let currentStep = 1;
  let logoFile = null;
  let logoObjectUrl = null;

  function setStep(step, options = {}) {
    currentStep = Math.min(3, Math.max(1, step));
    stepFields.forEach((field, index) => {
      if (field) field.hidden = index + 1 !== currentStep;
    });
    stepButtons.forEach((button) => {
      const target = Number(button.dataset.stepTarget);
      button.classList.toggle("is-active", target === currentStep);
      button.classList.toggle("is-done", target < currentStep);
      if (target === currentStep) {
        button.setAttribute("aria-current", "step");
      } else {
        button.removeAttribute("aria-current");
      }
    });
    if (progressBar) {
      progressBar.style.width = `${(currentStep / 3) * 100}%`;
    }
    if (prevButton) prevButton.hidden = currentStep === 1;
    if (nextButton) nextButton.hidden = currentStep === 3;
    if (submitButton) submitButton.hidden = currentStep !== 3;
    hideAlert(alertBox);

    if (options.focus !== false && card) {
      card.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }
  }

  function validateStep(step) {
    if (step === 1) {
      if (!institutionInput.value.trim()) {
        return {
          valid: false,
          message: "Indiquez le nom de votre établissement.",
          field: institutionInput,
        };
      }
    }

    if (step === 2) {
      if (!nameInput.value.trim()) {
        return {
          valid: false,
          message: "Indiquez le nom complet de l'administrateur.",
          field: nameInput,
        };
      }
      if (!emailInput.value.trim() || !emailInput.checkValidity()) {
        return {
          valid: false,
          message: "Saisissez une adresse email professionnelle valide.",
          field: emailInput,
        };
      }
    }

    if (step === 3) {
      if (passwordInput.value.length < 6) {
        return {
          valid: false,
          message: "Le mot de passe doit contenir au moins 6 caractères.",
          field: passwordInput,
        };
      }
      if (passwordInput.value !== confirmInput.value) {
        return {
          valid: false,
          message: "Les deux mots de passe ne correspondent pas.",
          field: confirmInput,
        };
      }
    }

    return { valid: true };
  }

  function showStepError(result) {
    showAlert(alertBox, result.message, "error");
    if (result.field) {
      result.field.setAttribute("aria-invalid", "true");
      result.field.focus({ preventScroll: true });
      result.field.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    }
  }

  function goToStep(step) {
    if (step > currentStep) {
      for (let index = currentStep; index < step; index += 1) {
        const result = validateStep(index);
        if (!result.valid) {
          setStep(index);
          showStepError(result);
          return;
        }
      }
    }
    setStep(step);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} o`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
  }

  function clearLogo() {
    logoFile = null;
    if (logoInput) logoInput.value = "";
    if (logoObjectUrl) {
      URL.revokeObjectURL(logoObjectUrl);
      logoObjectUrl = null;
    }
    if (logoPreview) logoPreview.innerHTML = uploadIcon;
    if (logoFileName) logoFileName.textContent = defaultLogoText;
    if (logoRemoveButton) logoRemoveButton.hidden = true;
    logoDrop?.classList.remove("has-file");
  }

  function handleLogoFile(file) {
    if (!file) {
      clearLogo();
      return;
    }
    if (!file.type.startsWith("image/")) {
      showStepError({
        message: "Le logo doit être une image (PNG, JPG ou SVG).",
        field: logoInput,
      });
      clearLogo();
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showStepError({
        message: "Le logo ne doit pas dépasser 5 Mo.",
        field: logoInput,
      });
      clearLogo();
      return;
    }

    logoFile = file;
    if (logoObjectUrl) URL.revokeObjectURL(logoObjectUrl);
    logoObjectUrl = URL.createObjectURL(file);
    if (logoPreview) {
      logoPreview.innerHTML = "";
      const image = document.createElement("img");
      image.src = logoObjectUrl;
      image.alt = "Aperçu du logo";
      logoPreview.appendChild(image);
    }
    if (logoFileName) {
      logoFileName.textContent = `${file.name} · ${formatBytes(file.size)}`;
    }
    if (logoRemoveButton) logoRemoveButton.hidden = false;
    logoDrop?.classList.add("has-file");
    logoInput?.removeAttribute("aria-invalid");
    hideAlert(alertBox);
  }

  function updatePasswordHints() {
    const password = passwordInput.value;
    const confirm = confirmInput.value;

    if (passwordLengthHint) {
      passwordLengthHint.classList.toggle("is-valid", password.length >= 6);
    }

    if (passwordMatchHint) {
      passwordMatchHint.classList.remove("is-valid", "is-error");
      if (!confirm) {
        passwordMatchHint.textContent =
          "Les deux mots de passe doivent être identiques.";
      } else if (password === confirm) {
        passwordMatchHint.textContent = "Les mots de passe correspondent.";
        passwordMatchHint.classList.add("is-valid");
      } else {
        passwordMatchHint.textContent = "Les mots de passe ne correspondent pas.";
        passwordMatchHint.classList.add("is-error");
      }
    }
  }

  nextButton?.addEventListener("click", () => {
    const result = validateStep(currentStep);
    if (!result.valid) {
      showStepError(result);
      return;
    }
    setStep(currentStep + 1);
  });

  prevButton?.addEventListener("click", () => {
    setStep(currentStep - 1);
  });

  stepButtons.forEach((button) => {
    button.addEventListener("click", () => {
      goToStep(Number(button.dataset.stepTarget));
    });
  });

  form.addEventListener("input", (event) => {
    if (event.target instanceof HTMLElement) {
      event.target.removeAttribute("aria-invalid");
    }
    hideAlert(alertBox);
    updatePasswordHints();
  });

  logoInput?.addEventListener("change", () => {
    handleLogoFile(logoInput.files ? logoInput.files[0] : null);
  });

  logoRemoveButton?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    clearLogo();
  });

  ["dragenter", "dragover"].forEach((type) => {
    logoDrop?.addEventListener(type, (event) => {
      event.preventDefault();
      logoDrop.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach((type) => {
    logoDrop?.addEventListener(type, (event) => {
      event.preventDefault();
      logoDrop.classList.remove("is-dragover");
    });
  });

  logoDrop?.addEventListener("click", (event) => {
    if (event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    logoInput?.click();
  });

  logoDrop?.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    try {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      logoInput.files = transfer.files;
    } catch (e) {
      // The File object is still used for the preview and the upload.
    }
    handleLogoFile(file);
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    for (let step = 1; step <= 3; step += 1) {
      const result = validateStep(step);
      if (!result.valid) {
        setStep(step);
        showStepError(result);
        return;
      }
    }

    hideAlert(alertBox);
    setBusy(submitButton, true);

    const file = logoFile || (logoInput.files ? logoInput.files[0] : null);

    try {
      let institutionLogoUrl = null;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploaded = await api("/files/upload", {
          method: "POST",
          body: formData,
        });
        institutionLogoUrl = uploaded.url;
      }

      const institution = await api("/institutions/", {
        method: "POST",
        body: JSON.stringify({
          name: institutionInput.value.trim(),
          logo_url: institutionLogoUrl,
        }),
      });

      await api("/auth/register/admin", {
        method: "POST",
        body: JSON.stringify({
          full_name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          password: passwordInput.value,
          institution_id: institution.id,
        }),
      });

      form.hidden = true;
      if (progress) progress.hidden = true;
      if (successPanel) successPanel.hidden = false;
      card?.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "start",
      });
      window.setTimeout(() => {
        window.location.assign("./login.html?registered=1");
      }, 2200);
    } catch (error) {
      showAlert(alertBox, `Inscription échouée : ${parseError(error)}`, "error");
      setBusy(submitButton, false);
      alertBox?.scrollIntoView({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    }
  });

  setStep(1, { focus: false });
  updatePasswordHints();
}

