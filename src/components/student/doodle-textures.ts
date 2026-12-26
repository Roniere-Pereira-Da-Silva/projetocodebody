import * as THREE from 'three';
import type { BuildingFloor } from '@/lib/student-building';

const PAPER_BG = '#fbf8ef';
const PAPER_WARM = '#f6f1e3';
const INK_BLUE = '#1d4ed8';
const INK_SOFT = '#3b66d4';
const MARGIN_RED = '#dc2626';

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
  }
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates the Doodle District notebook-paper campus plaza texture:
 * warm cream paper, horizontal blue ruled lines, red margin rule, and architectural street grid.
 */
export function createNotebookGroundTexture(
  anisotropy: number
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return configureTexture(canvas, anisotropy);

  // Cream paper base
  ctx.fillStyle = PAPER_WARM;
  ctx.fillRect(0, 0, size, size);

  // Subtle paper grain dots
  ctx.fillStyle = 'rgba(29, 78, 216, 0.03)';
  for (let y = 16; y < size; y += 32) {
    for (let x = 16; x < size; x += 32) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Notebook horizontal ruled blue lines
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 24; y < size; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }

  // Light vertical drafting grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 28; x < size; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
    ctx.stroke();
  }

  // Red notebook margin line
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(148, 0);
  ctx.lineTo(148, size);
  ctx.stroke();

  // Architectural cross-avenues framing the student's central lot
  const center = size / 2;
  const plazaHalf = 190;

  // Road bands
  ctx.fillStyle = 'rgba(29, 78, 216, 0.05)';
  ctx.fillRect(0, center - plazaHalf - 76, size, 64);
  ctx.fillRect(0, center + plazaHalf + 12, size, 64);
  ctx.fillRect(center - plazaHalf - 76, 0, 64, size);
  ctx.fillRect(center + plazaHalf + 12, 0, 64, size);

  // Dashed ink road centerlines
  ctx.save();
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(0, center - plazaHalf - 44);
  ctx.lineTo(size, center - plazaHalf - 44);
  ctx.moveTo(0, center + plazaHalf + 44);
  ctx.lineTo(size, center + plazaHalf + 44);
  ctx.moveTo(center - plazaHalf - 44, 0);
  ctx.lineTo(center - plazaHalf - 44, size);
  ctx.moveTo(center + plazaHalf + 44, 0);
  ctx.lineTo(center + plazaHalf + 44, size);
  ctx.stroke();
  ctx.restore();

  // Central campus lot boundary in cobalt ballpoint ink
  ctx.strokeStyle = INK_BLUE;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(
    center - plazaHalf,
    center - plazaHalf,
    plazaHalf * 2,
    plazaHalf * 2
  );

  // Inner courtyard paving grid
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.18)';
  ctx.lineWidth = 1.5;
  for (let offset = -plazaHalf + 38; offset < plazaHalf; offset += 38) {
    ctx.beginPath();
    ctx.moveTo(center + offset, center - plazaHalf);
    ctx.lineTo(center + offset, center + plazaHalf);
    ctx.moveTo(center - plazaHalf, center + offset);
    ctx.lineTo(center + plazaHalf, center + offset);
    ctx.stroke();
  }

  // Crosswalk zebra ink strokes at the front entrance
  ctx.fillStyle = 'rgba(29, 78, 216, 0.35)';
  for (let i = -3; i <= 3; i += 1) {
    ctx.fillRect(center + i * 16 - 4, center + plazaHalf + 20, 8, 46);
  }

  return configureTexture(canvas, anisotropy);
}

/**
 * Generates a hand-drawn ink facade texture for each individual student building floor.
 */
export function createFloorFacadeTexture(
  floor: BuildingFloor,
  anisotropy: number,
  isSelected: boolean
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return configureTexture(canvas, anisotropy);

  // Paper facade base
  ctx.fillStyle = isSelected ? '#fffef7' : PAPER_BG;
  ctx.fillRect(0, 0, width, height);

  // Subtle horizontal notebook texture lines on facade
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
  ctx.lineWidth = 1;
  for (let y = 20; y < height; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Discipline highlighter stripe along the upper frieze
  ctx.fillStyle = floor.accentHex;
  ctx.globalAlpha = isSelected ? 0.28 : 0.16;
  ctx.fillRect(0, 0, width, 42);
  ctx.globalAlpha = 1;

  // Crisp bottom accent rule
  ctx.fillStyle = floor.accentHex;
  ctx.fillRect(0, 40, width, 4);

  // Ink cornice & sill lines
  ctx.strokeStyle = INK_BLUE;
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  // Corner ballpoint crosshatching for architectural depth
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i += 1) {
    const y = 52 + i * 12;
    ctx.beginPath();
    ctx.moveTo(6, y);
    ctx.lineTo(24, y - 10);
    ctx.moveTo(width - 24, y);
    ctx.lineTo(width - 6, y - 10);
    ctx.stroke();
  }

  // Architectural window bays (4 bays across the facade)
  const bayCount = 4;
  const marginX = 42;
  const gap = 22;
  const bayWidth = (width - marginX * 2 - gap * (bayCount - 1)) / bayCount;
  const winTop = 64;
  const winHeight = 144;

  for (let i = 0; i < bayCount; i += 1) {
    const x = marginX + i * (bayWidth + gap);

    // Recessed window glass tint
    ctx.fillStyle =
      floor.source === 'interland'
        ? 'rgba(254, 243, 199, 0.72)'
        : 'rgba(219, 234, 254, 0.65)';
    ctx.fillRect(x, winTop, bayWidth, winHeight);

    // Diagonal ink reflection sketch strokes inside glass
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 10, winTop + 34);
    ctx.lineTo(x + 34, winTop + 10);
    ctx.moveTo(x + 12, winTop + 56);
    ctx.lineTo(x + 50, winTop + 18);
    ctx.stroke();

    // Window frame & mullions in cobalt ink
    ctx.strokeStyle = INK_BLUE;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, winTop, bayWidth, winHeight);

    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + bayWidth / 2, winTop);
    ctx.lineTo(x + bayWidth / 2, winTop + winHeight);
    ctx.moveTo(x, winTop + winHeight * 0.42);
    ctx.lineTo(x + bayWidth, winTop + winHeight * 0.42);
    ctx.stroke();

    // Window sill underline
    ctx.fillStyle = INK_BLUE;
    ctx.fillRect(x - 4, winTop + winHeight, bayWidth + 8, 5);
  }

  // Hand-lettered floor number + source badge on top frieze
  ctx.fillStyle = INK_BLUE;
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  const badgeText =
    floor.source === 'interland'
      ? `ANDAR ${String(floor.floorNumber).padStart(2, '0')} · INTERLAND`
      : `ANDAR ${String(floor.floorNumber).padStart(2, '0')} · ${floor.subject
          .slice(0, 22)
          .toUpperCase()}`;
  ctx.fillText(badgeText, 22, 28);

  // Small red margin stamp on top right when selected or Interland
  if (isSelected || floor.source === 'interland') {
    ctx.fillStyle = isSelected ? MARGIN_RED : floor.accentHex;
    ctx.fillRect(width - 28, 12, 14, 14);
  }

  return configureTexture(canvas, anisotropy);
}

/**
 * Ground-floor Lobby ("Térreo — Codebody") facade with grand mullioned doors.
 */
export function createLobbyFacadeTexture(
  anisotropy: number
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return configureTexture(canvas, anisotropy);

  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(0, 0, width, height);

  // Stone-block sketched courses
  ctx.strokeStyle = 'rgba(29, 78, 216, 0.2)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Top cobalt signband
  ctx.fillStyle = INK_BLUE;
  ctx.fillRect(0, 0, width, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TÉRREO · HALL DO ESTUDANTE', width / 2, 30);

  // Center double glass portal
  const doorW = 148;
  const doorH = 166;
  const doorX = (width - doorW) / 2;
  const doorY = height - doorH;

  ctx.fillStyle = 'rgba(219, 234, 254, 0.8)';
  ctx.fillRect(doorX, doorY, doorW, doorH);
  ctx.strokeStyle = INK_BLUE;
  ctx.lineWidth = 4;
  ctx.strokeRect(doorX, doorY, doorW, doorH);

  // Center door divider & red handles
  ctx.beginPath();
  ctx.moveTo(width / 2, doorY);
  ctx.lineTo(width / 2, height);
  ctx.stroke();

  ctx.fillStyle = MARGIN_RED;
  ctx.fillRect(width / 2 - 12, doorY + 86, 5, 22);
  ctx.fillRect(width / 2 + 7, doorY + 86, 5, 22);

  // Side display windows
  for (const sideX of [36, width - 146]) {
    ctx.fillStyle = 'rgba(219, 234, 254, 0.55)';
    ctx.fillRect(sideX, 82, 110, 126);
    ctx.strokeStyle = INK_BLUE;
    ctx.lineWidth = 3;
    ctx.strokeRect(sideX, 82, 110, 126);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sideX + 16, 118);
    ctx.lineTo(sideX + 44, 92);
    ctx.stroke();
  }

  return configureTexture(canvas, anisotropy);
}

/**
 * Low-contrast ink-sketch facade texture for surrounding Doodle District buildings.
 */
export function createNeighborFacadeTexture(
  anisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return configureTexture(canvas, anisotropy, 1, 2);

  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(59, 102, 212, 0.35)';
  ctx.lineWidth = 2;

  const cols = 4;
  const rows = 4;
  const pad = 18;
  const w = (size - pad * (cols + 1)) / cols;
  const h = (size - pad * (rows + 1)) / rows;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const x = pad + c * (w + pad);
      const y = pad + r * (h + pad);
      ctx.fillStyle = 'rgba(219, 234, 254, 0.35)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }
  }

  return configureTexture(canvas, anisotropy, 1, 2);
}

/**
 * Subtle blueprint grid for the building's rooftop terrace.
 */
export function createRooftopBlueprintTexture(
  anisotropy: number
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return configureTexture(canvas, anisotropy);

  ctx.fillStyle = '#f3efe2';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = INK_SOFT;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = INK_BLUE;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  return configureTexture(canvas, anisotropy);
}
