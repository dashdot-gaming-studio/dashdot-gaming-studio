(() => {
  const row = document.getElementById("playablesRow");
  const catalog = Array.isArray(window.DASHDOT_GAMES) ? window.DASHDOT_GAMES : [];
  if (!row) return;

  const localComingSoon = [
    {
      title: "SuperCar 2D",
      plays: "Local build • Racing",
      cardClass: "card-blue",
      icon: `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pCar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#0f172a"/></linearGradient></defs><rect width="180" height="230" fill="url(#pCar)"/><path d="M0 185 H180" stroke="#9b7bfa" stroke-width="4" stroke-dasharray="14 12"/><path d="M38 165 L52 126 Q58 114 72 114 H108 Q122 114 128 126 L142 165 Z" fill="#f8fafc"/><path d="M62 132 H118 L128 152 H52 Z" fill="#38bdf8" opacity=".9"/><circle cx="64" cy="168" r="14" fill="#0f172a" stroke="#9b7bfa" stroke-width="5"/><circle cx="116" cy="168" r="14" fill="#0f172a" stroke="#9b7bfa" stroke-width="5"/></svg>`
    },
    {
      title: "GoRun 2D",
      plays: "Local build • Runner",
      cardClass: "card-purple",
      icon: `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pRun" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#1e1b4b"/></linearGradient></defs><rect width="180" height="230" fill="url(#pRun)"/><circle cx="140" cy="52" r="26" fill="#c4b5fd" opacity=".25"/><path d="M0 180 L55 148 L112 176 L180 138 V230 H0 Z" fill="#120f26" opacity=".8"/><circle cx="92" cy="78" r="14" fill="#fff"/><path d="M88 96 L68 134 L98 148 L90 184 M86 106 L122 122 L136 106 M86 106 L60 116" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
    },
    {
      title: "BikeRider 2D",
      plays: "Local build • Riding",
      cardClass: "card-teal",
      icon: `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="pBike" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0d9488"/><stop offset="1" stop-color="#042f2e"/></linearGradient></defs><rect width="180" height="230" fill="url(#pBike)"/><path d="M0 172 Q90 138 180 168 V230 H0 Z" fill="#03211f" opacity=".85"/><circle cx="62" cy="158" r="26" fill="none" stroke="#99f6e4" stroke-width="9"/><circle cx="126" cy="158" r="26" fill="none" stroke="#99f6e4" stroke-width="9"/><path d="M62 158 L88 112 L114 120 L126 158 M88 112 L104 158 L114 120 M84 100 H116" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
    }
  ];

  const playableThumb = (g) => {
    if (g.thumb) {
      return `<img src="${g.thumb}" alt="${g.title}" style="width:100%;height:100%;object-fit:cover;">`;
    }
    const c = (g.category || "Arcade").toLowerCase();
    if (c.includes("runner")) {
      return `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="180" height="230" fill="#312e81"/><circle cx="96" cy="80" r="16" fill="#fff"/><path d="M92 100 L70 140 L100 154 L92 190 M88 110 L124 126 L140 110" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none"/></svg>`;
    }
    if (c.includes("racing")) {
      return `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="180" height="230" fill="#1d4ed8"/><path d="M20 165 L40 112 H140 L160 165 Z" fill="#fff"/><circle cx="58" cy="170" r="18" fill="#0f172a" stroke="#9b7bfa" stroke-width="5"/><circle cx="122" cy="170" r="18" fill="#0f172a" stroke="#9b7bfa" stroke-width="5"/></svg>`;
    }
    if (c.includes("puzzle")) {
      return `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><rect width="180" height="230" fill="#4338ca"/><rect x="42" y="68" width="96" height="96" rx="18" fill="#fff"/><circle cx="90" cy="116" r="20" fill="#4338ca"/></svg>`;
    }
    return `<svg viewBox="0 0 180 230" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="pgMore" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a855f7"/><stop offset="1" stop-color="#3b0764"/></linearGradient></defs><rect width="180" height="230" fill="url(#pgMore)"/><circle cx="90" cy="95" r="42" fill="rgba(255,255,255,.14)"/><path d="M78 76 L114 95 L78 114 Z" fill="#fff"/></svg>`;
  };

  const playableHtml = catalog.slice(0, 8).map((g, i) => {
    const colors = ["card-blue", "card-purple", "card-teal", "card-pink"];
    return `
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
            <span class="playable-plays">Playable now • ${g.category || "2D"}</span>
            <div class="playable-rating">
              <span class="rating-sq">DGS</span>
              <span class="age-pill">2D</span>
            </div>
          </div>
        </a>
      </article>
    `;
  }).join("");

  const soonHtml = localComingSoon.map(item => `
    <article class="playable-item">
      <div class="playable-card ${item.cardClass}">
        <div class="playable-thumb">${item.icon}</div>
        <span class="playable-btn soon">Coming Soon</span>
      </div>
      <div class="playable-meta">
        <div class="playable-name-row">
          <h3>${item.title}</h3>
          <span class="dots">⋮</span>
        </div>
        <span class="playable-plays">${item.plays}</span>
        <div class="playable-rating">
          <span class="rating-sq">DGS</span>
          <span class="age-pill">2D</span>
        </div>
      </div>
    </article>
  `).join("");

  row.innerHTML = playableHtml + soonHtml;
})();
