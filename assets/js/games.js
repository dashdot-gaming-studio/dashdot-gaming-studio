(() => {
  const DEFAULT_CLID = "p_ab4ea63d-31e0-4fa1-8905-eb8a03bd04cc";
  const GAMES = Array.isArray(window.DASHDOT_GAMES) ? window.DASHDOT_GAMES : [];

  const catalogEl = document.getElementById("gamesCatalog");
  const emptyEl = document.getElementById("gamesEmpty");
  const resetBtn = document.getElementById("gamesReset");
  const searchInput = document.getElementById("gameSearch");
  const filterRow = document.getElementById("gameFilterRow");

  const modal = document.getElementById("playerModal");
  const shell = modal ? modal.querySelector(".store-player-shell") : null;
  const frame = document.getElementById("gameFrame");
  const playerThumb = document.getElementById("playerThumb");
  const playerTitle = document.getElementById("playerTitle");
  const playerMeta = document.getElementById("playerMeta");
  const fsBtn = document.getElementById("fsBtn");
  const playerClose = document.getElementById("playerClose");

  let activeCategory = "all";
  let query = "";
  const DEFAULT_TITLE = document.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  const DEFAULT_DESC = metaDesc ? metaDesc.getAttribute("content") : "";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function extractSrc(input) {
    if (!input) return "";
    const str = String(input).trim();
    const m = str.match(/src\s*=\s*["']([^"']+)["']/i);
    return (m ? m[1] : str).trim();
  }

  function safeEmbedUrl(raw) {
    const src = extractSrc(raw);
    if (!src) return "";
    let url;
    try {
      url = new URL(src, window.location.origin);
    } catch (_) {
      return "";
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return "";
    if (!/[?&]clid=/i.test(url.href)) {
      url.searchParams.set("clid", DEFAULT_CLID);
    }
    return url.href;
  }

  function safeThumb(raw) {
    if (!raw) return "";
    try {
      const u = new URL(raw, window.location.origin);
      return (u.protocol === "https:" || (u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1"))) ? u.href : "";
    } catch (_) {
      return "";
    }
  }

  const allGames = GAMES.map((g, i) => ({
    id: String(g.id || `game-${i + 1}`).replace(/[^a-z0-9-_]/gi, ""),
    seoTitle: String(g.seoTitle || ""),
    seoDescription: String(g.seoDescription || ""),
    title: String(g.title || g.name || `Game ${i + 1}`),
    category: String(g.category || "Arcade"),
    meta: String(g.meta || `${g.category || "Arcade"} • Game`),
    description: String(g.description || "Instant browser game."),
    tags: String(g.tags || `${g.title || ""} ${g.category || ""} browser`),
    icon: String(g.icon || "arcade"),
    thumb: safeThumb(g.thumb || ""),
    embed: safeEmbedUrl(g.embed || g.url || "")
  })).filter(g => g.embed);

  function iconSvg(kind) {
    if (kind === "runner") return `<svg viewBox="0 0 96 96" width="56" height="56" aria-hidden="true"><rect width="96" height="96" rx="20" fill="#312e81"/><circle cx="50" cy="30" r="7" fill="#fff"/><path d="M47 39 L37 55 L52 62 L48 78 M46 44 L63 51 L70 45 M46 44 L33 49" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
    if (kind === "racer") return `<svg viewBox="0 0 96 96" width="56" height="56" aria-hidden="true"><rect width="96" height="96" rx="20" fill="#0f766e"/><path d="M22 62 L30 45 Q33 40 39 40 H61 Q67 40 70 45 L78 62 Z" fill="#fff"/><circle cx="32" cy="64" r="8" fill="#042f2e" stroke="#5eead4" stroke-width="3"/><circle cx="68" cy="64" r="8" fill="#042f2e" stroke="#5eead4" stroke-width="3"/></svg>`;
    if (kind === "puzzle") return `<svg viewBox="0 0 96 96" width="56" height="56" aria-hidden="true"><rect width="96" height="96" rx="20" fill="#4338ca"/><path d="M30 30 H66 V44 A6 6 0 1 1 66 56 V66 H52 A6 6 0 1 0 40 66 H30 Z" fill="#fff"/></svg>`;
    if (kind === "action") return `<svg viewBox="0 0 96 96" width="56" height="56" aria-hidden="true"><rect width="96" height="96" rx="20" fill="#7f1d1d"/><path d="M52 16 L28 52 H46 L42 80 L68 42 H50 Z" fill="#fde68a"/></svg>`;
    return `<svg viewBox="0 0 96 96" width="56" height="56" aria-hidden="true"><rect width="96" height="96" rx="20" fill="#5b21b6"/><rect x="20" y="30" width="56" height="36" rx="12" fill="#1e1b4b" stroke="#a78bfa" stroke-width="4"/><path d="M34 48 H44 M39 43 V53" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="46" r="4" fill="#f472b6"/><circle cx="66" cy="52" r="4" fill="#67e8f9"/></svg>`;
  }

  function buildCategoryChips() {
    if (!filterRow) return;
    const cats = [...new Set(allGames.map(g => g.category).filter(Boolean))].sort();
    filterRow.innerHTML = `<button class="filter-chip active" role="tab" aria-selected="true" data-category="all" type="button">All games</button>` +
      cats.map(c => `<button class="filter-chip" role="tab" aria-selected="false" data-category="${escapeHtml(c)}" type="button">${escapeHtml(c)}</button>`).join("");

    filterRow.querySelectorAll(".filter-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        activeCategory = chip.dataset.category || "all";
        filterRow.querySelectorAll(".filter-chip").forEach(c => {
          const on = c === chip;
          c.classList.toggle("active", on);
          c.setAttribute("aria-selected", String(on));
        });
        render();
      });
    });
  }

  function isNativeFs() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  }
  function syncFsUi() {
    const active = isNativeFs() || modal?.classList.contains("is-fs");
    if (fsBtn) fsBtn.textContent = active ? "Minimize" : "Fullscreen";
    modal?.classList.toggle("is-fs", active);
  }
  function exitAllFs() {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else if (document.webkitFullscreenElement) document.webkitExitFullscreen?.();
    modal?.classList.remove("is-fs");
    syncFsUi();
  }
  function toggleFullscreen() {
    if (!modal) return;
    if (isNativeFs() || modal.classList.contains("is-fs")) return exitAllFs();
    const target = shell || modal;
    const req = target.requestFullscreen || target.webkitRequestFullscreen || target.mozRequestFullScreen || target.msRequestFullscreen;
    if (req) {
      Promise.resolve(req.call(target)).then(syncFsUi).catch(() => { modal.classList.add("is-fs"); syncFsUi(); });
    } else {
      modal.classList.add("is-fs");
      syncFsUi();
    }
  }

  function openPlayer(game, updateUrl = true) {
    if (!game || !frame || !modal) return;
    playerTitle.textContent = game.title;
    playerMeta.textContent = game.meta;
    if (playerThumb) {
      if (game.thumb) {
        playerThumb.src = game.thumb;
        playerThumb.alt = game.title;
        playerThumb.hidden = false;
      } else {
        playerThumb.hidden = true;
      }
    }
    frame.src = game.embed;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    document.title = game.seoTitle || `${game.title} — Play Free Online | DashDot Games`;
    if (metaDesc) metaDesc.setAttribute("content", game.seoDescription || `Play ${game.title} free online on DashDot. ${game.description}`);
    syncFsUi();
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("game", game.id);
      history.replaceState(null, "", url.toString());
    }
  }

  function closePlayer(clearUrl = true) {
    if (!modal) return;
    exitAllFs();
    modal.hidden = true;
    if (frame) frame.src = "about:blank";
    document.body.style.overflow = "";
    document.title = DEFAULT_TITLE;
    if (metaDesc) metaDesc.setAttribute("content", DEFAULT_DESC);
    if (clearUrl) {
      const url = new URL(window.location.href);
      url.searchParams.delete("game");
      history.replaceState(null, "", url.toString());
    }
  }

  function render() {
    const q = query.trim().toLowerCase();
    const scored = allGames.map(g => {
      const matchCat = activeCategory === "all" || g.category.toLowerCase() === activeCategory.toLowerCase();
      const hay = `${g.title} ${g.category} ${g.meta} ${g.description} ${g.tags}`.toLowerCase();
      const titleHit = q && g.title.toLowerCase().includes(q);
      const catHit = q && g.category.toLowerCase().includes(q);
      const hayHit = q && hay.includes(q);
      const match = matchCat && (!q || hayHit);
      const score = (titleHit ? 3 : 0) + (catHit ? 2 : 0) + (hayHit ? 1 : 0);
      return { g, match, score, isMatch: !!q && match };
    }).filter(x => x.match);

    scored.sort((a, b) => b.score - a.score);

    if (emptyEl) emptyEl.hidden = scored.length !== 0;

    catalogEl.innerHTML = scored.map(({ g, isMatch }) => `
      <article class="game-split${isMatch ? ' is-match' : ''}" data-id="${escapeHtml(g.id)}">
        <div class="app-icon" aria-hidden="true">
          ${g.thumb ? `<img src="${escapeHtml(g.thumb)}" alt="${escapeHtml(g.title)} icon" loading="lazy" width="160" height="160">` : iconSvg(g.icon)}
        </div>
        <div class="app-info">
          <div class="app-top">
            <h3><a href="games/${escapeHtml(g.id)}.html">${escapeHtml(g.title)}</a></h3>
          </div>
          <span class="app-genre">${escapeHtml(g.meta)}</span>
          <p>${escapeHtml(g.description)}</p>
          <div class="card-foot">
            <button class="try-btn" type="button" data-play="${escapeHtml(g.id)}" aria-label="Try ${escapeHtml(g.title)}">Try it</button>
            <span class="meta-tag">${escapeHtml(g.category)} · 2D</span>
          </div>
        </div>
      </article>
    `).join("");

    catalogEl.querySelectorAll("[data-play]").forEach(btn => {
      btn.addEventListener("click", () => {
        const game = allGames.find(x => x.id === btn.dataset.play);
        if (game) openPlayer(game);
      });
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", e => {
      query = e.target.value;
      render();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      query = "";
      activeCategory = "all";
      if (searchInput) searchInput.value = "";
      filterRow?.querySelectorAll(".filter-chip").forEach(c => {
        const on = c.dataset.category === "all";
        c.classList.toggle("active", on);
        c.setAttribute("aria-selected", String(on));
      });
      render();
    });
  }

  if (playerClose) playerClose.addEventListener("click", () => closePlayer(true));
  if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);
  if (modal) modal.addEventListener("click", e => { if (e.target === modal) closePlayer(true); });

  ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"].forEach(evt => {
    document.addEventListener(evt, () => {
      if (!isNativeFs() && modal && !modal.hidden) modal.classList.remove("is-fs");
      syncFsUi();
    });
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && modal && !modal.hidden) {
      if (isNativeFs()) exitAllFs();
      else if (modal.classList.contains("is-fs")) { modal.classList.remove("is-fs"); syncFsUi(); }
      else closePlayer(true);
    }
  });

  buildCategoryChips();
  render();

  const requested = new URLSearchParams(window.location.search).get("game");
  if (requested) {
    const initial = allGames.find(g => g.id === requested);
    if (initial) openPlayer(initial, false);
  }
})();
