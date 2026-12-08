import { api, clearToken, getToken, redirectToLogin } from "./api.js";
import {
  loadAllData,
  loadInstitution,
  state,
  isOnboardingDismissed,
  setOnboardingDismissed,
} from "./state.js";
import { focusField, notify, reducedMotion } from "./ui.js";
import { fallbackTab, setPageLifecycle, showTab, tabAllowed } from "./navigation.js";
import { buildOnboardingSteps, createExamFromOption, renderAll } from "./render.js";
import { initForms } from "./forms.js";

const appView = document.getElementById("appView");
const authRedirect = document.getElementById("authRedirect");
const bootScreen = document.getElementById("bootScreen");
const logoutBtn = document.getElementById("logoutBtn");
const mobileLogoutBtn = document.getElementById("mobileLogoutBtn");

function applyRoleUI() {
  const role = state.currentUser?.type || "teacher";
  document.querySelectorAll("[data-roles]").forEach((element) => {
    const roles = (element.dataset.roles || "").split(/\s+/).filter(Boolean);
    element.hidden = !roles.includes(role);
  });
  document.querySelectorAll("[data-admin-only]").forEach((element) => {
    element.hidden = role !== "admin";
  });

  [".side-nav", ".bottom-nav"].forEach((selector) => {
    const nav = document.querySelector(selector);
    if (!nav) return;
    const visible = Array.from(nav.querySelectorAll("[data-roles]")).filter(
      (element) => !element.hidden
    ).length;
    if (nav.classList.contains("bottom-nav")) {
      nav.style.gridTemplateColumns = `repeat(${Math.max(visible, 1)}, minmax(0, 1fr))`;
    }
  });
}

async function showApp() {
  applyRoleUI();
  if (authRedirect) authRedirect.hidden = true;
  if (bootScreen) bootScreen.hidden = true;
  if (appView) appView.hidden = false;

  const hash = window.location.hash.replace("#", "");
  await showTab(hash && tabAllowed(hash) ? hash : fallbackTab(), {
    updateHash: false,
    scroll: false,
  });

  await loadInstitution();
  const { failures } = await loadAllData();
  renderAll();

  if (failures) {
    notify("Certaines données n'ont pas pu être chargées.", "error");
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("welcome") === "1") {
    notify("Bienvenue ! Finalisez la configuration de votre établissement.", "success");
    try {
      window.history.replaceState(null, "", `${window.location.pathname}#overview`);
    } catch (e) {
      // Ignore.
    }
  }
}

function initNavigation() {
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const navigationButton = event.target.closest(".tab-btn[data-tab]");
    if (navigationButton) {
      event.preventDefault();
      if (tabAllowed(navigationButton.dataset.tab)) {
        void showTab(navigationButton.dataset.tab);
      }
      return;
    }

    const goto = event.target.closest("[data-goto]");
    if (goto) {
      event.preventDefault();
      void showTab(goto.dataset.goto);
      return;
    }

    const retry = event.target.closest("[data-retry-tab]");
    if (retry) void showTab(retry.dataset.retryTab);
  });

  window.addEventListener("popstate", () => {
    const tab = window.location.hash.slice(1);
    void showTab(tabAllowed(tab) ? tab : fallbackTab(), {
      updateHash: false,
      scroll: true,
    });
  });
}

function scrollToOnboarding() {
  document.getElementById("onboardingPanel")?.scrollIntoView({
    behavior: reducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

function initActions() {
  const heroPrimary = document.getElementById("heroPrimaryBtn");
  const heroSecondary = document.getElementById("heroSecondaryBtn");
  const dismissButton = document.getElementById("dismissOnboardingBtn");
  const reopenButton = document.getElementById("reopenOnboardingBtn");
  const onboardingSteps = document.getElementById("onboardingSteps");
  const createExamButton = document.getElementById("createExamFromOptionBtn");
  const newExamButton = document.getElementById("newExamBtn");

  heroPrimary?.dataset.bound !== "1" && heroPrimary?.addEventListener("click", () => {
    const completed = buildOnboardingSteps().filter((step) => step.done).length;
    if (completed === 5) {
      void showTab("exams").then(() => {
        window.dispatchEvent(new CustomEvent("educorrect:new-exam"));
        focusField("examTitle");
      });
      return;
    }
    if (isOnboardingDismissed()) {
      setOnboardingDismissed(false);
      renderAll();
    }
    scrollToOnboarding();
  });

  if (heroPrimary) heroPrimary.dataset.bound = "1";
  heroSecondary?.dataset.bound !== "1" && heroSecondary?.addEventListener("click", () => showTab("options"));
  if (heroSecondary) heroSecondary.dataset.bound = "1";

  dismissButton?.dataset.bound !== "1" && dismissButton?.addEventListener("click", () => {
    setOnboardingDismissed(true);
    renderAll();
    notify("Vous pouvez reprendre la mise en route depuis la vue d'ensemble.", "info");
  });

  if (dismissButton) dismissButton.dataset.bound = "1";
  reopenButton?.dataset.bound !== "1" && reopenButton?.addEventListener("click", () => {
    setOnboardingDismissed(false);
    renderAll();
    scrollToOnboarding();
  });

  if (reopenButton) reopenButton.dataset.bound = "1";
  onboardingSteps?.dataset.bound !== "1" && onboardingSteps?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-step-action]");
    if (!button) return;

    const tab = button.dataset.stepAction;
    const focus = button.dataset.stepFocus;

    if (
      tab === "options" &&
      focus === "optionSubjectSelect" &&
      !state.selectedOptionId &&
      state.options.length
    ) {
      state.selectedOptionId = state.options[0].id;
      renderAll();
    }

    showTab(tab);
    if (focus) focusField(focus);
  });
  if (onboardingSteps) onboardingSteps.dataset.bound = "1";

  if (createExamButton && createExamButton.dataset.bound !== "1") {
    createExamButton.dataset.bound = "1";
    createExamButton.addEventListener("click", createExamFromOption);
  }
  if (newExamButton && newExamButton.dataset.bound !== "1") {
    newExamButton.dataset.bound = "1";
    newExamButton.addEventListener("click", () => {
      void showTab("exams").then(() => {
        window.dispatchEvent(new CustomEvent("educorrect:new-exam"));
        focusField("examTitle");
      });
    });
  }

  if (!window.__educorrectRefreshBound) {
    window.__educorrectRefreshBound = true;
    window.addEventListener("educorrect:refresh", async () => {
      const { failures } = await loadAllData();
      renderAll();
      if (failures) {
        notify("Certaines données n'ont pas pu être chargées.", "error");
      }
    });
  }

  if (logoutBtn && logoutBtn.dataset.bound !== "1") {
    logoutBtn.dataset.bound = "1";
    logoutBtn.addEventListener("click", () => {
      clearToken();
      redirectToLogin();
    });
  }
  if (mobileLogoutBtn && mobileLogoutBtn.dataset.bound !== "1") {
    mobileLogoutBtn.dataset.bound = "1";
    mobileLogoutBtn.addEventListener("click", () => {
      clearToken();
      redirectToLogin();
    });
  }
}

async function bootstrap() {
  if (!getToken()) {
    redirectToLogin();
    return;
  }
  try {
    state.currentUser = await api("/auth/me");
    await showApp();
  } catch (error) {
    console.error(error);
    clearToken();
    redirectToLogin();
  }
}

setPageLifecycle(() => {
  renderAll();
  initForms();
  initActions();
  applyRoleUI();
});

initNavigation();
bootstrap();
