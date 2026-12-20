(() => {
  const row = document.getElementById("playablesRow");
  const catalog = Array.isArray(window.DASHDOT_GAMES) ? window.DASHDOT_GAMES : [];
  if (!row) return;

  const playableThumb = (g) => {
    if (g.thumb) {
      return `<img src="${g.thumb}" alt="${g.title}" style="width:100%;height:100%;object-fit:cover;">`;
    }
    return `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="180" height="230" fill="#5b21b6"/><circle cx="90" cy="100" r="40" fill="rgba(255,255,255,.16)"/><path d="M78 80 L114 100 L78 120 Z" fill="#fff"/></svg>`;
  };

  const colors = ["card-blue", "card-purple", "card-teal", "card-pink"];

  row.innerHTML = catalog.slice(0, 10).map((g, i) => `
    <article class="playable-item">
      <a class="playable-card-link" href="games.html?game=${encodeURIComponent(g.id)}">
        <div class="playable-card ${colors[i % colors.length]}">
          <div class="playable-thumb">${playableThumb(g)}</div>
          <span class="playable-btn">Play</span>
        </div>
        <div class="playable-meta">
          <div class="playable-name-row">
            <h3>${g.title}</h3>
            <span class="dots">⋮</span>
          </div>
          <span class="playable-plays">Playable now • ${g.category || "Game"}</span>
          <div class="playable-rating">
            <span class="rating-sq">DGS</span>
            <span class="age-pill">Free</span>
          </div>
        </div>
      </a>
    </article>
  `).join("");
})();
