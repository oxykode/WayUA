/**
 * Перемикач світлої/темної теми.
 * Початковий клас .dark на <html> ставить короткий скрипт у <head> кожної сторінки (до першого кадру),
 * тут — лише кнопка, збереження вибору в localStorage й реакція на зміну системної теми.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "wayua-theme";
  const root = document.documentElement;
  const systemQuery = window.matchMedia("(prefers-color-scheme: dark)");

  const readStored = () => {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (error) {
      return null; // приватний режим або заблоковане сховище
    }
  };

  const store = (theme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (error) {
      /* вибір діє до закриття вкладки */
    }
  };

  const t = (text) => (window.WayI18n ? window.WayI18n.t(text) : text);
  const buttons = document.querySelectorAll(".theme-toggle");

  const render = () => {
    const isDark = root.classList.contains("dark");
    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(isDark));
      button.setAttribute("aria-label", t(isDark ? "Перемкнути на світлу тему" : "Перемкнути на темну тему"));
    });
  };

  const apply = (theme) => {
    root.classList.toggle("dark", theme === "dark");
    render();
  };

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const next = root.classList.contains("dark") ? "light" : "dark";
      store(next);
      apply(next);
    });
  });

  // Якщо користувач сам не обирав тему, стежимо за системною.
  systemQuery.addEventListener("change", (event) => {
    if (!readStored()) {
      apply(event.matches ? "dark" : "light");
    }
  });

  // Синхронізація між вкладками.
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) {
      apply(readStored() || (systemQuery.matches ? "dark" : "light"));
    }
  });

  document.addEventListener("wayua:langchange", render);

  render();
})();
