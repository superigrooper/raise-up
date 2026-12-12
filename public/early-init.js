window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  window.__RAISE_UP_INSTALL_PROMPT = event;
  window.dispatchEvent(new Event("raiseupinstallprompt"));
});

(() => {
  const applyTheme = (theme) => {
    document.documentElement.classList.remove("dark", "navy", "light");
    document.documentElement.classList.add(theme);
  };

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest("[data-theme-choice]");
    const theme = button?.getAttribute("data-theme-choice");
    if (theme !== "navy" && theme !== "light") return;

    applyTheme(theme);
    if (!window.__RAISE_UP_HYDRATED) {
      window.__RAISE_UP_PENDING_THEME = theme;
    }
  });

  let theme = null;
  try {
    const store = localStorage.getItem("poker-timer");
    if (store) {
      const parsed = JSON.parse(store);
      theme = parsed?.state?.theme ?? null;
    }

    if (theme !== "navy" && theme !== "light") {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "navy"
        : "light";
    }

    applyTheme(theme);
  } catch {
    // Theme initialization must never prevent the application from loading.
  }
})();
