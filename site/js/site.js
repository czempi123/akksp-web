/* AKKSP — interakce webu (bez knihoven).
   Funguje samostatně (prototyp) i ve WordPressu / editoru Elementoru. */
(() => {
  "use strict";
  // ?static = bez animací (pro tisk / snímky obrazovky)
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]static\b/.test(location.search);
  const inEditor = () => document.body.classList.contains("elementor-editor-active");
  if (reduce) document.documentElement.classList.remove("js");

  /* --- Globální části (jednou na stránku) ------------------------------ */
  function initGlobal() {
    const nav = document.querySelector("[data-nav]");
    if (nav) {
      const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const burger = document.querySelector("[data-burger]");
    const panel = document.querySelector("[data-mobile]");
    if (burger && panel) {
      const setOpen = (open) => {
        burger.setAttribute("aria-expanded", String(open));
        panel.classList.toggle("is-open", open);
        document.body.style.overflow = open ? "hidden" : "";
      };
      burger.addEventListener("click", () => setOpen(burger.getAttribute("aria-expanded") !== "true"));
      panel.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
    }

    const y = document.querySelector("[data-year]");
    if (y) y.textContent = new Date().getFullYear();

    // Přepínač CZ / PL: jezdec nejdřív plynule dojede, pak se načte jazyková mutace
    document.querySelectorAll(".ak-seg").forEach((seg) => {
      seg.addEventListener("click", (e) => {
        const a = e.target.closest("a[href]");
        if (!a || a.hasAttribute("aria-current") || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        seg.style.setProperty("--pos", [...seg.querySelectorAll("a")].indexOf(a));
        setTimeout(() => { window.location.href = a.href; }, reduce ? 0 : 260);
      });
    });

    initSearch();
    initDrawer();
    initCookie();
    initNavScroll();
    initReading();
    initBlog();
  }

  /* --- Mobilní menu jako posuvný pruh: je vidět, že pokračuje --------------
     Šipka vpravo (a vlevo, když už je posunuto), slábnoucí okraje a jednorázové
     „pošťouchnutí“ po načtení, které naznačí, že pruh jde posouvat. */
  function initNavScroll() {
    const main = document.querySelector(".ak-nav__main");
    const sc = main && main.querySelector(".ak-nav__scroll");
    if (!sc) return;
    const prev = main.querySelector("[data-nav-prev]");
    const next = main.querySelector("[data-nav-next]");
    const update = () => {
      const max = sc.scrollWidth - sc.clientWidth;
      const scrollable = max > 4;
      main.classList.toggle("is-scrollable", scrollable);
      main.classList.toggle("can-prev", scrollable && sc.scrollLeft > 4);
      main.classList.toggle("can-next", scrollable && sc.scrollLeft < max - 4);
    };
    const step = (dir) => sc.scrollBy({ left: dir * sc.clientWidth * 0.6, behavior: reduce ? "auto" : "smooth" });
    if (prev) prev.addEventListener("click", () => step(-1));
    if (next) next.addEventListener("click", () => step(1));
    sc.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    // aktuální položka menu se posune do zorného pole
    const cur = sc.querySelector("[aria-current]");
    if (cur && main.classList.contains("is-scrollable")) sc.scrollLeft = Math.max(0, cur.offsetLeft - 24);
    update();
    // jednorázový náznak posunu (jen jednou za návštěvu)
    let seen = false;
    try { seen = sessionStorage.getItem("akksp-nav-hint") === "1"; } catch (err) { /* soukromý režim */ }
    if (reduce || seen || !main.classList.contains("can-next") || sc.scrollLeft > 4) return;
    setTimeout(() => {
      sc.scrollTo({ left: 56, behavior: "smooth" });
      setTimeout(() => sc.scrollTo({ left: 0, behavior: "smooth" }), 650);
      try { sessionStorage.setItem("akksp-nav-hint", "1"); } catch (err) { /* soukromý režim */ }
    }, 900);
  }

  /* --- Článek: ukazatel, kolik je přečteno -------------------------------- */
  function initReading() {
    const art = document.querySelector("[data-article]");
    const bar = document.querySelector("[data-progress]");
    if (!art || !bar) return;
    const pct = document.querySelector("[data-progress-pct]");
    const left = document.querySelector("[data-progress-left]");
    const pill = document.querySelector("[data-progress-pill]");
    const words = art.textContent.trim().split(/\s+/).length;
    const total = Math.max(1, Math.round(words / 200));
    let ticking = false;
    const run = () => {
      ticking = false;
      const r = art.getBoundingClientRect();
      const span = r.height - window.innerHeight * 0.6;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.3 - r.top) / Math.max(1, span)));
      bar.style.transform = `scaleX(${p})`;
      if (pct) pct.textContent = Math.round(p * 100) + " %";
      if (left) {
        const m = Math.ceil(total * (1 - p));
        left.textContent = p >= 1 ? (left.dataset.done || "") : (left.dataset.tpl || "{n} min").replace("{n}", Math.max(1, m));
      }
      if (pill) { pill.style.setProperty("--p", p.toFixed(3)); pill.classList.toggle("is-on", p > 0.02); pill.classList.toggle("is-done", p >= 1); }
    };
    const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    run();
  }

  /* --- Blog: 9 článků na stránku, první 3 výrazněji ------------------------
     Fotky patří k pozici (1., 2., 3. místo), ne ke článku: stránka tak drží
     stejný klidný vzhled bez ohledu na to, jaké obrázky mají jednotlivé články.
     Ve WordPressu to samé zajistí šablona archivu (posts_per_page = 9). */
  function initBlog() {
    const box = document.querySelector("[data-blog]");
    const src = document.getElementById("blog-data");
    if (!box || !src) return;
    let posts = [];
    try { posts = JSON.parse(src.textContent); } catch (err) { return; }
    const per = parseInt(box.dataset.perPage, 10) || 9;
    const pages = Math.max(1, Math.ceil(posts.length / per));
    const feat = box.querySelector("[data-blog-feat]");
    const list = box.querySelector("[data-blog-list]");
    const nav = box.querySelector("[data-blog-pages]");
    const imgs = [...feat.querySelectorAll("[data-slot]")].map((s) => s.innerHTML);
    const t = box.dataset;
    const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const meta = (p) => esc(p.cat || ""); // na kartě vždy téma, ne autor
    const pageFromUrl = () => Math.min(pages, Math.max(1, parseInt(new URLSearchParams(location.search).get("strana"), 10) || 1));
    const render = (n, scroll) => {
      const slice = posts.slice((n - 1) * per, n * per);
      feat.innerHTML = slice.slice(0, 3).map((p, i) => `
        <article class="ak-bpost ak-bpost--feat">
          <a class="ak-bpost__img" href="${esc(p.url)}" tabindex="-1" aria-hidden="true">${imgs[i] || ""}</a>
          <div class="ak-bpost__body">
            ${meta(p) ? `<span class="ak-mono">${meta(p)}</span>` : ""}
            <h2 class="ak-h3"><a href="${esc(p.url)}">${esc(p.title)}</a></h2>
            ${p.excerpt ? `<p class="ak-small">${esc(p.excerpt)}</p>` : ""}
            <span class="ak-link" aria-hidden="true">${esc(t.read)} <svg class="ak-ico ak-ico--sm"><use href="#i-arrow"/></svg></span>
          </div>
        </article>`).join("");
      list.innerHTML = slice.slice(3).map((p) => `
        <article class="ak-bpost">
          ${meta(p) ? `<span class="ak-mono">${meta(p)}</span>` : ""}
          <h2 class="ak-bpost__title"><a href="${esc(p.url)}">${esc(p.title)}</a></h2>
          ${p.excerpt ? `<p class="ak-small">${esc(p.excerpt)}</p>` : ""}
          <span class="ak-bpost__go ak-arrow-box" aria-hidden="true"><svg class="ak-ico ak-ico--sm"><use href="#i-arrow"/></svg></span>
        </article>`).join("");
      list.hidden = slice.length <= 3;
      const btn = (k, label, cls, dis, aria) => dis
        ? `<span class="ak-pages__btn ${cls} is-disabled" aria-hidden="true">${label}</span>`
        : `<a class="ak-pages__btn ${cls}" href="?strana=${k}" data-page="${k}"${k === n && !cls ? ' aria-current="page"' : ""} aria-label="${esc(aria)}">${label}</a>`;
      const arrow = (d) => `<svg class="ak-ico ak-ico--sm" style="${d < 0 ? "transform:scaleX(-1)" : ""}"><use href="#i-arrow"/></svg>`;
      // rozložení jako mřížka výpisu: Předchozí | čísla stránek | Další
      nav.innerHTML = pages < 2 ? "" : `<span class="ak-pages__side">${btn(n - 1, `${arrow(-1)}<span>${esc(t.prevShort)}</span>`, "ak-pages__btn--wide", n === 1, t.prev)}</span>`
        + `<span class="ak-pages__nums">${Array.from({ length: pages }, (_, i) => btn(i + 1, String(i + 1), "", false, `${t.page} ${i + 1}`)).join("")}</span>`
        + `<span class="ak-pages__side ak-pages__side--end">${btn(n + 1, `<span>${esc(t.nextShort)}</span>${arrow(1)}`, "ak-pages__btn--wide", n === pages, t.next)}</span>`
        + `<span class="ak-pages__info">${esc(t.of).replace("{n}", n).replace("{m}", pages)}</span>`;
      box.querySelectorAll(".ak-bpost").forEach((el, i) => { el.style.setProperty("--i", i); el.classList.add("ak-reveal"); requestAnimationFrame(() => el.classList.add("is-in")); });
      if (scroll) box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    };
    nav.addEventListener("click", (e) => {
      const a = e.target.closest("[data-page]");
      if (!a) return;
      e.preventDefault();
      const n = parseInt(a.dataset.page, 10);
      history.pushState(null, "", n === 1 ? location.pathname : `?strana=${n}`);
      render(n, true);
    });
    window.addEventListener("popstate", () => render(pageFromUrl(), false));
    render(pageFromUrl(), false);
  }

  /* --- Kontaktní panel: otevře každé „Kontakt" i odkaz na #kontakt ------- */
  function initDrawer() {
    const d = document.querySelector("[data-drawer]");
    if (!d) return;
    d.classList.add("is-js"); // bez JS funguje přes :target
    const panel = d.querySelector("[data-drawer-panel]") || d;
    const openSel = "[data-contact-open], a[href='#kontakt']";
    let last = null;
    const focusables = () => [...panel.querySelectorAll("a[href], button, input, textarea, select, [tabindex]:not([tabindex='-1'])")].filter((el) => !el.disabled && el.offsetParent !== null);
    const setOpen = (open) => {
      if (open === d.classList.contains("is-open")) return;
      d.classList.toggle("is-open", open);
      document.querySelectorAll("[data-contact-open]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
      document.body.style.overflow = open ? "hidden" : "";
      if (open) {
        last = document.activeElement;
        setTimeout(() => panel.focus({ preventScroll: true }), 40);
      } else {
        if (location.hash === "#kontakt") history.replaceState(null, "", location.pathname + location.search);
        if (last && last.focus) last.focus({ preventScroll: true });
      }
    };
    document.addEventListener("click", (e) => {
      const opener = e.target.closest(openSel);
      if (opener && !d.contains(opener)) { e.preventDefault(); setOpen(true); return; }
      if (e.target.closest("[data-drawer-close]")) { e.preventDefault(); setOpen(false); }
    });
    document.addEventListener("keydown", (e) => {
      if (!d.classList.contains("is-open")) return;
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0], lastEl = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    });
    if (location.hash === "#kontakt") setOpen(true);

    // Ukázkový formulář (prototyp): kontrola polí přímo u pole, bez alertů
    const form = d.querySelector("[data-contact-form]");
    if (!form) return;
    const status = form.querySelector("[data-form-status]");
    const msg = (k) => form.dataset["msg" + k] || "";
    const setErr = (field, text) => {
      const box = field.closest(".ak-field");
      let err = box.querySelector(".ak-field__err");
      box.classList.toggle("is-error", !!text);
      field.setAttribute("aria-invalid", text ? "true" : "false");
      if (!text) { if (err) err.remove(); return; }
      if (!err) { err = document.createElement("span"); err.className = "ak-field__err"; err.id = field.name + "-err"; box.appendChild(err); field.setAttribute("aria-describedby", err.id); }
      err.textContent = text;
    };
    const check = (field) => {
      const v = field.value.trim();
      if (field.required && !v) return msg("Required");
      if (field.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return msg("Email");
      return "";
    };
    form.querySelectorAll("input, textarea").forEach((f) => f.addEventListener("blur", () => { if (f.closest(".is-error") || f.value) setErr(f, check(f)); }));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstBad = null;
      form.querySelectorAll("input, textarea").forEach((f) => { const t = check(f); setErr(f, t); if (t && !firstBad) firstBad = f; });
      if (firstBad) { status.textContent = ""; firstBad.focus(); return; }
      status.textContent = msg("Sent");
      form.reset();
    });
  }

  /* --- Cookie lišta (prototyp). Ve WordPressu ji vykresluje Complianz; téma jen dodá vzhled. */
  function initCookie() {
    const c = document.querySelector("[data-cookie]");
    if (!c) return;
    const KEY = "akksp-consent";
    const cats = [...c.querySelectorAll("[data-cookie-cat]")];
    const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (err) { return null; } };
    const close = () => c.classList.remove("is-open", "is-prefs");
    const open = (prefs) => {
      const s = stored();
      cats.forEach((x) => { x.checked = !!(s && s[x.name]); });
      c.classList.toggle("is-prefs", !!prefs);
      c.classList.add("is-open");
    };
    const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(v, { t: Date.now() }))); } catch (err) { /* soukromý režim */ } close(); };
    const all = (on) => Object.fromEntries(cats.map((x) => [x.name, on]));
    c.addEventListener("click", (e) => {
      if (e.target.closest("[data-cookie-accept]")) save(all(true));
      else if (e.target.closest("[data-cookie-deny]")) save(all(false));
      else if (e.target.closest("[data-cookie-prefs]")) c.classList.add("is-prefs");
      else if (e.target.closest("[data-cookie-save]")) save(Object.fromEntries(cats.map((x) => [x.name, x.checked])));
    });
    document.addEventListener("click", (e) => { if (e.target.closest("[data-cookie-open]")) { e.preventDefault(); open(true); } });
    const isStatic = /[?&]static\b/.test(location.search);
    if (location.hash === "#cookies") open(true);
    else if (!stored() && !isStatic) setTimeout(() => open(false), reduce ? 0 : 700);
  }

  /* --- Hero: fotky kanceláře se samy pomalu prolínají (bez ovládacích prvků).
     Stojí, když hero není vidět nebo je karta na pozadí; při omezeném pohybu jen první fotka. */
  function initSlides(root) {
    root.querySelectorAll("[data-slides]:not([data-ak-ready])").forEach((hero) => {
      hero.dataset.akReady = "1";
      const media = hero.querySelector("[data-slides-media]");
      const slides = media ? [...media.querySelectorAll(".ak-hero__slide")] : [];
      if (slides.length < 2 || reduce || inEditor()) return;
      media.classList.add("is-ready");
      slides.slice(1).forEach((img) => { img.loading = "eager"; });
      const ms = parseInt(getComputedStyle(hero).getPropertyValue("--ak-slide-ms"), 10) || 7000;
      let i = 0, timer = 0, visible = true;
      const next = () => {
        slides[i].classList.remove("is-active");
        i = (i + 1) % slides.length;
        slides[i].classList.add("is-active");
      };
      const run = () => {
        clearTimeout(timer);
        if (visible && !document.hidden) timer = setTimeout(() => { next(); run(); }, ms);
      };
      document.addEventListener("visibilitychange", run);
      if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; run(); }).observe(hero);
      run();
    });
  }
  /* --- Vyhledávání: overlay (v WordPressu uvnitř formulář Ivory Search) -- */
  function initSearch() {
    const overlay = document.querySelector("[data-search]");
    if (!overlay) return;
    const openers = document.querySelectorAll("[data-search-open]");
    let lastFocus = null;
    const input = () => overlay.querySelector('input[type="search"]');
    const setOpen = (open) => {
      overlay.classList.toggle("is-open", open);
      openers.forEach((b) => b.setAttribute("aria-expanded", String(open)));
      document.body.style.overflow = open ? "hidden" : "";
      if (open) {
        lastFocus = document.activeElement;
        setTimeout(() => { const i = input(); if (i) i.focus(); }, 60);
      } else if (lastFocus) {
        lastFocus.focus();
      }
    };
    openers.forEach((b) => b.addEventListener("click", () => setOpen(true)));
    if (location.hash.startsWith("#hledat")) setOpen(true); // přímý odkaz na vyhledávání
    overlay.querySelectorAll("[data-search-close]").forEach((b) => b.addEventListener("click", () => setOpen(false)));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay.classList.contains("is-open")) setOpen(false);
      if (e.key === "/" && !overlay.classList.contains("is-open") && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); setOpen(true); }
    });

    // Ukázkové výsledky jen v prototypu (formulář s data-search-form). Na webu je nahradí Ivory Search.
    const form = overlay.querySelector("[data-search-form]");
    const box = overlay.querySelector("[data-search-results]");
    if (!form || !box) return;
    const demo = [
      ["Jak efektivně vymáhat pohledávky v Polsku?", "Článek", "https://aktrinec.cz/jak-efektivne-vymahat-pohledavky-v-polsku/"],
      ["Polská Sp. z o.o. v korporátní správě: Průvodce pro české podnikatele a investory", "Článek", "https://aktrinec.cz/polska-sp-z-o-o-v-korporatni-sprave-pruvodce-pro-ceske-podnikatele-a-investory/"],
      ["Elektronický podpis a ověřený profil v Polsku", "Článek", "https://aktrinec.cz/elektronicky-podpis-a-overeny-profil-v-polsku/"],
      ["Generační nástupnictví nezačíná smlouvou. Začíná rozhodnutím vlastníka", "Článek", "https://aktrinec.cz/planovani-nastupnictvi-ve-firme/"],
      ["Předání firmy nové generaci: Jak úspěšně naplánovat nástupnictví", "Článek", "https://aktrinec.cz/predani-firmy-nove-generaci/"],
      ["Úvěr nebo zápůjčka? Moc to neřešte.", "Článek", "https://aktrinec.cz/uver-nebo-zapujcka-moc-to-nereste/"],
      ["Informace o zavedení PKD 2025", "Článek", "https://aktrinec.cz/informace-o-zavedeni-pkd-2025/"],
      ["Pomůže vám Mgr. Ondřej Kadlubiec", "Tým", "https://aktrinec.cz/nas-tym/mgr-ondrej-kadlubiec/"],
      ["Pomůže vám Mgr. Dorota Filipczyk", "Tým", "https://aktrinec.cz/nas-tym/mgr-dorota-filipczyk/"],
      ["Firma: založení, stanovy, compliance", "Oblast", "#oblasti"],
      ["Obchod: smlouvy, akvizice, due diligence", "Oblast", "#oblasti"],
      ["Polsko: firma, obchod, majetek, spory", "Oblast", "#oblasti"],
    ];
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const mark = (title, q) => {
      const i = norm(title).indexOf(norm(q));
      return i < 0 ? esc(title) : esc(title.slice(0, i)) + "<mark>" + esc(title.slice(i, i + q.length)) + "</mark>" + esc(title.slice(i + q.length));
    };
    const field = form.querySelector("[data-search-input]");
    const run = () => {
      const q = field.value.trim();
      if (q.length < 2) { box.hidden = true; box.innerHTML = ""; return; }
      const hits = demo.filter((d) => norm(d[0]).includes(norm(q)));
      box.hidden = false;
      box.innerHTML = hits.length
        ? hits.map((d) => `<a class="ak-search__result" href="${d[2]}"><span>${d[1]}</span><b>${mark(d[0], q)}</b></a>`).join("")
        : `<p class="is-ajax-search-no-result">Nic jsme nenašli. Zkuste jiné slovo.</p>`;
    };
    field.addEventListener("input", run);
    form.addEventListener("submit", (e) => { e.preventDefault(); run(); });
  }

  /* --- Části uvnitř obsahu (lze volat opakovaně pro každý widget) ------ */
  function initScope(root) {
    initSlides(root);
    // Oblasti: rozbalení „+ → ×"
    root.querySelectorAll(".ak-area__btn:not([data-ak-ready])").forEach((btn) => {
      btn.dataset.akReady = "1";
      btn.addEventListener("click", () => {
        const item = btn.parentElement;
        const open = !item.classList.contains("is-open");
        item.classList.toggle("is-open", open);
        btn.setAttribute("aria-expanded", String(open));
      });
    });

    // Dlaždice 3 × 3 (desktop): seznam se musí vejít bez posuvníku, i v delších
    // překladech. Písmo se po půl pixelu zmenší jen v dlaždici, kde je potřeba.
    const tiles = [...root.querySelectorAll(".ak-areas--logo .ak-area")];
    if (tiles.length) {
      const fitAreas = () => tiles.forEach((tile) => {
        const box = tile.querySelector(".ak-acc__panel > div");
        const list = box && box.querySelector("ul");
        if (!list) return;
        tile.style.removeProperty("--ak-list-fs");
        if (!window.matchMedia("(min-width: 861px)").matches) return; // mobil: akordeon
        for (let fs = 13; list.offsetHeight > box.clientHeight && fs > 10; ) {
          fs -= 0.5;
          tile.style.setProperty("--ak-list-fs", fs + "px");
        }
      });
      fitAreas();
      let tm;
      window.addEventListener("resize", () => { clearTimeout(tm); tm = setTimeout(fitAreas, 150); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAreas);
    }

    // „Další …" (např. Další reference): rozbalí panel přímo na stránce, „+ → ×"
    root.querySelectorAll("[data-more]:not([data-ak-ready])").forEach((btn) => {
      btn.dataset.akReady = "1";
      const panel = document.getElementById(btn.getAttribute("aria-controls"));
      if (!panel) return;
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(open));
        panel.classList.toggle("is-open", open);
      });
      if (location.hash === "#" + panel.id) btn.click(); // odkaz …#ref-more otevře rovnou rozbalené
    });

    // Mapa: Google Maps se načte až po kliknutí (bez souhlasu s cookies se nic nenačítá)
    root.querySelectorAll("[data-map]:not([data-ak-ready])").forEach((box) => {
      box.dataset.akReady = "1";
      const btn = box.querySelector("[data-map-load]");
      if (!btn) return;
      btn.addEventListener("click", () => {
        const f = document.createElement("iframe");
        f.src = box.dataset.mapSrc;
        f.title = box.dataset.mapTitle || "Mapa";
        f.loading = "lazy";
        f.referrerPolicy = "no-referrer-when-downgrade";
        f.setAttribute("allowfullscreen", "");
        box.replaceChildren(f);
      });
    });

    initTabs(root);

    // Odkrytí — jen jednou; v editoru vše hned viditelné
    const items = [...root.querySelectorAll(".ak-reveal:not(.is-in), .ak-mask:not(.is-in)")];
    if (reduce || inEditor() || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    // Pozor: nadpis s maskou je oříznutý vlastním clip-path, takže by ho Chrome
    // v IntersectionObserveru vyhodnotil jako neviditelný (plocha 0) a nikdy by se
    // neodkryl. Proto se u masky sleduje její rodič. Pojistka: kontrola polohy při
    // posunu (přes requestAnimationFrame) odkryje vše, co už je na obrazovce nebo nad ní.
    const watch = new Map();
    items.forEach((el) => {
      const t = el.classList.contains("ak-mask") && el.parentElement ? el.parentElement : el;
      if (!watch.has(t)) watch.set(t, []);
      watch.get(t).push(el);
    });
    const show = (t) => { (watch.get(t) || []).forEach((el) => el.classList.add("is-in")); watch.delete(t); };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        show(en.target);
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    watch.forEach((_, t) => io.observe(t));
    let ticking = false;
    const sweep = () => {
      ticking = false;
      const limit = window.innerHeight * 0.95;
      watch.forEach((_, t) => { if (t.getBoundingClientRect().top < limit) { show(t); io.unobserve(t); } });
      if (!watch.size) window.removeEventListener("scroll", onScroll);
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("load", onScroll);
    setTimeout(onScroll, 400);
  }

  /* --- Záložky / drobné prvky uvnitř obsahu ------------------------------ */
  function initTabs(root) {
    // Rychlá navigace po skupinách týmu: podtrhne skupinu, která je právě na řadě
    root.querySelectorAll("[data-team-nav]:not([data-ak-ready])").forEach((nav) => {
      nav.dataset.akReady = "1";
      const links = [...nav.querySelectorAll("a[href^='#']")];
      const groups = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
      if (!groups.length) return;
      let ticking = false;
      const update = () => {
        ticking = false;
        const line = nav.getBoundingClientRect().bottom + 40;
        let cur = -1;
        groups.forEach((g, i) => { if (g.getBoundingClientRect().top <= line) cur = i; });
        links.forEach((a, i) => {
          const on = i === cur;
          a.classList.toggle("is-active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        const act = links[cur];
        const box = act && act.parentElement;
        if (box && box.scrollWidth > box.clientWidth) {
          const l = act.offsetLeft - box.offsetLeft, r = l + act.offsetWidth;
          if (l < box.scrollLeft || r > box.scrollLeft + box.clientWidth) box.scrollTo({ left: l - 16, behavior: reduce ? "auto" : "smooth" });
        }
      };
      window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    });

    // Pruhy specializací (profil): naplní se, až jsou vidět
    root.querySelectorAll("[data-skills]:not([data-ak-ready])").forEach((box) => {
      box.dataset.akReady = "1";
      if (reduce || !("IntersectionObserver" in window)) { box.classList.add("is-in"); return; }
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { box.classList.add("is-in"); io.disconnect(); } });
      io.observe(box);
    });
  }

  const start = () => { initGlobal(); initScope(document); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  // Elementor: po vykreslení / úpravě widgetu v editoru znovu inicializovat
  window.addEventListener("elementor/frontend/init", () => {
    if (!window.elementorFrontend || !window.elementorFrontend.hooks) return;
    window.elementorFrontend.hooks.addAction("frontend/element_ready/global", ($scope) => {
      const el = $scope && $scope[0] ? $scope[0] : null;
      if (el) initScope(el);
    });
  });
})();
