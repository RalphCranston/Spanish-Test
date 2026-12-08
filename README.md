# Palacio de Español VR

A unified 7th-grade Spanish vocabulary VR study game for **Meta Quest 3** (WebXR + Three.js), set inside a sunlit 3D Spanish classroom with a **VR Slingshot** and a live **Chalkboard Quiz Tally (0/5 → 5/5)**.

## The 5 Vocabulary Quizzes (Pass All 5!)

Shoot any quiz card on the front chalkboard with your slingshot to begin:

1. **La Clase (Slingshot Destruction):** Hear and read ONLY the Spanish word — find and shoot all 26 classroom people, objects, and miniature campus dioramas (`el laboratorio`, `el estadio`, `la biblioteca`, `la librería`, `la cafetería`, `la casa`, `la universidad`). Right hits explode; wrong hits bounce off!
2. **Las Materias (Book Stacking):** 21 thin English-titled subject books are scattered around the classroom. Follow the teacher's Spanish instructions (`"Pon el libro de biología en mi escritorio"`, `"encima de ese"`) to pick up and stack all 21 books onto the teacher's desk.
3. **Verbos (Illustrated Flashcard Slingshot):** 32 illustrated verb flashcards are arranged randomly on the chalkboard. Shoot the card matching the teacher's spoken Spanish verb to blow it up; wrong shots bounce off!
4. **Preposiciones y Adverbios (Desk Placement):** Follow Spanish placement prompts around the teacher's desk (`encima`, `debajo`, `delante`, `detrás`, `a la izquierda`, `a la derecha`, `entre`, `al lado`, `en`, `con`, `sin`, `cerca`, `allí`, `allá`, `lejos`) and click the matching spot.
5. **Los Días de la Semana (Chalkboard Slingshot):** Shoot the English tile on the chalkboard matching the teacher's Spanish prompt (`¿Cuándo?`, `¿Qué día es hoy?`, `Hoy es...`, `la semana`, `lunes`–`domingo`).

---

## Controls

### Meta Quest 3 (In VR)
- **Right Controller Trigger:** Fire the 3D slingshot (Quizzes 1, 3, 5 & Chalkboard Menu) or pick up / place items (Quizzes 2 & 4).
- **Left Controller Trigger:** Laser pointer click for `🔊 Repetir`, `💡 Pista` (Hint), `↩ Menú`, or picking up/placing items.
- **Hint Mechanic (`💡 Pista` / `💡 Hint`):** Reveals the English answer as first-and-last-letter blanks (e.g., `to b_y`, `the w____w`). Hinted words still succeed/explode when answered, then return later so you must answer without a hint to truly clear them!
- **Left Thumbstick:** Smooth walk around the classroom.
- **Right Thumbstick:** 30° snap turn.

### Desktop (Mac Browser Testing)
- **Left Click:** Fire slingshot toward cursor (Quizzes 1, 3, 5 & Menu) or pick up / place items (Quizzes 2 & 4).
- **WASD / Arrow Keys:** Move around.
- **Q / E or Right-Drag:** Look / turn around.

---

## Playing on Meta Quest 3 (GitHub Pages PWA)

1. Build the GitHub Pages bundle:
   ```bash
   npm run build:pages
   ```
2. Commit and push to GitHub (via **GitHub Desktop**).
3. On GitHub, **Settings → Pages** → Deploy from branch `main`, folder `/docs`.
4. On Meta Quest 3, open **Meta Quest Browser** and visit:
   `https://ralphcranston.github.io/Spanish-Test/`
5. Tap **Enter VR**.

## Local Development

```bash
npm install
npm run dev       # HTTPS on :5173 (for Quest LAN testing)
npm run dev:http  # HTTP on :5174 (quick desktop testing)
npm run typecheck
npm run build:pages
```
