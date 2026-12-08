import { defaultTabFor, isTabAllowed, TAB_TITLES } from "./config.js";
import { state } from "./state.js";

const fragmentCache = new Map();
let activeNavigation = 0;
let pageLifecycle = () => {};

export function tabAllowed(tabName) {
  if (!TAB_TITLES[tabName]) return false;
  if (!state.currentUser) return true;
  return isTabAllowed(tabName, state.currentUser.type);
}

export function fallbackTab() {
  return defaultTabFor(state.currentUser?.type);
}

export function setPageLifecycle(callback) {
  pageLifecycle = callback;
}

async function loadFragment(tabName) {
  if (!fragmentCache.has(tabName)) {
    const request = fetch(`./pages/${tabName}.html`, {
      headers: { "X-Requested-With": "XMLHttpRequest" },
    });
    const fragment = request.then(async (response) => {
        if (!response.ok) throw new Error(`Impossible de charger ${tabName}`);
        return response.text();
      }).catch((error) => {
        fragmentCache.delete(tabName);
        throw error;
      });
    fragmentCache.set(tabName, fragment);
  }
  return fragmentCache.get(tabName);
}

export async function showTab(tabName, options = {}) {
  if (!tabAllowed(tabName)) tabName = fallbackTab();
  const mount = document.getElementById("appMount");
  if (!mount) return;
  const navigationId = ++activeNavigation;

  try {
    const fragment = await loadFragment(tabName);
    if (navigationId !== activeNavigation) return;
    mount.innerHTML = fragment;
  } catch (error) {
    if (navigationId !== activeNavigation) return;
    console.error(error);
    mount.innerHTML =
      '<section class="tab-panel"><div class="panel"><strong>Impossible de charger cette page.</strong><p class="panel-sub">Vérifiez votre connexion, puis réessayez.</p><button class="btn btn-secondary" type="button" data-retry-tab="' +
      tabName +
      '">Réessayer</button></div></section>';
    document.title = `${TAB_TITLES[tabName]} — EDU-CORRECT-AI`;
    return;
  }

  document.querySelectorAll(".tab-btn").forEach((button) => {
    const active = button.dataset.tab === tabName;
    button.classList.toggle("active", active);
    if (active) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  document.title = `${TAB_TITLES[tabName]} — EDU-CORRECT-AI`;

  if (options.updateHash !== false) {
    try {
      window.history.pushState(null, "", `#${tabName}`);
    } catch (e) {
      // file:// or sandboxed contexts.
    }
  }

  if (options.scroll !== false) {
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  pageLifecycle(tabName);
}
