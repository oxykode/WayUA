/**
 * Перемикання мови інтерфейсу UA ↔ EN.
 *
 * Українська — мова розмітки (її бачать пошукові системи й користувачі без JS), тому словник потрібен лише для
 * англійської й завантажується тільки тоді (data/i18n-en.json). Ключ словника — український текст.
 * Статичний текст сторінки замінює обхід DOM; динамічні блоки (калькулятор, каталог, помилки форм)
 * позначені data-i18n-skip і перемальовуються своїми модулями на подію "wayua:langchange".
 * Вибір мови зберігається в localStorage ("wayua-lang").
 */
(function () {
  "use strict";

  const STORAGE_KEY = "wayua-lang";
  const DICT_URL = "data/i18n-en.json";
  const LANGS = ["uk", "en"];
  const ATTRIBUTES = ["aria-label", "placeholder", "title", "alt", "data-caption"];
  const root = document.documentElement;

  const readStored = () => {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return LANGS.includes(value) ? value : null;
    } catch (error) {
      return null; // приватний режим або заблоковане сховище
    }
  };

  const store = (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      /* вибір діє до закриття вкладки */
    }
  };

  let lang = readStored() || "uk";
  let dictionary = null;

  const normalize = (text) => text.replace(/\s+/g, " ").trim();
  const format = (text, vars) => (vars ? text.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match)) : text);

  /** Переклад рядка за українським оригіналом; {name} підставляється зі vars. */
  function t(source, vars) {
    const translated = lang === "en" && dictionary && Object.prototype.hasOwnProperty.call(dictionary, source)
      ? dictionary[source]
      : source;
    return format(translated, vars);
  }

  const locale = () => (lang === "en" ? "en-US" : "uk-UA");

  /* ---------- Обхід DOM ---------- */
  const originals = new WeakMap(); // вузол або елемент → початковий (український) текст / атрибути

  const lookup = (text) => {
    const key = normalize(text);
    return key && Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : null;
  };

  function translateElementAttributes(element) {
    let saved = originals.get(element);
    // Зображення з текстом усередині (hero-схема) має окремий англійський файл.
    if (element.hasAttribute("data-src-en")) {
      if (!saved) {
        saved = {};
        originals.set(element, saved);
      }
      if (!("src" in saved)) saved.src = element.getAttribute("src");
      element.setAttribute("src", lang === "en" ? element.getAttribute("data-src-en") : saved.src);
    }
    ATTRIBUTES.forEach((name) => {
      if (!element.hasAttribute(name)) return;
      if (!saved) {
        saved = {};
        originals.set(element, saved);
      }
      if (!(name in saved)) saved[name] = element.getAttribute(name);
      const translated = lang === "en" ? lookup(saved[name]) : null;
      element.setAttribute(name, translated || saved[name]);
    });
  }

  function translateTextNode(node) {
    if (!originals.has(node)) originals.set(node, node.nodeValue);
    const original = originals.get(node);
    const translated = lang === "en" ? lookup(original) : null;
    if (!translated) {
      node.nodeValue = original;
      return;
    }
    const lead = original.slice(0, original.length - original.trimStart().length);
    const trail = original.slice(original.trimEnd().length);
    node.nodeValue = lead + translated + trail;
  }

  function translateDom() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toUpperCase();
          if (node.hasAttribute("data-i18n-skip") || tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "SVG") {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        translateElementAttributes(node);
      } else if (node.nodeValue.trim()) {
        translateTextNode(node);
      }
      node = walker.nextNode();
    }
  }

  function translateHead() {
    if (!originals.has(document)) originals.set(document, { title: document.title });
    const saved = originals.get(document);
    document.title = (lang === "en" && lookup(saved.title)) || saved.title;

    const description = document.querySelector('meta[name="description"]');
    if (description) {
      if (!("description" in saved)) saved.description = description.getAttribute("content");
      description.setAttribute("content", (lang === "en" && lookup(saved.description)) || saved.description);
    }
  }

  /* ---------- Кнопки UA | EN ---------- */
  const ACTIVE = ["bg-brand-primary", "text-brand-accent"];
  const INACTIVE = ["text-copy-secondary", "dark:text-slate-400"];

  function renderButtons() {
    document.querySelectorAll("[data-lang]").forEach((button) => {
      const active = button.dataset.lang === lang;
      button.setAttribute("aria-pressed", String(active));
      button.classList.remove(...(active ? INACTIVE : ACTIVE));
      button.classList.add(...(active ? ACTIVE : INACTIVE));
    });
  }

  function applyLanguage() {
    root.lang = lang;
    translateDom();
    translateHead();
    renderButtons();
    root.classList.remove("i18n-pending");
    document.dispatchEvent(new CustomEvent("wayua:langchange", { detail: { lang } }));
  }

  /* ---------- Завантаження словника ---------- */
  let dictionaryPromise = null;

  function loadDictionary() {
    if (dictionary) return Promise.resolve(dictionary);
    if (!dictionaryPromise) {
      dictionaryPromise = fetch(DICT_URL, { headers: { Accept: "application/json" } })
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.json();
        })
        .then((data) => {
          dictionary = data;
          return data;
        })
        .catch((error) => {
          dictionaryPromise = null;
          throw error;
        });
    }
    return dictionaryPromise;
  }

  async function setLanguage(next) {
    if (!LANGS.includes(next) || next === lang) return;
    if (next === "en") {
      try {
        await loadDictionary();
      } catch (error) {
        console.warn("[i18n] Не вдалося завантажити словник:", error);
        return; // лишаємося українською
      }
    }
    lang = next;
    store(next);
    applyLanguage();
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-lang]");
    if (button) setLanguage(button.dataset.lang);
  });

  window.WayI18n = Object.freeze({
    t,
    locale,
    lang: () => lang,
    setLanguage
  });

  /* ---------- Початковий стан ---------- */
  const domReady = new Promise((resolve) => {
    if (document.readyState !== "loading") {
      resolve();
    } else {
      // setTimeout: слухачі DOMContentLoaded інших модулів встигають ініціалізуватися до події зміни мови
      document.addEventListener("DOMContentLoaded", () => setTimeout(resolve, 0), { once: true });
    }
  });

  if (lang === "en") {
    Promise.all([loadDictionary(), domReady])
      .then(applyLanguage)
      .catch((error) => {
        console.warn("[i18n] Не вдалося завантажити словник:", error);
        lang = "uk";
        root.lang = "uk";
        root.classList.remove("i18n-pending");
        domReady.then(renderButtons);
      });
  } else {
    domReady.then(renderButtons);
  }
})();
