const searchInput = document.querySelector("#game-search");
const filterButtons = [...document.querySelectorAll(".filter-button")];
const gameCards = [...document.querySelectorAll(".game-card")];
const emptyState = document.querySelector("#empty-state");

let activeCategory = "all";

function updateGames() {
  const query = searchInput.value.trim().toLowerCase();
  let visibleCount = 0;

  for (const card of gameCards) {
    const matchesCategory = activeCategory === "all" || card.dataset.category === activeCategory;
    const matchesSearch = card.dataset.title.toLowerCase().includes(query);
    const visible = matchesCategory && matchesSearch;
    card.hidden = !visible;
    if (visible) visibleCount++;
  }

  emptyState.hidden = visibleCount > 0;
}

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.filter;
    for (const item of filterButtons) {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-pressed", String(selected));
    }
    updateGames();
  });
}

searchInput.addEventListener("input", updateGames);
