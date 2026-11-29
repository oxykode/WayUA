/**
 * Загальна логіка лендингу: обмін міст, мобільне меню, галерея (Swiper + Fancybox), поява секцій.
 * Підключається з defer останнім: DOM уже розібрано, бібліотеки завантажено.
 */
(function () {
  "use strict";

  // Системне налаштування «зменшити рух»: без автопрокрутки й анімацій.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t = (text, vars) => window.WayI18n.t(text, vars);

  /* ---------- Обмін міст у формі пошуку ---------- */
  const originInput = document.getElementById("origin");
  const destinationInput = document.getElementById("destination");
  const swapButton = document.getElementById("swap-cities");
  const swapStatus = document.getElementById("swap-status");

  if (originInput && destinationInput && swapButton && swapStatus) {
    swapButton.addEventListener("click", () => {
      const originValue = originInput.value;
      originInput.value = destinationInput.value;
      destinationInput.value = originValue;
      originInput.dispatchEvent(new Event("input", { bubbles: true }));
      destinationInput.dispatchEvent(new Event("input", { bubbles: true }));
      swapStatus.textContent = t("Міста поміняно місцями. Звідки: {from}; куди: {to}.", {
        from: originInput.value || t("не вказано"),
        to: destinationInput.value || t("не вказано")
      });
    });
  }

  /* ---------- Мобільне меню ---------- */
  const menuButton = document.querySelector(".mobile-menu-button");
  const primaryNavigation = document.getElementById("primary-navigation");

  if (menuButton && primaryNavigation) {
    const isMenuOpen = () => menuButton.getAttribute("aria-expanded") === "true";

    const closeMenu = () => {
      if (!isMenuOpen()) return;
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", t("Відкрити меню"));
      primaryNavigation.classList.remove("flex");
      primaryNavigation.classList.add("hidden");
    };

    menuButton.addEventListener("click", () => {
      const isExpanded = isMenuOpen();
      menuButton.setAttribute("aria-expanded", String(!isExpanded));
      menuButton.setAttribute("aria-label", t(isExpanded ? "Відкрити меню" : "Закрити меню"));
      primaryNavigation.classList.toggle("hidden", isExpanded);
      primaryNavigation.classList.toggle("flex", !isExpanded);
    });

    document.addEventListener("wayua:langchange", () => {
      menuButton.setAttribute("aria-label", t(isMenuOpen() ? "Закрити меню" : "Відкрити меню"));
    });

    primaryNavigation.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMenuOpen()) {
        closeMenu();
        menuButton.focus();
      }
    });

    // Спрацьовує один раз при переході через 1280 px, а не на кожну подію resize.
    const desktopQuery = window.matchMedia("(min-width: 1280px)");
    desktopQuery.addEventListener("change", (event) => {
      if (event.matches) {
        closeMenu();
      }
    });
  }

  /* ---------- Галерея: Swiper ---------- */
  // Стан автопрокрутки живе поза initGallery, щоб підпис кнопки перекладався ще до ініціалізації слайдера.
  const autoplayState = { pausedByUser: reduceMotion, focusInside: false, onScreen: true };

  function renderAutoplayToggle() {
    const label = document.getElementById("gallery-autoplay-label");
    const icon = document.getElementById("gallery-autoplay-icon");
    if (!label || !icon) return;
    label.textContent = t(autoplayState.pausedByUser ? "Увімкнути автопрокрутку" : "Зупинити автопрокрутку");
    icon.textContent = autoplayState.pausedByUser ? "▶" : "❚❚";
  }
  document.addEventListener("wayua:langchange", renderAutoplayToggle);

  const galleryElement = document.querySelector(".gallery-swiper");

  // Swiper ініціалізується, лише коли галерея наближається до екрана:
  // його розрахунок розмітки не займає головний потік під час завантаження сторінки.
  const initGallery = () => {
    const gallerySwiper = new window.Swiper(galleryElement, {
      loop: true,
      speed: reduceMotion ? 0 : 700,
      spaceBetween: 16,
      slidesPerView: 1,
      grabCursor: true,
      autoplay: {
        delay: 3500,
        disableOnInteraction: false,
        pauseOnMouseEnter: true
      },
      pagination: {
        el: ".gallery-swiper .swiper-pagination",
        clickable: true
      },
      navigation: {
        prevEl: ".gallery-swiper .swiper-button-prev",
        nextEl: ".gallery-swiper .swiper-button-next"
      },
      breakpoints: {
        768: { slidesPerView: 2 },
        1024: { slidesPerView: 3 }
      },
      a11y: {
        enabled: true,
        prevSlideMessage: t("Попередній слайд"),
        nextSlideMessage: t("Наступний слайд"),
        firstSlideMessage: t("Це перший слайд"),
        lastSlideMessage: t("Це останній слайд"),
        paginationBulletMessage: t("Перейти до слайда {{index}}")
      }
    });

    // WCAG 2.2.2: автопрокрутка працює лише коли користувач її не зупинив,
    // фокус не всередині слайдера і слайдер видно на екрані.
    const autoplayToggle = document.getElementById("gallery-autoplay-toggle");
    const state = autoplayState;

    const syncAutoplay = () => {
      const shouldRun = !state.pausedByUser && !state.focusInside && state.onScreen;
      if (shouldRun && !gallerySwiper.autoplay.running) {
        gallerySwiper.autoplay.start();
      } else if (!shouldRun && gallerySwiper.autoplay.running) {
        gallerySwiper.autoplay.stop();
      }
    };

    autoplayToggle?.addEventListener("click", () => {
      state.pausedByUser = !state.pausedByUser;
      renderAutoplayToggle();
      syncAutoplay();
    });

    galleryElement.addEventListener("focusin", () => {
      state.focusInside = true;
      syncAutoplay();
    });

    galleryElement.addEventListener("focusout", (event) => {
      if (!galleryElement.contains(event.relatedTarget)) {
        state.focusInside = false;
        syncAutoplay();
      }
    });

    // Не крутимо слайди, поки галерея поза екраном.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        state.onScreen = entries[0].isIntersecting;
        syncAutoplay();
      }).observe(galleryElement);
    }

    renderAutoplayToggle();
    syncAutoplay();

    // Зміна мови: оновлюємо підписи, які Swiper виставляє сам.
    const refreshSwiperLabels = () => {
      const a11y = gallerySwiper.params.a11y;
      a11y.prevSlideMessage = t("Попередній слайд");
      a11y.nextSlideMessage = t("Наступний слайд");
      a11y.firstSlideMessage = t("Це перший слайд");
      a11y.lastSlideMessage = t("Це останній слайд");
      a11y.paginationBulletMessage = t("Перейти до слайда {{index}}");
      galleryElement.querySelector(".swiper-button-prev")?.setAttribute("aria-label", a11y.prevSlideMessage);
      galleryElement.querySelector(".swiper-button-next")?.setAttribute("aria-label", a11y.nextSlideMessage);
      galleryElement.querySelectorAll(".swiper-pagination-bullet").forEach((bullet, index) => {
        bullet.setAttribute("aria-label", a11y.paginationBulletMessage.replace("{{index}}", String(index + 1)));
      });
    };
    document.addEventListener("wayua:langchange", refreshSwiperLabels);
  };

  // CSS галереї (Swiper, Fancybox) підвантажується разом з ініціалізацією, а не під час завантаження
  // сторінки: інакше кожен файл після першого кадру змушує браузер перераховувати розмітку всієї сторінки.
  const GALLERY_STYLES = [
    {
      href: "https://cdn.jsdelivr.net/npm/swiper@11.2.10/swiper-bundle.min.css",
      integrity: "sha384-gAPqlBuTCdtVcYt9ocMOYWrnBZ4XSL6q+4eXqwNycOr4iFczhNKtnYhF3NEXJM51"
    },
    {
      href: "https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0.36/dist/fancybox/fancybox.css",
      integrity: "sha384-qlUhevqmCF5AxtnfkF0zXJClBzA6GJuX/UrLejCfE61bBGt+zo/My0AJ+ojVmUSb"
    }
  ];

  const loadGalleryStyles = () => Promise.all(GALLERY_STYLES.map(({ href, integrity }) => new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.integrity = integrity;
    link.crossOrigin = "anonymous";
    link.onload = resolve;
    link.onerror = resolve; // галерея має запуститися навіть без стилів бібліотеки
    document.head.appendChild(link);
  })));

  if (galleryElement && typeof window.Swiper === "function") {
    const startGallery = () => loadGalleryStyles().then(initGallery);

    if ("IntersectionObserver" in window) {
      const lazyObserver = new IntersectionObserver((entries, observer) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          startGallery();
        }
      }, { rootMargin: "600px 0px" });
      lazyObserver.observe(galleryElement);
    } else {
      startGallery();
    }
  }

  /* ---------- Галерея: Fancybox ---------- */
  // Об’єкти підписів оновлюються на місці під час зміни мови.
  const fancyboxL10n = {};
  const fancyboxCarouselL10n = {};
  const refreshFancyboxL10n = () => {
    Object.assign(fancyboxL10n, {
      CLOSE: t("Закрити"),
      NEXT: t("Наступне фото"),
      PREV: t("Попереднє фото"),
      MODAL: t("Закрити перегляд можна клавішею Esc"),
      ERROR: t("Щось пішло не так, спробуйте пізніше"),
      IMAGE_ERROR: t("Зображення не знайдено"),
      TOGGLE_ZOOM: t("Змінити масштаб"),
      TOGGLEZOOM: t("Змінити масштаб"),
      ZOOMIN: t("Збільшити"),
      ZOOMOUT: t("Зменшити"),
      TOGGLE_FULLSCREEN: t("Повноекранний режим"),
      TOGGLEFS: t("Повноекранний режим"),
      DOWNLOAD: t("Завантажити")
    });
    Object.assign(fancyboxCarouselL10n, {
      NEXT: t("Наступне фото"),
      PREV: t("Попереднє фото"),
      GOTO: t("Перейти до фото %d")
    });
  };
  refreshFancyboxL10n();
  document.addEventListener("wayua:langchange", refreshFancyboxL10n);

  if (window.Fancybox) {
    window.Fancybox.bind('[data-fancybox="wayua-gallery"]', {
      animated: !reduceMotion,
      l10n: fancyboxL10n,
      Carousel: {
        l10n: fancyboxCarouselL10n
      },
      showClass: "fancybox-fadeIn",
      hideClass: "fancybox-fadeOut",
      Images: {
        zoom: true
      },
      Toolbar: {
        display: {
          left: [],
          middle: [],
          right: ["zoom", "fullscreen", "close"]
        }
      }
    });
  }

  /* ---------- Поява секцій при прокрутці (замість бібліотеки AOS) ---------- */
  const revealElements = document.querySelectorAll(".reveal");

  if (revealElements.length && !reduceMotion && "IntersectionObserver" in window) {
    document.documentElement.classList.add("reveal-ready");
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -80px 0px" });
    revealElements.forEach((element) => revealObserver.observe(element));
  }
})();
