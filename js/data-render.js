/**
 * Каталог маршрутів і відгуки: контент лежить у data/data.json і завантажується асинхронно (fetch + async/await),
 * а розмітка будується через DOM (createElement + textContent — без innerHTML, тож дані не можуть підмішати HTML).
 * Підключається на routes.html (маршрути + фільтр) та about.html (відгуки).
 */
(function () {
  "use strict";

  // Усі класи Tailwind — рядкові літерали в одному місці: збірка Tailwind знаходить їх у js/**/*.js.
  // Блок між маркерами проходить через допоміжний скрипт, що додає dark:-варіанти.
  /* CLS:start */
  const CLS = {
    card: "grid gap-3 rounded-xl bg-white p-3 sm:p-4 shadow-card dark:bg-dark-surface",
    head: "flex flex-col items-start justify-between gap-3 border-b border-muted pb-3 lg:flex-row lg:gap-6 dark:border-slate-700",
    headMain: "min-w-0 flex-1",
    titleRow: "mb-1 flex flex-wrap items-center gap-2",
    title: "mr-2 text-body font-bold",
    pillMuted: "rounded-full bg-muted px-2 py-1 text-caption font-bold uppercase leading-heading text-brand-secondary dark:bg-slate-700 dark:text-brand-accent",
    pillTint: "rounded-full bg-brand-tint px-2 py-1 text-caption font-bold uppercase leading-heading text-brand-primary dark:text-brand-accent",
    composition: "text-body-xs text-copy-secondary dark:text-slate-400",
    side: "grid w-full shrink-0 grid-cols-[1fr_auto] items-center justify-items-start gap-x-3 md:w-auto md:grid-cols-[auto_auto] md:justify-items-end",
    sideLabel: "text-caption text-copy-secondary dark:text-slate-400",
    sideValue: "font-semibold",
    price: "whitespace-nowrap text-body",
    cta: "col-start-2 row-span-2 inline-flex min-h-12 items-center justify-center rounded-xl bg-brand-secondary px-3 py-2 text-caption font-semibold text-white transition-colors hover:bg-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary justify-self-end md:justify-self-auto dark:focus-visible:ring-brand-accent",
    timeline: "grid min-h-timeline list-none grid-cols-1 items-center gap-2 rounded-control bg-page px-3 py-2 md:grid-cols-[minmax(150px,1fr)_minmax(120px,2fr)_minmax(150px,1fr)] md:gap-3 dark:bg-dark-page",
    stopStart: "flex min-w-0 items-center gap-2",
    stopEnd: "flex min-w-0 items-center justify-start gap-2 text-left md:justify-end md:text-right",
    iconBox: "grid h-9 w-9 shrink-0 place-items-center rounded-control bg-white dark:bg-dark-surface",
    iconBoxEnd: "grid h-9 w-9 shrink-0 place-items-center rounded-control bg-white order-1 md:order-2 dark:bg-dark-surface",
    icon: "h-4 w-4 object-contain",
    stopText: "grid min-w-0 leading-heading",
    stopTextEnd: "grid min-w-0 leading-heading order-2 md:order-1",
    stopName: "text-body-sm",
    stopCarrier: "text-body-xs font-bold",
    middle: "grid justify-items-start pl-4 text-left gap-1 text-copy-secondary md:justify-items-center md:pl-0 md:text-center dark:text-slate-400",
    bufferPill: "rounded-full border border-muted bg-white px-2 py-0.5 text-caption font-bold text-brand-primary dark:border-slate-700 dark:bg-dark-surface dark:text-slate-100",
    bufferCheck: "text-success-ink dark:text-emerald-400",
    dash: "ml-2.5 h-4 w-0.5 border-l-2 border-dashed border-brand-secondary md:ml-0 md:h-auto md:w-full md:border-l-0 md:border-t-2 dark:border-brand-accent",
    note: "text-caption",
    review: "flex flex-col rounded-xl border border-muted bg-white p-4 dark:border-slate-700 dark:bg-dark-surface",
    quote: "flex-1 pb-3 text-body-sm italic text-copy-primary dark:text-slate-100",
    author: "flex items-center gap-2 border-t border-muted pt-2 dark:border-slate-700",
    avatar: "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-primary text-caption font-bold text-brand-accent",
    authorName: "text-body-xs font-bold",
    authorRoute: "text-caption text-brand-secondary dark:text-brand-accent",
    empty: "rounded-xl border border-dashed border-field bg-white p-6 text-center text-body-sm text-copy-secondary dark:border-slate-500 dark:bg-dark-surface dark:text-slate-400",
    retry: "ml-2 inline-flex min-h-12 items-center justify-center rounded-xl border border-muted bg-white px-4 py-2 text-body-xs font-bold text-brand-secondary transition-colors duration-180 hover:border-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary dark:border-slate-700 dark:bg-dark-surface dark:text-brand-accent dark:hover:border-brand-accent dark:focus-visible:ring-brand-accent",
    statusError: "text-danger dark:text-red-400"
  };
  /* CLS:end */

  const routesList = document.getElementById("routes-list");
  const reviewsList = document.getElementById("reviews-list");
  if (!routesList && !reviewsList) return;

  const SOURCE = (routesList || reviewsList).dataset.source;
  const TIMEOUT_MS = 8000;

  const t = (text, vars) => window.WayI18n.t(text, vars);
  const locale = () => window.WayI18n.locale();

  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  /* ---------- Завантаження даних ---------- */
  let dataPromise = null;

  async function fetchData() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(SOURCE, { headers: { Accept: "application/json" }, signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.routes) || !Array.isArray(data.reviews)) {
        throw new Error("Невірна структура data.json");
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  // Один запит на сторінку: і маршрути, і відгуки беруть дані з того самого проміса.
  const loadData = () => {
    if (!dataPromise) {
      dataPromise = fetchData().catch((error) => {
        dataPromise = null; // дозволяє повторити спробу кнопкою
        throw error;
      });
    }
    return dataPromise;
  };

  function showError(statusEl, retry) {
    statusEl.textContent = "";
    statusEl.className = `mb-3 text-body-sm ${CLS.statusError}`;
    statusEl.append(t("Не вдалося завантажити дані. Перевірте з'єднання й спробуйте ще раз."));
    const button = el("button", CLS.retry, t("Повторити"));
    button.type = "button";
    button.addEventListener("click", retry);
    statusEl.append(button);
  }

  function resetStatus(statusEl, text) {
    statusEl.className = "mb-3 text-body-sm text-copy-secondary dark:text-slate-400";
    statusEl.textContent = text;
  }

  /* ---------- Відгуки ---------- */
  function renderReviews(reviews) {
    reviewsList.replaceChildren(...reviews.map((review) => {
      const card = el("article", CLS.review);
      card.append(
        el("h3", "sr-only", t("Відгук: {name}", { name: t(review.name) })),
        el("blockquote", CLS.quote, `«${t(review.text)}»`)
      );
      const author = el("div", CLS.author);
      const avatar = el("span", CLS.avatar, t(review.initials));
      avatar.setAttribute("aria-hidden", "true");
      const info = el("div");
      info.append(el("p", CLS.authorName, t(review.name)), el("p", CLS.authorRoute, t(review.route)));
      author.append(avatar, info);
      card.append(author);
      return card;
    }));
  }

  let loadedReviews = null;

  async function initReviews() {
    const status = document.getElementById("reviews-status");
    resetStatus(status, t("Завантаження відгуків…"));
    try {
      const { reviews } = await loadData();
      if (!reviews.length) {
        resetStatus(status, t("Відгуків поки немає."));
        return;
      }
      loadedReviews = reviews;
      renderReviews(reviews);
      status.textContent = "";
    } catch (error) {
      showError(status, initReviews);
    }
  }

  /* ---------- Маршрути ---------- */
  const TRANSPORT_LABELS = { train: "потяг", bus: "автобус", air: "літак" };

  const formatDuration = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? t("{h} год {m} хв", { h, m }) : t("{h} год", { h });
  };

  const formatPrice = (value) => {
    const amount = Number(value).toLocaleString(locale());
    return t("від {price}", { price: window.WayI18n.lang() === "en" ? `UAH ${amount}` : `${amount} грн` });
  };

  function stop(point, isEnd) {
    const li = el("li", isEnd ? CLS.stopEnd : CLS.stopStart);
    const iconBox = el("span", isEnd ? CLS.iconBoxEnd : CLS.iconBox);
    const icon = el("img", CLS.icon);
    icon.src = isEnd && point.mode === "air" ? "assets/icons/Icon2.svg" : "assets/icons/Icon.svg";
    icon.alt = "";
    icon.setAttribute("aria-hidden", "true");
    iconBox.append(icon);
    const text = el("div", isEnd ? CLS.stopTextEnd : CLS.stopText);
    const name = el("strong", CLS.stopName);
    const time = el("time", "", point.time);
    time.dateTime = point.time;
    name.append(time, ` · ${t(point.place)}`);
    text.append(name, el("span", CLS.stopCarrier, t(point.carrier)));
    li.append(iconBox, text);
    return li;
  }

  function routeCard(route) {
    const card = el("article", CLS.card);
    const cityKeys = {
      "Київ": "kyiv",
      "Львів": "lviv",
      "Харків": "kharkiv",
      "Одеса": "odesa",
      "Дніпро": "dnipro",
      "Вінниця": "vinnytsia",
      "Ужгород": "uzhhorod",
      "Перемишль": "przemysl",
      "Холм": "chelm",
      "Краків": "krakow",
      "Варшава": "warsaw",
      "Будапешт": "budapest",
      "Відень": "vienna",
      "Прага": "prague",
      "Берлін": "berlin",
      "Рим": "rome",
      "Париж": "paris"
    };

    const head = el("div", CLS.head);
    const main = el("div", CLS.headMain);
    const titleRow = el("div", CLS.titleRow);
    titleRow.append(el("h3", CLS.title, t("{from} → {to} (через {via})", { from: t(route.from), to: t(route.to), via: t(route.via) })));
    route.tags.forEach((tag, index) => titleRow.append(el("span", index === 0 ? CLS.pillMuted : CLS.pillTint, t(tag))));
    main.append(titleRow, el("p", CLS.composition, t("Склад: {composition}", { composition: t(route.composition) })));

    const side = el("div", CLS.side);
    const time = el("div");
    time.append(el("p", CLS.sideLabel, t("Час у дорозі")), el("p", CLS.sideValue, formatDuration(route.durationMinutes)));
    const link = el("a", CLS.cta);
    const origin = cityKeys[route.from];
    const destination = cityKeys[route.to];
    link.href = origin && destination
      ? `calculator.html?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`
      : "calculator.html";
    link.setAttribute("aria-label", t("Розрахувати вартість: {from} — {to}", { from: t(route.from), to: t(route.to) }));
    link.append(`${t("Розрахувати")} `, el("span", "", "↗"));
    link.lastChild.setAttribute("aria-hidden", "true");
    side.append(time, el("strong", CLS.price, formatPrice(route.priceFrom)), link);
    head.append(main, side);

    const line = el("ol", CLS.timeline);
    line.setAttribute("aria-label", t("Маршрут: {from} — {via} — {to}", { from: t(route.from), via: t(route.via), to: t(route.to) }));
    const middle = el("li", CLS.middle);
    const pill = el("span", CLS.bufferPill);
    const check = el("span", CLS.bufferCheck, "✓");
    check.setAttribute("aria-hidden", "true");
    pill.append(check, ` Smart Buffer ${route.buffer}h`);
    middle.append(pill, el("span", CLS.dash), el("p", CLS.note, t(route.bufferNote)));
    line.append(stop(route.depart, false), middle, stop(route.arrive, true));

    card.append(head, line);
    return card;
  }

  async function initRoutes() {
    const form = document.getElementById("routes-filter");
    const status = document.getElementById("routes-status");
    const fromInput = document.getElementById("routes-from");
    const toInput = document.getElementById("routes-to");
    const transportSelect = document.getElementById("routes-transport");
    const sortSelect = document.getElementById("routes-sort");

    // Значення з форми пошуку на головній (?origin=…&destination=…).
    const params = new URLSearchParams(window.location.search);
    fromInput.value = (params.get("origin") || "").trim().slice(0, 40);
    toInput.value = (params.get("destination") || "").trim().slice(0, 40);

    const normalize = (value) => value.trim().toLocaleLowerCase("uk");
    let routes = [];

    // Пошук працює і за українською, і за поточною мовою інтерфейсу.
    const matches = (value, query) => normalize(value).includes(query) || normalize(t(value)).includes(query);

    const update = () => {
      const from = normalize(fromInput.value);
      const to = normalize(toInput.value);
      const transport = transportSelect.value;
      const visible = routes
        .filter((route) => !from || matches(route.from, from))
        .filter((route) => !to || matches(route.to, to) || matches(route.via, to))
        .filter((route) => !transport || route.transports.includes(transport))
        .sort((a, b) => (sortSelect.value === "time" ? a.durationMinutes - b.durationMinutes : a.priceFrom - b.priceFrom));

      if (!visible.length) {
        routesList.replaceChildren(el("p", CLS.empty, t("За цими умовами маршрутів немає. Змініть місто або транспорт чи натисніть «Скинути».")));
        status.textContent = t("Маршрутів не знайдено.");
        return;
      }
      routesList.replaceChildren(...visible.map(routeCard));
      const label = transport ? t(", транспорт: {transport}", { transport: t(TRANSPORT_LABELS[transport]) }) : "";
      status.textContent = t("Знайдено маршрутів: {n}{label}.", { n: visible.length, label });
    };

    const load = async () => {
      resetStatus(status, t("Завантаження маршрутів…"));
      try {
        routes = (await loadData()).routes;
        update();
      } catch (error) {
        routesList.replaceChildren();
        showError(status, load);
      }
    };

    document.addEventListener("wayua:langchange", () => {
      if (routes.length) update();
    });

    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("reset", () => setTimeout(update)); // скидання значень відбувається після події
    await load();
  }

  document.addEventListener("wayua:langchange", () => {
    if (loadedReviews) renderReviews(loadedReviews);
  });

  if (routesList) initRoutes();
  if (reviewsList) initReviews();
})();
