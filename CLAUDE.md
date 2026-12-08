# CLAUDE.md — Architecture & Maintenance Guide for **Palacio de Español VR**

This project is a unified **Meta Quest 3 WebXR Spanish study game** set inside a single 3D classroom with a **3D Slingshot**, **Book Stacking**, **Desk Preposition Placement**, and a **Chalkboard Quiz Tally (0/5 → 5/5)**.

## 1. Critical Deployment & Meta Quest 3 Rules (DO NOT BREAK)

1. **GitHub Pages static PWA in `docs/`**:
   - `vite.config.ts` MUST keep `base: './'`.
   - `npm run build:pages` runs `tsc --noEmit && vite build --outDir docs --emptyOutDir && touch docs/.nojekyll`.
   - **`docs/` MUST stay tracked in git**. Always run `npm run typecheck && npm run build:pages` before committing.
   - Preserve `public/manifest.webmanifest`, `public/icon.svg`, `public/sw.js`, and `public/assets/verb-cards.jpg`. Bump `CACHE` in `public/sw.js` whenever assets or bundles change.
2. **Self-contained, zero external CDNs**:
   - No external font, audio, or model URLs. All textures (`CanvasTexture` + `./assets/verb-cards.jpg`), sound effects (Web Audio API), and Spanish TTS (`window.speechSynthesis`) work offline inside the PWA.
3. **Quest 3 Performance**:
   - Target 72–90 FPS using simple primitives, `HemisphereLight` + `DirectionalLight`, and crisp `CanvasTexture` signage.

## 2. Project File Map

```
Spanish Test/
├── index.html                    # Entry HTML, minimal desktop HUD, PWA SW registration
├── package.json                  # dev, dev:http, build, build:pages, preview, typecheck
├── tsconfig.json                 # Strict TypeScript config
├── vite.config.ts                # base: './', basicSsl HTTPS on :5173 (SP_HTTP=1 -> :5174)
├── public/
│   ├── assets/verb-cards.jpg     # 33-card illustrated verb sprite sheet (768x1024)
│   ├── icon.svg
│   ├── manifest.webmanifest
│   └── sw.js                     # Cache version palacio-espanol-v3
├── docs/                         # Built GitHub Pages static bundle
└── src/
    ├── main.ts                   # Unified loop, VR/desktop slingshot & click routing
    ├── audio/speech.ts           # Spanish TTS + Web Audio chimes (shoot/explode/bounce/pickup/place/victory)
    ├── state/progress.ts         # localStorage quiz pass tally (0/5..5/5)
    ├── scene/classroom.ts        # Sunlit classroom, teacher's desk, display shelves, clock
    ├── ui/
    │   ├── canvasTexture.ts      # Rounded rect, CanvasTexture, word-wrap helpers
    │   └── chalkboardHud.ts      # Front chalkboard quiz menu, live 5-quiz tally, prompt bar
    ├── vr/
    │   ├── xrSetup.ts            # WebGLRenderer, VRButton, rig, dual Quest 3 controllers
    │   ├── locomotion.ts         # Left stick move, right stick 30° snap turn, desktop WASD/drag
    │   └── slingshot.ts          # 3D Y-slingshot, parabolic aim arc, projectile bounce & explosion shards
    └── games/
        ├── quizTypes.ts          # QuizController interface & shuffle helper
        ├── laClaseQuiz.ts        # Quiz 1: 26 classroom people/objects/dioramas (slingshot)
        ├── materiasQuiz.ts       # Quiz 2: 21 scattered English subject books stacked on desk
        ├── verbosQuiz.ts         # Quiz 3: 32 illustrated verb flashcards on chalkboard (slingshot)
        ├── prepositionGame.ts    # Quiz 4: 16 prepositions/adverbs placed around teacher's desk
        └── diasQuiz.ts           # Quiz 5: 11 days/time tiles on chalkboard (slingshot)
```
