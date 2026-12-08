# Palacio de Español VR

A 7th-grade Spanish test VR study guide for **Meta Quest 3** (WebXR + Three.js), combining the **Method of Loci (Memory Palace)** with an interactive **3D Flashcard Station**.

## Playing on Meta Quest 3 (No Developer Account Required)

Like `BombersCanyon` and `RoboWarMR`, this project builds a static PWA bundle into `docs/` hosted on **GitHub Pages** with trusted HTTPS:

1. Build the GitHub Pages output:
   ```bash
   npm run build:pages
   ```
2. Commit and push the repository to GitHub (for example via **GitHub Desktop → Publish repository**).
3. On GitHub, open **Settings → Pages**, set **Source** to **Deploy from a branch**, pick branch `main` and folder `/docs`, then save.
4. On your Meta Quest 3, open **Meta Quest Browser** and visit:
   `https://<your-github-username>.github.io/<repo-name>/`
5. Tap **Enter VR** (and optionally install it to your Quest library via the browser's Install/PWA icon).

---

## Controls

### Meta Quest 3 (In VR)
- **Point & Trigger:** Click any of the 16 classroom objects to hear its Spanish pronunciation and view its Method of Loci card, or interact with the 3D Flashcard Board and `Start Loci Quiz` wall button.
- **¿Dónde está? Prepositions Station:** Walk to the table + chair station right of center, press **▶ Empezar**, and click where the prompted item goes (`encima de`, `debajo de`, `entre`, etc.).
- **Left Thumbstick:** Smooth walk around the classroom.
- **Right Thumbstick:** 30° snap turn.

### Desktop (Mac Browser Testing)
- **Click:** Select classroom objects, Flashcard Board buttons, or ¿Dónde está? target zones.
- **WASD / Arrow Keys:** Move around.
- **Q / E or Right-Drag:** Look / turn around.
- **Top-left HUD:** Switch between **Explore Loci** and **Loci Quiz**, summon the Flashcard Board, jump straight to the **¿Dónde está? Game** station, or switch among the 10 study decks.

---

## Local Development

```bash
npm install
npm run dev
```

- HTTPS dev server (required for Quest LAN WebXR): `https://localhost:5173` (or `https://<your-mac-lan-ip>:5173` on Quest Browser, accepting the self-signed cert).
- Plain HTTP dev server (quick Mac testing): `npm run dev:http` → `http://localhost:5174`.
- Typecheck: `npm run typecheck`
- Build GitHub Pages bundle (`docs/`): `npm run build:pages`
