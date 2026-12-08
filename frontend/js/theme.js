/* Theme toggle: dark (default) / light, persisted in localStorage. */
(function () {
  var STORAGE_KEY = "educorrect-theme";

  function systemTheme() {
    try {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch (e) {
      return "dark";
    }
  }

  function storedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    var isDark = theme === "dark";
    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      var icon = isDark ? "sun" : "moon";
      var label = isDark ? "Passer en mode clair" : "Passer en mode sombre";
      btn.innerHTML =
        '<svg class="icon theme-icon" aria-hidden="true"><use href="#i-' +
        icon +
        '"></use></svg><span class="theme-label">' +
        (isDark ? "Clair" : "Sombre") +
        "</span>";
      btn.setAttribute("aria-pressed", String(!isDark));
      btn.setAttribute("aria-label", isDark ? "Passer en mode clair" : "Passer en mode sombre");
      btn.setAttribute("title", isDark ? "Mode clair" : "Mode sombre");
    });
  }

  function init() {
    var t = storedTheme();
    if (!t) t = document.documentElement.dataset.theme || "dark";
    applyTheme(t);

    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch (e) {}
        applyTheme(next);
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
