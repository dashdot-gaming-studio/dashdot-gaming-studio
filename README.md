<div align="center">

# DashDot

**Free browser games — instant play, zero downloads.**

[Live Website](https://dashdot.ownowl.app) • [Games Catalog](https://dashdot.ownowl.app/games.html) • [Blog](https://dashdot.ownowl.app/blog.html)

</div>

---

## About

**DashDot** is a free browser gaming portal by **DashDot Gaming Studio**.
It brings 20 curated browser games across racing, puzzle, action, sports,
simulation and casual genres — playable instantly with no installs.

Games are embedded from **Playgama Partners** via secure iframes, while
DashDot provides a fast, dark-themed store-style catalog, search, category
filters, fullscreen/minimize player controls and dedicated SEO pages.

---

## Quick Links

| Section | Link |
| --- | --- |
| Home | [dashdot.ownowl.app](https://dashdot.ownowl.app/) |
| All Games | [games.html](https://dashdot.ownowl.app/games.html) |
| Blog | [blog.html](https://dashdot.ownowl.app/blog.html) |
| Terms | [terms.html](https://dashdot.ownowl.app/terms.html) |
| Disclaimer | [disclaimer.html](https://dashdot.ownowl.app/disclaimer.html) |

---

## Features

- **20 curated browser games** with 1:1 store-style thumbnails
- **Instant play** — embedded player with no downloads
- **Fullscreen & Minimize** controls inside the player
- **Search & category filters** across the catalog
- **Dedicated SEO page** for every game (`games/<slug>.html`)
- **VideoGame & Breadcrumb schema**, Open Graph, canonical tags
- **Sitemap & robots.txt** for Google Search Console
- **Blog, Terms & Disclaimer** pages
- **Responsive dark UI** with pure black background and `#9b7bfa` purple accent
- **DGS monogram** favicon (`favicon.ico`, SVG, PNG, Apple touch icon)

---

## Game Catalog

### Block 1 — Action, Adventure & Arcade

| Game | Category |
| --- | --- |
| [Escape School Duel](https://dashdot.ownowl.app/games/escape-school-duel.html) | Action |
| [Boys: Battle for the District](https://dashdot.ownowl.app/games/boys-battle-for-the-district.html) | Action |
| [Dinosaur Park: Jurassic World](https://dashdot.ownowl.app/games/dinosaur-park-jurassic-dino-world.html) | Adventure |
| [Robby Mini Games](https://dashdot.ownowl.app/games/robby-mini-games.html) | Arcade |
| [Empire of Warriors](https://dashdot.ownowl.app/games/empire-of-warriors.html) | Strategy |

### Block 2 — Racing, Driving & Sports

| Game | Category |
| --- | --- |
| [Monster Truck Racing](https://dashdot.ownowl.app/games/monster-truck-racing-game-truck-race.html) | Racing |
| [Traffic Rush Online](https://dashdot.ownowl.app/games/traffic-rush-online.html) | Racing |
| [Car Parking: Driving Game](https://dashdot.ownowl.app/games/car-parking-driving-game.html) | Driving |
| [Car Crash Sandbox](https://dashdot.ownowl.app/games/car-crash-sandbox.html) | Driving |
| [Basket Random](https://dashdot.ownowl.app/games/basket-random.html) | Sports |
| [Wonder Goal: Football Kick](https://dashdot.ownowl.app/games/wonder-goal-fun-football-kick.html) | Sports |
| [Field Master](https://dashdot.ownowl.app/games/field-master.html) | Sports |

### Block 3 — Puzzle, Casual & Simulation

| Game | Category |
| --- | --- |
| [Tricky Story: Friendly Help](https://dashdot.ownowl.app/games/tricky-story-friendly-help.html) | Puzzle |
| [Liquid Sort](https://dashdot.ownowl.app/games/liquid-sort.html) | Puzzle |
| [Hidden Objects: Home Sweet Home](https://dashdot.ownowl.app/games/hidden-objects-home-sweet-home.html) | Puzzle |
| [Draw Flag: ASMR Painting Games](https://dashdot.ownowl.app/games/draw-flag-asmr-painting-games.html) | Casual |
| [Kitchen Crunch](https://dashdot.ownowl.app/games/kitchen-crunch.html) | Casual |
| [Clean Up Mini Games](https://dashdot.ownowl.app/games/clean-up-mini-games.html) | Casual |
| [Idle Vlogger Simulator](https://dashdot.ownowl.app/games/idle-vlogger-simulator.html) | Simulation |
| [Burger Restaurant Simulator 3D](https://dashdot.ownowl.app/games/burger-restaurant-simulator-3d.html) | Simulation |

---

## Tech Stack

| Layer | Used |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Hosting | GitHub Pages |
| Domain | `dashdot.ownowl.app` (`CNAME`) |
| Game Embeds | Playgama Partners iframe API |
| Fonts | Fredoka, Outfit (Google Fonts) |
| SEO | Sitemap, robots.txt, JSON-LD Schema, OG tags |

---

## Repository Structure

```text
dashdot-gaming-studio/
├── index.html                  # Homepage + Playables shelf
├── games.html                  # Full game catalog + player modal
├── blog.html                   # Blog hub
├── terms.html                  # Terms of Service
├── disclaimer.html             # Disclaimer
├── robots.txt                  # Crawler rules
├── sitemap.xml                 # 27 URLs sitemap
├── CNAME                       # Custom domain
├── favicon.ico                 # Root multi-size favicon
├── favicon-32x32.png
├── apple-touch-icon.png
├── assets/
│   ├── css/style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── games.js
│   │   ├── games-data.js
│   │   └── playables-home.js
│   └── favicon.svg
├── blog/
│   ├── how-we-embed-games.html
│   └── free-browser-games-guide.html
└── games/
    └── <game-slug>.html        # 20 static SEO game pages
cd ~/dashdot-gaming-studio && cat << 'EOF' > README.md
<div align="center">

# DashDot

**Free browser games — instant play, zero downloads.**

[Live Website](https://dashdot.ownowl.app) • [Games Catalog](https://dashdot.ownowl.app/games.html) • [Blog](https://dashdot.ownowl.app/blog.html)

</div>

---

## About

**DashDot** is a free browser gaming portal by **DashDot Gaming Studio**.
It brings 20 curated browser games across racing, puzzle, action, sports,
simulation and casual genres — playable instantly with no installs.

Games are embedded from **Playgama Partners** via secure iframes, while
DashDot provides a fast, dark-themed store-style catalog, search, category
filters, fullscreen/minimize player controls and dedicated SEO pages.

---

## Quick Links

| Section | Link |
| --- | --- |
| Home | [dashdot.ownowl.app](https://dashdot.ownowl.app/) |
| All Games | [games.html](https://dashdot.ownowl.app/games.html) |
| Blog | [blog.html](https://dashdot.ownowl.app/blog.html) |
| Terms | [terms.html](https://dashdot.ownowl.app/terms.html) |
| Disclaimer | [disclaimer.html](https://dashdot.ownowl.app/disclaimer.html) |

---

## Features

- **20 curated browser games** with 1:1 store-style thumbnails
- **Instant play** — embedded player with no downloads
- **Fullscreen & Minimize** controls inside the player
- **Search & category filters** across the catalog
- **Dedicated SEO page** for every game (`games/<slug>.html`)
- **VideoGame & Breadcrumb schema**, Open Graph, canonical tags
- **Sitemap & robots.txt** for Google Search Console
- **Blog, Terms & Disclaimer** pages
- **Responsive dark UI** with pure black background and `#9b7bfa` purple accent
- **DGS monogram** favicon (`favicon.ico`, SVG, PNG, Apple touch icon)

---

## Game Catalog

### Block 1 — Action, Adventure & Arcade

| Game | Category |
| --- | --- |
| [Escape School Duel](https://dashdot.ownowl.app/games/escape-school-duel.html) | Action |
| [Boys: Battle for the District](https://dashdot.ownowl.app/games/boys-battle-for-the-district.html) | Action |
| [Dinosaur Park: Jurassic World](https://dashdot.ownowl.app/games/dinosaur-park-jurassic-dino-world.html) | Adventure |
| [Robby Mini Games](https://dashdot.ownowl.app/games/robby-mini-games.html) | Arcade |
| [Empire of Warriors](https://dashdot.ownowl.app/games/empire-of-warriors.html) | Strategy |

### Block 2 — Racing, Driving & Sports

| Game | Category |
| --- | --- |
| [Monster Truck Racing](https://dashdot.ownowl.app/games/monster-truck-racing-game-truck-race.html) | Racing |
| [Traffic Rush Online](https://dashdot.ownowl.app/games/traffic-rush-online.html) | Racing |
| [Car Parking: Driving Game](https://dashdot.ownowl.app/games/car-parking-driving-game.html) | Driving |
| [Car Crash Sandbox](https://dashdot.ownowl.app/games/car-crash-sandbox.html) | Driving |
| [Basket Random](https://dashdot.ownowl.app/games/basket-random.html) | Sports |
| [Wonder Goal: Football Kick](https://dashdot.ownowl.app/games/wonder-goal-fun-football-kick.html) | Sports |
| [Field Master](https://dashdot.ownowl.app/games/field-master.html) | Sports |

### Block 3 — Puzzle, Casual & Simulation

| Game | Category |
| --- | --- |
| [Tricky Story: Friendly Help](https://dashdot.ownowl.app/games/tricky-story-friendly-help.html) | Puzzle |
| [Liquid Sort](https://dashdot.ownowl.app/games/liquid-sort.html) | Puzzle |
| [Hidden Objects: Home Sweet Home](https://dashdot.ownowl.app/games/hidden-objects-home-sweet-home.html) | Puzzle |
| [Draw Flag: ASMR Painting Games](https://dashdot.ownowl.app/games/draw-flag-asmr-painting-games.html) | Casual |
| [Kitchen Crunch](https://dashdot.ownowl.app/games/kitchen-crunch.html) | Casual |
| [Clean Up Mini Games](https://dashdot.ownowl.app/games/clean-up-mini-games.html) | Casual |
| [Idle Vlogger Simulator](https://dashdot.ownowl.app/games/idle-vlogger-simulator.html) | Simulation |
| [Burger Restaurant Simulator 3D](https://dashdot.ownowl.app/games/burger-restaurant-simulator-3d.html) | Simulation |

---

## Tech Stack

| Layer | Used |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Hosting | GitHub Pages |
| Domain | `dashdot.ownowl.app` (`CNAME`) |
| Game Embeds | Playgama Partners iframe API |
| Fonts | Fredoka, Outfit (Google Fonts) |
| SEO | Sitemap, robots.txt, JSON-LD Schema, OG tags |

---

## Repository Structure

    dashdot-gaming-studio/
    ├── index.html
    ├── games.html
    ├── blog.html
    ├── terms.html
    ├── disclaimer.html
    ├── robots.txt
    ├── sitemap.xml
    ├── CNAME
    ├── favicon.ico
    ├── favicon-32x32.png
    ├── apple-touch-icon.png
    ├── assets/
    │   ├── css/style.css
    │   ├── js/
    │   │   ├── app.js
    │   │   ├── games.js
    │   │   ├── games-data.js
    │   │   └── playables-home.js
    │   └── favicon.svg
    ├── blog/
    └── games/

---

## Local Development

    cd ~/dashdot-gaming-studio
    python -m http.server 8000

Open `http://127.0.0.1:8000` in your browser. Stop with `Ctrl+C`.

---

## Connect

| Platform | Link |
| --- | --- |
| Website | [dashdot.ownowl.app](https://dashdot.ownowl.app/) |
| BioSite | [bio.site/DashDot_](https://bio.site/DashDot_) |
| YouTube | [@DashDotGames](https://www.youtube.com/@DashDotGames) |
| GitHub | [dashdot-gaming-studio](https://github.com/dashdot-gaming-studio) |
| Contact | [Email](mailto:dashdot.gaming.studio@gmail.com) |

<div align="center">

**© 2026. DashDot Gaming Studio.**

</div>
