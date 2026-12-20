(() => {
  const DEFAULT_CLID = "p_ab4ea63d-31e0-4fa1-8905-eb8a03bd04cc";
  const GAMES = Array.isArray(window.DASHDOT_GAMES) ? window.DASHDOT_GAMES : [];

  const catalogEl = document.getElementById("gamesCatalog");
  const countEl = document.getElementById("gameCount");
  const emptyEl = document.getElementById("gamesEmpty");
  const resetBtn = document.getElementById("gamesReset");
  const searchInput = document.getElementById("gameSearch");
  const filterRow = document.getElementById("gameFilterRow");

  const playerCard = document.getElementById("playerCard");
  const frame = document.getElementById("gameFrame");
  const playerTitle = document.getElementById("playerTitle");
  const playerMeta = document.getElementById("playerMeta");
  const openNewTab = document.getElementById("openNewTab");
  const fsBtn = document.getElementById("fsBtn");
  const embedWrap = document.getElementById("embedWrap");

  let activeCategory = "all";
  let query = "";

  function extractSrc(input) {
    if (!input) return "";
    const str = String(input).trim();
    const m = str.match(/src\s*=\s*["']([^"']+)["']/i);
    return (m ? m[1] : str).trim();
  }

  function withClid(url) {
    if (!url) return url;
    if (/[?&]clid=/i.test(url)) return url;
    return url + (url.includes("?") ? "&" : "?") + "clid=" + encodeURIComponent(DEFAULT_CLID);
  }

  function normalizeGame(g, index) {
    const url = withClid(extractSrc(g.embed || g.url || ""));
    return {
      id: g.id || `game-${index + 1}`,
      title: g.title || g.name || `Game ${index + 1}`,
      category: g.category || "Arcade",
      meta: g.meta || `${g.category || "Arcade"} • 2D`,
      description: g.description || "Instant 2D browser game.",
      tags: g.tags || `${g.title || ""} ${g.category || ""} 2d`,
      icon: g.icon || "arcade",
      thumb: g.thumb || "",
      embed: url
    };
  }

  const allGames = GAMES.map(normalizeGame).filter(g => g.embed);

  function iconSvg(kind) {
    if (kind === "runner") {
      return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#312e81"/><circle cx="50" cy="30" r="7" fill="#fff"/><path d="M47 39 L37 55 L52 62 L48 78 M46 44 L63 51 L70 45 M46 44 L33 49" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M14 38 H30 M10 50 H26" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/></svg>`;
    }
    if (kind === "racer") {
      return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#0f766e"/><path d="M14 66 H82" stroke="#99f6e4" stroke-width="3" stroke-dasharray="9 7"/><path d="M22 62 L30 45 Q33 40 39 40 H61 Q67 40 70 45 L78 62 Z" fill="#fff"/><circle cx="32" cy="64" r="8" fill="#042f2e" stroke="#5eead4" stroke-width="3"/><circle cx="68" cy="64" r="8" fill="#042f2e" stroke="#5eead4" stroke-width="3"/></svg>`;
    }
    if (kind === "puzzle") {
      return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#4338ca"/><path d="M30 30 H66 V44 A6 6 0 1 1 66 56 V66 H52 A6 6 0 1 0 40 66 H30 Z" fill="#fff"/></svg>`;
    }
    if (kind === "action") {
      return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#7f1d1d"/><path d="M52 16 L28 52 H46 L42 80 L68 42 H50 Z" fill="#fde68a"/></svg>`;
    }
    if (kind === "arcade") {
      return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#5b21b6"/><rect x="20" y="30" width="56" height="36" rx="12" fill="#1e1b4b" stroke="#a78bfa" stroke-width="4"/><path d="M34 48 H44 M39 43 V53" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="58" cy="46" r="4" fill="#f472b6"/><circle cx="66" cy="52" r="4" fill="#67e8f9"/></svg>`;
    }
    return `<svg viewBox="0 0 96 96" width="64" height="64"><rect width="96" height="96" rx="20" fill="#5b21b6"/><rect x="22" y="22" width="18" height="18" rx="5" fill="#c4b5fd"/><rect x="54" y="30" width="20" height="20" rx="6" fill="#fff"/><circle cx="34" cy="64" r="9" fill="#67e8f9"/><circle cx="64" cy="66" r="7" fill="#f472b6"/></svg>`;
  }

  function buildCategoryChips() {
    if (!filterRow) return;
    const cats = [...new Set(allGames.map(g => g.category).filter(Boolean))].sort();
    filterRow.innerHTML = `<button class="filter-chip active" data-category="all" type="button">All games</button>` +
      cats.map(c => `<button class="filter-chip" data-category="${c}" type="button">${c}</button>`).join("");

    filterRow.querySelectorAll(".filter-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        activeCategory = chip.dataset.category || "all";
        filterRow.querySelectorAll(".filter-chip").forEach(c => c.classList.toggle("active", c === chip));
        render();
      });
    });
  }

  function loadGame(game, updateUrl = true) {
    if (!game || !frame) return;
    playerTitle.textContent = game.title;
    playerMeta.textContent = game.meta;
    frame.src = game.embed;
    if (openNewTab) openNewTab.href = game.embed;
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("game", game.id);
      history.replaceState(null, "", url.toString());
    }
    playerCard?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function render() {
    const q = query.trim().toLowerCase();
    const filtered = allGames.filter(g => {
      const matchCat = activeCategory === "all" || g.category.toLowerCase() === activeCategory.toLowerCase();
      const hay = `${g.title} ${g.category} ${g.meta} ${g.description} ${g.tags}`.toLowerCase();
      return matchCat && (!q || hay.includes(q));
    });

    if (countEl) countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "game" : "games"}`;
    if (emptyEl) emptyEl.hidden = filtered.length !== 0;

    catalogEl.innerHTML = filtered.map(g => `
      <article class="store-app game-item" data-id="${g.id}">
        <div class="app-icon" aria-hidden="true">${g.thumb ? `<img src="${g.thumb}" alt="${g.title}" style="width:100%;height:100%;object-fit:cover;">` : iconSvg(g.icon)}</div>
        <div class="app-info">
          <div class="app-top">
            <h3>${g.title}</h3>
            <button class="play-pill" type="button" data-play="${g.id}">Play</button>
          </div>
          <span class="app-genre">${g.meta}</span>
          <p>${g.description}</p>
        </div>
      </article>
    `).join("");

    catalogEl.querySelectorAll("[data-play]").forEach(btn => {
      btn.addEventListener("click", () => {
        const game = allGames.find(x => x.id === btn.dataset.play);
        if (game) loadGame(game);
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
      filterRow?.querySelectorAll(".filter-chip").forEach(c => c.classList.toggle("active", c.dataset.category === "all"));
      render();
    });
  }

  if (fsBtn && embedWrap) {
    fsBtn.addEventListener("click", () => {
      if (embedWrap.requestFullscreen) embedWrap.requestFullscreen();
      else if (embedWrap.webkitRequestFullscreen) embedWrap.webkitRequestFullscreen();
    });
  }

  buildCategoryChips();
  render();

  // Initial game from ?game= or first catalog item
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("game");
  const initial = allGames.find(g => g.id === requested) || allGames[0];
  if (initial) loadGame(initial, false);
})();
