# Nexus Launcher

A single-file **portable desktop game and show library** designed to organize, launch, and track all your games, movies, and shows from a single unified workspace. Powered by a Go backend and an embedded, responsive HTML5/Vanilla CSS/JS frontend.

---

## 🚀 Key Features

*   **Deep Steam Scanning:** Scans for installed Steam games natively on your PC, and parses Steam's `localconfig.vdf` files to extract your uninstalled games list, letting you approve and import them into your library.
*   **Web & Custom File Launching:** Associate any library item with local executables, directories, or web links (e.g., Netflix, YouTube). The backend executes them invisibly without flashing console command windows.
*   **Advanced Media Tracking:** Built-in tracker for Shows/Movies to count seasons and episodes individually. Easily mark media as Watched/Unwatched or games as Installed/Uninstalled.
*   **Indecisive Minigames:** Select multiple games and let the launcher decide what to play next using:
    *   **Roulette Spin:** A slot-machine wheel animation that spins and selects a random winner.
    *   **King of the Hill:** An interactive bracket tournament pitting games 1-on-1 until you declare an ultimate winner.

---
### Portable version
*   Unzip the archive and launch the executable. No installation required.

### Dev version
*   Clone the repo and run `build.ps1` to build and create the portable zip file.

---
## 📁 Directory Structure
*   `main.go`: Go backend server handling scan, dialogs, image cache proxying, and command execution.
*   `index.html`: Main application interface structure.
*   `css/style.css`: Responsive design, animations, variables, and theme configurations.
*   `js/app.js`: State management, library grid rendering, event listeners, and minigames logic.
*   `data/`: Local storage containing `library.json` (your library items) and `settings.json` (folder scan paths and settings). Created dynamically on run.
