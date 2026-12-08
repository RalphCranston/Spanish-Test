import * as THREE from 'three';
import { DECKS, type Deck, type DeckId, type VocabItem } from '../data/curriculum';
import { playChime, speakSpanish } from '../audio/speech';
import { getProgress, setCardMastered } from '../state/progress';
import { createCanvasTexture, drawRoundedRect, drawWrappedText } from './canvasTexture';

export interface FlashcardBoardHandle {
  group: THREE.Group;
  interactiveMeshes: THREE.Object3D[];
  setDeck: (deckId: DeckId) => void;
  getDeckId: () => DeckId;
  summonInFrontOf: (pos: THREE.Vector3, forwardYaw: number) => void;
  handleAction: (action: string) => boolean;
  update: (dt: number) => void;
}

export function createFlashcardBoard(): FlashcardBoardHandle {
  const group = new THREE.Group();
  // Default position: front-right of classroom facing player
  group.position.set(2.15, 1.35, -1.75);
  group.rotation.y = -0.45;

  const interactiveMeshes: THREE.Object3D[] = [];

  // Backing stand / frame
  const standFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 1.45, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  standFrame.position.set(0, -0.02, -0.07);
  group.add(standFrame);

  // Header bar showing current deck & progress
  let headerTex: THREE.CanvasTexture | null = null;
  const headerMat = new THREE.MeshBasicMaterial({ transparent: true });
  const headerMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 0.24), headerMat);
  headerMesh.position.set(0, 0.56, 0.01);
  group.add(headerMesh);

  // Card pivot for smooth 180° flip
  const cardPivot = new THREE.Group();
  cardPivot.position.set(0, 0.08, 0.02);
  group.add(cardPivot);

  let frontTex: THREE.CanvasTexture | null = null;
  let backTex: THREE.CanvasTexture | null = null;
  const frontMat = new THREE.MeshBasicMaterial();
  const backMat = new THREE.MeshBasicMaterial();

  const frontMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.68), frontMat);
  frontMesh.position.z = 0.012;
  frontMesh.userData.uiAction = 'fc-flip';

  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.68), backMat);
  backMesh.position.z = -0.012;
  backMesh.rotation.y = Math.PI;
  backMesh.userData.uiAction = 'fc-flip';

  const cardCore = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.68, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  cardCore.userData.uiAction = 'fc-flip';

  cardPivot.add(cardCore, frontMesh, backMesh);
  interactiveMeshes.push(cardCore, frontMesh, backMesh);

  const makeButton = (
    label: string,
    action: string,
    x: number,
    y: number,
    w: number,
    h: number,
    bg: string
  ) => {
    const tex = createCanvasTexture(
      { width: 256, height: 84, background: bg, borderColor: '#cbd5e1', borderWidth: 4, radius: 16 },
      (ctx, cw, ch) => {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cw / 2, ch / 2);
      }
    );
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.position.set(x, y, 0.02);
    mesh.userData.uiAction = action;
    group.add(mesh);
    interactiveMeshes.push(mesh);
  };

  // Deck switcher arrows beside header
  makeButton('◀ Deck', 'fc-deck-prev', -0.76, 0.56, 0.32, 0.14, '#334155');
  makeButton('Deck ▶', 'fc-deck-next', 0.76, 0.56, 0.32, 0.14, '#334155');

  // Row 1 controls
  makeButton('◀ Prev', 'fc-prev', -0.68, -0.37, 0.38, 0.15, '#334155');
  makeButton('↻ Flip', 'fc-flip', -0.23, -0.37, 0.38, 0.15, '#0284c7');
  makeButton('🔊 Speak', 'fc-speak', 0.23, -0.37, 0.38, 0.15, '#0369a1');
  makeButton('Next ▶', 'fc-next', 0.68, -0.37, 0.38, 0.15, '#334155');

  // Row 2 mastery controls
  makeButton('✓ Got It', 'fc-got-it', -0.35, -0.56, 0.62, 0.15, '#15803d');
  makeButton('⟳ Study Again', 'fc-study-again', 0.35, -0.56, 0.62, 0.15, '#b45309');

  let deckIndex = 0;
  let cardIndex = 0;
  let flipped = false;
  let targetFlipAngle = 0;

  const getCurrentDeck = (): Deck => DECKS[deckIndex] ?? DECKS[0];
  const getCurrentCard = (): VocabItem => {
    const deck = getCurrentDeck();
    return deck.items[cardIndex % deck.items.length];
  };

  const render = () => {
    const deck = getCurrentDeck();
    const card = getCurrentCard();
    const masteredSet = new Set(getProgress().masteredCards);
    const masteredCount = deck.items.filter((i) => masteredSet.has(i.id)).length;
    const isMastered = masteredSet.has(card.id);

    if (headerTex) headerTex.dispose();
    headerTex = createCanvasTexture(
      { width: 960, height: 120, background: '#0f172a', radius: 14 },
      (ctx, w) => {
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(deck.title, w / 2, 44);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '24px system-ui, sans-serif';
        ctx.fillText(
          `Card ${cardIndex + 1}/${deck.items.length}  ·  Mastered: ${masteredCount}/${deck.items.length}`,
          w / 2,
          88
        );
      }
    );
    headerMat.map = headerTex;
    headerMat.needsUpdate = true;

    // Front (Spanish)
    if (frontTex) frontTex.dispose();
    frontTex = createCanvasTexture(
      {
        width: 896,
        height: 400,
        background: '#1e293b',
        borderColor: isMastered ? '#22c55e' : '#38bdf8',
        borderWidth: 8,
        radius: 24,
      },
      (ctx, w, h) => {
        drawRoundedRect(ctx, 28, 22, 180, 40, 12);
        ctx.fillStyle = isMastered ? '#15803d' : '#0284c7';
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isMastered ? 'MASTERED ✓' : 'ESPAÑOL', 118, 43);

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 52px system-ui, sans-serif';
        drawWrappedText(ctx, card.spanish, w / 2, h / 2 + 6, w - 90, 62, 3);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '22px system-ui, sans-serif';
        ctx.fillText('Click card or ↻ Flip to see English', w / 2, h - 32);
      }
    );
    frontMat.map = frontTex;
    frontMat.needsUpdate = true;

    // Back (English + hint)
    if (backTex) backTex.dispose();
    backTex = createCanvasTexture(
      {
        width: 896,
        height: 400,
        background: '#0f172a',
        borderColor: '#fbbf24',
        borderWidth: 8,
        radius: 24,
      },
      (ctx, w, h) => {
        drawRoundedRect(ctx, 28, 22, 160, 40, 12);
        ctx.fillStyle = '#d97706';
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('ENGLISH', 108, 43);

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 48px system-ui, sans-serif';
        drawWrappedText(ctx, card.english, w / 2, h / 2 - 20, w - 90, 56, 3);

        if (card.hint) {
          ctx.fillStyle = '#cbd5e1';
          ctx.font = '24px system-ui, sans-serif';
          drawWrappedText(ctx, `Tip: ${card.hint}`, w / 2, h - 54, w - 90, 30, 2);
        }
      }
    );
    backMat.map = backTex;
    backMat.needsUpdate = true;
  };

  render();

  const advanceCard = (delta: number) => {
    const len = getCurrentDeck().items.length;
    cardIndex = (cardIndex + delta + len) % len;
    flipped = false;
    targetFlipAngle = 0;
    playChime('select');
    render();
    speakSpanish(getCurrentCard().spanish);
  };

  return {
    group,
    interactiveMeshes,
    setDeck(deckId) {
      const idx = DECKS.findIndex((d) => d.id === deckId);
      if (idx >= 0) {
        deckIndex = idx;
        cardIndex = 0;
        flipped = false;
        targetFlipAngle = 0;
        render();
      }
    },
    getDeckId() {
      return getCurrentDeck().id;
    },
    summonInFrontOf(pos, forwardYaw) {
      const dist = 1.95;
      const nx = pos.x - Math.sin(forwardYaw) * dist;
      const nz = pos.z - Math.cos(forwardYaw) * dist;
      group.position.set(
        THREE.MathUtils.clamp(nx, -3.1, 3.1),
        1.35,
        THREE.MathUtils.clamp(nz, -2.7, 2.7)
      );
      group.rotation.set(0, forwardYaw, 0);
      playChime('select');
    },
    handleAction(action) {
      if (action === 'fc-flip') {
        flipped = !flipped;
        targetFlipAngle = flipped ? Math.PI : 0;
        playChime('flip');
        return true;
      }
      if (action === 'fc-next') {
        advanceCard(1);
        return true;
      }
      if (action === 'fc-prev') {
        advanceCard(-1);
        return true;
      }
      if (action === 'fc-speak') {
        speakSpanish(getCurrentCard().spanish);
        return true;
      }
      if (action === 'fc-got-it') {
        setCardMastered(getCurrentCard().id, true);
        playChime('correct');
        advanceCard(1);
        return true;
      }
      if (action === 'fc-study-again') {
        setCardMastered(getCurrentCard().id, false);
        playChime('wrong');
        advanceCard(1);
        return true;
      }
      if (action === 'fc-deck-next') {
        deckIndex = (deckIndex + 1) % DECKS.length;
        cardIndex = 0;
        flipped = false;
        targetFlipAngle = 0;
        playChime('select');
        render();
        return true;
      }
      if (action === 'fc-deck-prev') {
        deckIndex = (deckIndex - 1 + DECKS.length) % DECKS.length;
        cardIndex = 0;
        flipped = false;
        targetFlipAngle = 0;
        playChime('select');
        render();
        return true;
      }
      return false;
    },
    update(dt) {
      const diff = targetFlipAngle - cardPivot.rotation.y;
      if (Math.abs(diff) > 0.002) {
        cardPivot.rotation.y += diff * Math.min(1, dt * 12);
      } else {
        cardPivot.rotation.y = targetFlipAngle;
      }
    },
  };
}
