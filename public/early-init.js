window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  window.__RAISE_UP_INSTALL_PROMPT = event;
  window.dispatchEvent(new Event("raiseupinstallprompt"));
});

(function () {
  function applyTheme(theme) {
    document.documentElement.classList.remove("dark", "navy", "light");
    document.documentElement.classList.add(theme);
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;

    var button = target.closest("[data-theme-choice]");
    if (!button) return;

    var theme = button.getAttribute("data-theme-choice");
    if (theme !== "navy" && theme !== "light") return;

    applyTheme(theme);
    if (!window.__RAISE_UP_HYDRATED) {
      window.__RAISE_UP_PENDING_THEME = theme;
    }
  });

  try {
    var theme = null;
    var store = localStorage.getItem("poker-timer");
    if (store) {
      var parsed = JSON.parse(store);
      theme = parsed?.state?.theme ?? null;
    }

    if (theme !== "navy" && theme !== "light") {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "navy"
        : "light";
    }

    applyTheme(theme);
  } catch (error) {
    // Theme initialization must never prevent the application from loading.
  }
})();
