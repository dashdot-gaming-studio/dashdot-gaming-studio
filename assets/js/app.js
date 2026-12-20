(() => {
  const menuToggle = document.getElementById("menuToggle");
  const drawer = document.getElementById("mobileDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerClose = document.getElementById("drawerClose");

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add("open");
    if (drawerBackdrop) {
      drawerBackdrop.hidden = false;
      requestAnimationFrame(() => drawerBackdrop.classList.add("open"));
    }
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove("open");
    if (drawerBackdrop) {
      drawerBackdrop.classList.remove("open");
      setTimeout(() => { drawerBackdrop.hidden = true; }, 220);
    }
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  }

  if (menuToggle && drawer) {
    menuToggle.addEventListener("click", () => {
      if (drawer.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
  }
  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && drawer?.classList.contains("open")) closeDrawer();
  });

  if (drawer) {
    drawer.querySelectorAll("[data-close-drawer]").forEach(link => {
      link.addEventListener("click", closeDrawer);
    });
  }
})();
