'use client';

import * as React from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Building2,
  Camera,
  ChevronDown,
  ChevronUp,
  Layers,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { BuildingFloor, BuildingTier } from '@/lib/student-building';
import {
  createFloorFacadeTexture,
  createLobbyFacadeTexture,
  createNeighborFacadeTexture,
  createNotebookGroundTexture,
  createRooftopBlueprintTexture,
} from './doodle-textures';
import { cn } from '@/lib/utils';

type CameraPreset = 'overview' | 'rooftop' | 'street';

interface StudentBuildingCanvasProps {
  floors: BuildingFloor[];
  tier: BuildingTier;
  hasNextBlueprint: boolean;
  selectedFloorId: string | null;
  onSelectFloor: (floorId: string | null) => void;
  studentName: string;
}

const INK_COLOR = 0x1d4ed8;
const INK_MUTED = 0x5c7cd6;
const ACCENT_RED = 0xdc2626;
const PAPER_CREAM = 0xfaf7ee;
const SKY_PAPER = 0xf6f2e6;

const LOBBY_HEIGHT = 2.0;
const FLOOR_HEIGHT = 1.48;
const FLOOR_WIDTH = 4.6;
const FLOOR_DEPTH = 4.6;

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugExt) return false;
    const rendererStr = String(
      gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || ''
    );
    return /SwiftShader|Software|llvmpipe|Mesa OffScreen/i.test(rendererStr);
  } catch {
    return false;
  }
}

function addInkOutline(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  lineMaterial: THREE.LineBasicMaterial,
  position?: [number, number, number],
  rotation?: [number, number, number],
  scale?: [number, number, number]
): THREE.LineSegments {
  const edgesGeo = new THREE.EdgesGeometry(geometry, 20);
  const lines = new THREE.LineSegments(edgesGeo, lineMaterial);
  if (position) lines.position.set(position[0], position[1], position[2]);
  if (rotation) lines.rotation.set(rotation[0], rotation[1], rotation[2]);
  if (scale) lines.scale.set(scale[0], scale[1], scale[2]);
  parent.add(lines);
  return lines;
}

function disposeObjectTree(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const meshLike = obj as THREE.Mesh | THREE.LineSegments;
    if (meshLike.geometry) {
      geometries.add(meshLike.geometry);
    }
    const mat = meshLike.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => materials.add(m));
    } else if (mat) {
      materials.add(mat);
    }
  });

  materials.forEach((mat) => {
    const std = mat as THREE.MeshStandardMaterial;
    if (std.map) textures.add(std.map);
    if (std.roughnessMap) textures.add(std.roughnessMap);
    if (std.normalMap) textures.add(std.normalMap);
    mat.dispose();
  });

  textures.forEach((tex) => tex.dispose());
  geometries.forEach((geo) => geo.dispose());
}

/**
 * Builds the composite Ground Floor Lobby + Entrance Plaza (Térreo).
 */
function buildGroundLobbyGroup(
  anisotropy: number,
  inkLineMat: THREE.LineBasicMaterial,
  castShadows: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'ground-lobby';

  const paperMat = new THREE.MeshStandardMaterial({
    color: PAPER_CREAM,
    roughness: 0.82,
    metalness: 0.04,
  });

  // 1. Stepped stone/paper plinth
  const plinthGeo = new THREE.BoxGeometry(6.1, 0.34, 6.1);
  const plinth = new THREE.Mesh(plinthGeo, paperMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  plinth.castShadow = castShadows;
  group.add(plinth);
  addInkOutline(group, plinthGeo, inkLineMat, [0, 0.17, 0]);

  // 2. Entrance stairs on +Z face
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0xf1ebd9,
    roughness: 0.85,
  });
  for (let s = 0; s < 2; s += 1) {
    const stepGeo = new THREE.BoxGeometry(2.5 - s * 0.25, 0.14, 0.48);
    const step = new THREE.Mesh(stepGeo, stepMat);
    step.position.set(0, 0.07 + s * 0.14, 3.25 - s * 0.28);
    step.receiveShadow = true;
    group.add(step);
    addInkOutline(group, stepGeo, inkLineMat, [
      step.position.x,
      step.position.y,
      step.position.z,
    ]);
  }

  // 3. Main Lobby volume with procedural mullioned glass storefront texture
  const lobbyTex = createLobbyFacadeTexture(anisotropy);
  const lobbySideMat = new THREE.MeshStandardMaterial({
    map: lobbyTex,
    roughness: 0.65,
    metalness: 0.05,
  });
  const lobbyGeo = new THREE.BoxGeometry(
    FLOOR_WIDTH + 0.34,
    LOBBY_HEIGHT,
    FLOOR_DEPTH + 0.34
  );
  const lobbyMesh = new THREE.Mesh(lobbyGeo, [
    lobbySideMat,
    lobbySideMat,
    paperMat,
    paperMat,
    lobbySideMat,
    lobbySideMat,
  ]);
  lobbyMesh.position.y = 0.34 + LOBBY_HEIGHT / 2;
  lobbyMesh.castShadow = castShadows;
  lobbyMesh.receiveShadow = true;
  group.add(lobbyMesh);
  addInkOutline(group, lobbyGeo, inkLineMat, [0, lobbyMesh.position.y, 0]);

  // 4. Cantilevered cobalt-blue entrance canopy
  const canopyMat = new THREE.MeshStandardMaterial({
    color: INK_COLOR,
    roughness: 0.55,
    metalness: 0.12,
  });
  const canopyGeo = new THREE.BoxGeometry(2.55, 0.14, 0.92);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 1.88, FLOOR_DEPTH / 2 + 0.56);
  canopy.castShadow = castShadows;
  group.add(canopy);
  addInkOutline(group, canopyGeo, inkLineMat, [
    canopy.position.x,
    canopy.position.y,
    canopy.position.z,
  ]);

  // 5. Flanking lobby corner columns
  const colGeo = new THREE.BoxGeometry(0.28, LOBBY_HEIGHT + 0.06, 0.28);
  const colOffset = FLOOR_WIDTH / 2 + 0.16;
  const corners: [number, number][] = [
    [-colOffset, -colOffset],
    [colOffset, -colOffset],
    [-colOffset, colOffset],
    [colOffset, colOffset],
  ];
  corners.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(colGeo, paperMat);
    col.position.set(cx, 0.34 + LOBBY_HEIGHT / 2, cz);
    col.castShadow = castShadows;
    group.add(col);
    addInkOutline(group, colGeo, inkLineMat, [cx, col.position.y, cz]);
  });

  // 6. Cornice slab capping the lobby
  const capGeo = new THREE.BoxGeometry(
    FLOOR_WIDTH + 0.56,
    0.18,
    FLOOR_DEPTH + 0.56
  );
  const cap = new THREE.Mesh(capGeo, paperMat);
  cap.position.y = 0.34 + LOBBY_HEIGHT + 0.09;
  cap.receiveShadow = true;
  cap.castShadow = castShadows;
  group.add(cap);
  addInkOutline(group, capGeo, inkLineMat, [0, cap.position.y, 0]);

  return group;
}

/**
 * Builds a composite multi-part floor module for a completed activity or Interland realm.
 */
function buildDisciplineFloorGroup(
  floor: BuildingFloor,
  index: number,
  anisotropy: number,
  inkLineMat: THREE.LineBasicMaterial,
  selectedLineMat: THREE.LineBasicMaterial,
  isSelected: boolean,
  castShadows: boolean
): { group: THREE.Group; hitMesh: THREE.Mesh } {
  const group = new THREE.Group();
  group.name = `floor-${floor.id}`;
  group.userData = { floorId: floor.id, floorIndex: index };

  // Gentle architectural setback on higher floors for a real skyscraper silhouette
  const setback = index >= 5 ? 0.38 : index >= 3 ? 0.18 : 0;
  const w = FLOOR_WIDTH - setback;
  const d = FLOOR_DEPTH - setback;
  const h = FLOOR_HEIGHT - 0.14;

  const facadeTex = createFloorFacadeTexture(floor, anisotropy, isSelected);
  const facadeMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    roughness: 0.68,
    metalness: 0.04,
    emissive: new THREE.Color(isSelected ? floor.accentHex : '#000000'),
    emissiveIntensity: isSelected ? 0.12 : 0,
  });

  const slabMat = new THREE.MeshStandardMaterial({
    color: isSelected ? 0xfff8e6 : PAPER_CREAM,
    roughness: 0.8,
    metalness: 0.04,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(floor.accentHex),
    roughness: 0.5,
    metalness: 0.1,
  });

  // 1. Main sculpted floor volume (also serves as the clean raycast hit mesh)
  const coreGeo = new THREE.BoxGeometry(w, h, d);
  const coreMesh = new THREE.Mesh(coreGeo, [
    facadeMat,
    facadeMat,
    slabMat,
    slabMat,
    facadeMat,
    facadeMat,
  ]);
  coreMesh.position.y = h / 2;
  coreMesh.castShadow = castShadows;
  coreMesh.receiveShadow = true;
  coreMesh.userData = { floorId: floor.id };
  group.add(coreMesh);
  addInkOutline(
    group,
    coreGeo,
    isSelected ? selectedLineMat : inkLineMat,
    [0, h / 2, 0]
  );

  // 2. Projecting upper cornice slab
  const corniceGeo = new THREE.BoxGeometry(w + 0.28, 0.14, d + 0.28);
  const cornice = new THREE.Mesh(corniceGeo, slabMat);
  cornice.position.y = h + 0.07;
  cornice.castShadow = castShadows;
  cornice.receiveShadow = true;
  group.add(cornice);
  addInkOutline(
    group,
    corniceGeo,
    isSelected ? selectedLineMat : inkLineMat,
    [0, cornice.position.y, 0]
  );

  // 3. Discipline color accent corner fins
  const finGeo = new THREE.BoxGeometry(0.16, h * 0.88, 0.16);
  const fx = w / 2 + 0.03;
  const fz = d / 2 + 0.03;
  const finCoords: [number, number][] = [
    [-fx, fz],
    [fx, fz],
    [-fx, -fz],
    [fx, -fz],
  ];
  finCoords.forEach(([x, z]) => {
    const fin = new THREE.Mesh(finGeo, accentMat);
    fin.position.set(x, h / 2, z);
    fin.castShadow = castShadows;
    group.add(fin);
    addInkOutline(group, finGeo, inkLineMat, [x, h / 2, z]);
  });

  // 4. Architecture-style signature detailing (balcony, bay window, vault fins, or Interland emblems)
  if (floor.architectureStyle === 'studio' || index % 2 === 0) {
    // Cantilevered sketch balcony on the +Z facade
    const balcGeo = new THREE.BoxGeometry(w * 0.56, 0.1, 0.52);
    const balc = new THREE.Mesh(balcGeo, slabMat);
    balc.position.set(0, 0.08, d / 2 + 0.26);
    balc.castShadow = castShadows;
    group.add(balc);
    addInkOutline(group, balcGeo, inkLineMat, [0, 0.08, d / 2 + 0.26]);

    // Balcony railing bar
    const railGeo = new THREE.BoxGeometry(w * 0.54, 0.06, 0.06);
    const rail = new THREE.Mesh(railGeo, accentMat);
    rail.position.set(0, 0.42, d / 2 + 0.48);
    group.add(rail);
    addInkOutline(group, railGeo, inkLineMat, [0, 0.42, d / 2 + 0.48]);

    // Railing posts
    const postGeo = new THREE.BoxGeometry(0.05, 0.34, 0.05);
    for (const px of [-w * 0.25, 0, w * 0.25]) {
      const post = new THREE.Mesh(postGeo, accentMat);
      post.position.set(px, 0.26, d / 2 + 0.48);
      group.add(post);
    }
  } else {
    // Side architectural bay window / louver accent on +X face
    const bayGeo = new THREE.BoxGeometry(0.34, h * 0.62, d * 0.42);
    const bay = new THREE.Mesh(bayGeo, slabMat);
    bay.position.set(w / 2 + 0.17, h * 0.52, 0);
    bay.castShadow = castShadows;
    group.add(bay);
    addInkOutline(group, bayGeo, inkLineMat, [w / 2 + 0.17, h * 0.52, 0]);
  }

  // 5. Special Interland crystalline corner emblem
  if (floor.source === 'interland') {
    const gemGeo = new THREE.OctahedronGeometry(0.26, 0);
    const gem = new THREE.Mesh(gemGeo, accentMat);
    gem.position.set(w / 2 + 0.34, h * 0.65, d / 2 + 0.34);
    gem.rotation.y = Math.PI / 4;
    gem.castShadow = castShadows;
    group.add(gem);
    addInkOutline(
      group,
      gemGeo,
      inkLineMat,
      [gem.position.x, gem.position.y, gem.position.z],
      [0, Math.PI / 4, 0]
    );
  }

  // 6. Subtle red drafting selection bracket around selected floor
  if (isSelected) {
    const haloGeo = new THREE.BoxGeometry(w + 0.44, h + 0.22, d + 0.44);
    const haloEdges = new THREE.EdgesGeometry(haloGeo);
    const halo = new THREE.LineSegments(haloEdges, selectedLineMat);
    halo.position.y = h / 2 + 0.05;
    group.add(halo);
    haloGeo.dispose();
  }

  return { group, hitMesh: coreMesh };
}

/**
 * Builds the upgrading Rooftop Crown + optional Blueprint Ghost for the next floor.
 */
function buildRooftopCrown(
  tierLevel: number,
  topWidth: number,
  topDepth: number,
  hasNextBlueprint: boolean,
  anisotropy: number,
  inkLineMat: THREE.LineBasicMaterial,
  castShadows: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'rooftop-crown';

  const paperMat = new THREE.MeshStandardMaterial({
    color: PAPER_CREAM,
    roughness: 0.82,
    metalness: 0.04,
  });
  const cobaltMat = new THREE.MeshStandardMaterial({
    color: INK_COLOR,
    roughness: 0.55,
    metalness: 0.15,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: ACCENT_RED,
    roughness: 0.48,
    metalness: 0.1,
  });

  // Roof deck with blueprint grid
  const deckGeo = new THREE.BoxGeometry(topWidth - 0.16, 0.08, topDepth - 0.16);
  const deckMat = new THREE.MeshStandardMaterial({
    map: createRooftopBlueprintTexture(anisotropy),
    roughness: 0.88,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.y = 0.04;
  deck.receiveShadow = true;
  group.add(deck);

  // Parapet walls around the rooftop perimeter
  const wallT = 0.16;
  const wallH = 0.34;
  const frontBackGeo = new THREE.BoxGeometry(topWidth, wallH, wallT);
  const leftRightGeo = new THREE.BoxGeometry(wallT, wallH, topDepth - wallT * 2);

  for (const zSign of [-1, 1]) {
    const z = zSign * (topDepth / 2 - wallT / 2);
    const m = new THREE.Mesh(frontBackGeo, paperMat);
    m.position.set(0, wallH / 2, z);
    m.castShadow = castShadows;
    group.add(m);
    addInkOutline(group, frontBackGeo, inkLineMat, [0, wallH / 2, z]);
  }
  for (const xSign of [-1, 1]) {
    const x = xSign * (topWidth / 2 - wallT / 2);
    const m = new THREE.Mesh(leftRightGeo, paperMat);
    m.position.set(x, wallH / 2, 0);
    m.castShadow = castShadows;
    group.add(m);
    addInkOutline(group, leftRightGeo, inkLineMat, [x, wallH / 2, 0]);
  }

  // Rooftop stair bulkhead / penthouse cabin
  const cabinGeo = new THREE.BoxGeometry(1.35, 0.82, 1.15);
  const cabin = new THREE.Mesh(cabinGeo, paperMat);
  cabin.position.set(-topWidth * 0.22, 0.45, -topDepth * 0.2);
  cabin.castShadow = castShadows;
  group.add(cabin);
  addInkOutline(group, cabinGeo, inkLineMat, [
    cabin.position.x,
    cabin.position.y,
    cabin.position.z,
  ]);

  // Tier 2+: Iconic Doodle District sketched water tower on stilts
  if (tierLevel >= 2) {
    const wtGroup = new THREE.Group();
    wtGroup.position.set(topWidth * 0.24, 0.08, -topDepth * 0.22);

    const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6);
    for (const [lx, lz] of [
      [-0.24, -0.24],
      [0.24, -0.24],
      [-0.24, 0.24],
      [0.24, 0.24],
    ]) {
      const leg = new THREE.Mesh(legGeo, cobaltMat);
      leg.position.set(lx, 0.32, lz);
      wtGroup.add(leg);
    }

    const tankGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.72, 10);
    const tank = new THREE.Mesh(tankGeo, paperMat);
    tank.position.y = 0.96;
    tank.castShadow = castShadows;
    wtGroup.add(tank);
    addInkOutline(wtGroup, tankGeo, inkLineMat, [0, 0.96, 0]);

    const roofConeGeo = new THREE.ConeGeometry(0.48, 0.36, 10);
    const roofCone = new THREE.Mesh(roofConeGeo, cobaltMat);
    roofCone.position.y = 1.5;
    roofCone.castShadow = castShadows;
    wtGroup.add(roofCone);
    addInkOutline(wtGroup, roofConeGeo, inkLineMat, [0, 1.5, 0]);

    group.add(wtGroup);
  }

  // Tier 3+: Solar panel array + twin radio mast
  if (tierLevel >= 3) {
    const solarGeo = new THREE.BoxGeometry(1.15, 0.06, 0.68);
    const solar = new THREE.Mesh(solarGeo, cobaltMat);
    solar.position.set(-topWidth * 0.2, 0.32, topDepth * 0.24);
    solar.rotation.x = 0.32;
    solar.castShadow = castShadows;
    group.add(solar);
    addInkOutline(
      group,
      solarGeo,
      inkLineMat,
      [solar.position.x, solar.position.y, solar.position.z],
      [0.32, 0, 0]
    );
  }

  // Tier 4: Geodesic observatory dome + broadcast spire
  if (tierLevel >= 4) {
    const domeGeo = new THREE.IcosahedronGeometry(0.66, 1);
    const dome = new THREE.Mesh(domeGeo, paperMat);
    dome.position.set(0, 0.56, 0.15);
    dome.scale.set(1, 0.85, 1);
    dome.castShadow = castShadows;
    group.add(dome);
    addInkOutline(
      group,
      domeGeo,
      inkLineMat,
      [0, 0.56, 0.15],
      undefined,
      [1, 0.85, 1]
    );
  }

  // Architectural flag mast & red pennant (grows taller with tier)
  const mastHeight = 1.2 + tierLevel * 0.35;
  const mastGeo = new THREE.CylinderGeometry(0.035, 0.05, mastHeight, 8);
  const mast = new THREE.Mesh(mastGeo, cobaltMat);
  mast.position.set(-topWidth * 0.22, 0.86 + mastHeight / 2, -topDepth * 0.2);
  group.add(mast);

  const flagGeo = new THREE.BoxGeometry(0.68, 0.34, 0.04);
  const flag = new THREE.Mesh(flagGeo, redMat);
  flag.position.set(
    -topWidth * 0.22 + 0.35,
    0.86 + mastHeight - 0.22,
    -topDepth * 0.2
  );
  flag.castShadow = castShadows;
  group.add(flag);
  addInkOutline(group, flagGeo, inkLineMat, [
    flag.position.x,
    flag.position.y,
    flag.position.z,
  ]);

  // Next-Floor Blueprint Wireframe Ghost (shows the upcoming floor waiting to be built!)
  if (hasNextBlueprint) {
    const ghostGeo = new THREE.BoxGeometry(
      topWidth - 0.14,
      FLOOR_HEIGHT * 0.82,
      topDepth - 0.14
    );
    const ghostEdges = new THREE.EdgesGeometry(ghostGeo);
    const dashedMat = new THREE.LineDashedMaterial({
      color: INK_MUTED,
      dashSize: 0.24,
      gapSize: 0.16,
      transparent: true,
      opacity: 0.6,
    });
    const ghostLines = new THREE.LineSegments(ghostEdges, dashedMat);
    ghostLines.computeLineDistances();
    ghostLines.position.y = 0.42 + (FLOOR_HEIGHT * 0.82) / 2;
    group.add(ghostLines);
    ghostGeo.dispose();

    // Mini red drafting construction crane jib on one corner
    const craneBase = new THREE.Vector3(
      topWidth * 0.36,
      0.32,
      topDepth * 0.34
    );
    const towerGeo = new THREE.BoxGeometry(0.14, 1.9, 0.14);
    const tower = new THREE.Mesh(towerGeo, redMat);
    tower.position.set(craneBase.x, craneBase.y + 0.95, craneBase.z);
    group.add(tower);

    const jibGeo = new THREE.BoxGeometry(1.75, 0.1, 0.12);
    const jib = new THREE.Mesh(jibGeo, redMat);
    jib.position.set(craneBase.x - 0.62, craneBase.y + 1.85, craneBase.z);
    group.add(jib);
  }

  return group;
}

/**
 * Populates the surrounding Doodle District neighborhood (sketch buildings, stylized trees, lamp posts).
 */
function buildDoodleDistrictSurroundings(
  anisotropy: number,
  castShadows: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'doodle-district';

  // 1. Notebook-paper ground plane
  const groundGeo = new THREE.PlaneGeometry(76, 76);
  const groundMat = new THREE.MeshStandardMaterial({
    map: createNotebookGroundTexture(anisotropy),
    roughness: 0.96,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Surrounding low-contrast ink-outlined Doodle District skyline buildings
  const neighborTex = createNeighborFacadeTexture(anisotropy);
  const neighborMat = new THREE.MeshStandardMaterial({
    map: neighborTex,
    roughness: 0.9,
    metalness: 0.0,
  });
  const neighborTopMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe1,
    roughness: 0.92,
  });
  const softInkMat = new THREE.LineBasicMaterial({
    color: INK_MUTED,
    transparent: true,
    opacity: 0.55,
  });

  const neighborSpecs: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
  }[] = [
    { x: -12.5, z: -10.5, w: 4.4, h: 6.2, d: 4.2 },
    { x: -13.5, z: 1.5, w: 3.8, h: 4.4, d: 4.6 },
    { x: -11.5, z: 12.2, w: 4.8, h: 5.0, d: 3.8 },
    { x: 12.5, z: -11.2, w: 4.6, h: 7.4, d: 4.4 },
    { x: 13.8, z: 0.8, w: 4.0, h: 4.8, d: 4.4 },
    { x: 11.8, z: 12.0, w: 4.4, h: 3.9, d: 4.2 },
    { x: -2.6, z: -14.2, w: 5.2, h: 5.8, d: 3.8 },
    { x: 4.8, z: -14.8, w: 4.2, h: 8.2, d: 4.0 },
  ];

  neighborSpecs.forEach((spec) => {
    const geo = new THREE.BoxGeometry(spec.w, spec.h, spec.d);
    const mesh = new THREE.Mesh(geo, [
      neighborMat,
      neighborMat,
      neighborTopMat,
      neighborTopMat,
      neighborMat,
      neighborMat,
    ]);
    mesh.position.set(spec.x, spec.h / 2, spec.z);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    group.add(mesh);
    addInkOutline(group, geo, softInkMat, [spec.x, spec.h / 2, spec.z]);
  });

  // 3. Stylized ink-sketched campus trees around the student's plaza
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x3b66d4,
    roughness: 0.85,
  });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.8,
  });
  const inkMat = new THREE.LineBasicMaterial({ color: INK_COLOR });

  const treePositions: [number, number, number][] = [
    [-4.8, 0, 4.6],
    [4.9, 0, 4.4],
    [-5.1, 0, -4.5],
    [5.0, 0, -4.8],
    [-8.2, 0, 7.2],
    [8.2, 0, -6.5],
  ];

  treePositions.forEach(([tx, , tz], idx) => {
    const tree = new THREE.Group();
    const scale = 0.85 + (idx % 3) * 0.14;
    const trunkGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.95, 6);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = 0.47;
    trunk.castShadow = castShadows;
    tree.add(trunk);

    const crownGeo = new THREE.DodecahedronGeometry(0.68, 0);
    const crown = new THREE.Mesh(crownGeo, crownMat);
    crown.position.y = 1.32;
    crown.castShadow = castShadows;
    tree.add(crown);
    addInkOutline(tree, crownGeo, inkMat, [0, 1.32, 0]);

    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(scale);
    group.add(tree);
  });

  // 4. Sketch street lamps framing the front sidewalk
  const lampPostGeo = new THREE.CylinderGeometry(0.04, 0.055, 2.2, 6);
  const lampHeadGeo = new THREE.SphereGeometry(0.14, 8, 8);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  for (const lx of [-3.4, 3.4]) {
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(lampPostGeo, trunkMat);
    post.position.y = 1.1;
    lamp.add(post);

    const head = new THREE.Mesh(lampHeadGeo, lampBulbMat);
    head.position.y = 2.24;
    lamp.add(head);

    lamp.position.set(lx, 0, 5.4);
    group.add(lamp);
  }

  return group;
}

export function StudentBuildingCanvas({
  floors,
  tier,
  hasNextBlueprint,
  selectedFloorId,
  onSelectFloor,
  studentName,
}: StudentBuildingCanvasProps) {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] =
    React.useState<CameraPreset>('overview');
  const [exploded, setExploded] = React.useState(false);
  const [dockExpanded, setDockExpanded] = React.useState(true);
  const [hoveredFloorId, setHoveredFloorId] = React.useState<string | null>(
    null
  );

  // Refs bridging React props/callbacks into the isolated Three.js lifecycle
  const onSelectFloorRef = React.useRef(onSelectFloor);
  onSelectFloorRef.current = onSelectFloor;

  const sceneApiRef = React.useRef<{
    rebuildTower: (
      nextFloors: BuildingFloor[],
      nextTier: BuildingTier,
      nextBlueprint: boolean,
      nextSelectedId: string | null,
      nextExploded: boolean
    ) => void;
    applyPreset: (preset: CameraPreset) => void;
    setExploded: (nextExploded: boolean) => void;
  } | null>(null);

  const initialPropsRef = React.useRef({
    floors,
    tier,
    hasNextBlueprint,
    selectedFloorId,
    exploded,
  });

  // Mount WebGL scene once on the isolated empty mountRef div
  React.useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);

    // Re-configure renderer parameters for software WebGL stability & crisp desktop rendering
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.outline = 'none';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(SKY_PAPER);
    scene.fog = new THREE.Fog(SKY_PAPER, 26, 62);

    // Environment map for physically grounded shading
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);
    camera.position.set(11.5, 9.2, 13.5);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = false;
    controls.minDistance = 6.5;
    controls.maxDistance = 36;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.target.set(0, 3.2, 0);

    // Daylight studio / notebook-paper lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0xe8dec8, 0.95);
    hemiLight.position.set(0, 35, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
    sunLight.position.set(14, 24, 12);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 55;
      sunLight.shadow.camera.left = -14;
      sunLight.shadow.camera.right = 14;
      sunLight.shadow.camera.top = 20;
      sunLight.shadow.camera.bottom = -8;
      sunLight.shadow.bias = -0.0004;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    rimLight.position.set(-14, 10, -10);
    scene.add(rimLight);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const surroundings = buildDoodleDistrictSurroundings(
      maxAnisotropy,
      !isSoftwareGl
    );
    scene.add(surroundings);

    const towerRoot = new THREE.Group();
    towerRoot.name = 'student-tower-root';
    scene.add(towerRoot);

    let floorGroups: {
      group: THREE.Group;
      baseY: number;
      floorId: string;
    }[] = [];
    let rooftopGroup: THREE.Group | null = null;
    let rooftopBaseY = 0;
    let pickableMeshes: THREE.Mesh[] = [];
    let currentTowerHeight = 5;
    let currentExploded = initialPropsRef.current.exploded;
    let currentPreset: CameraPreset = 'overview';

    // Coalesced on-demand rendering + software WebGL afterDraw helper
    let disposed = false;
    let pendingRender = false;
    let transitionRafId = 0;
    let cameraGoalPos: THREE.Vector3 | null = null;
    let cameraGoalTarget: THREE.Vector3 | null = null;

    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl) {
        setTimeout(() => requestAnimationFrame(cb), 16);
      } else {
        requestAnimationFrame(cb);
      }
    };

    const renderOnce = () => {
      pendingRender = false;
      if (disposed) return;
      renderer.render(scene, camera);
    };

    const requestRender = () => {
      if (disposed || pendingRender) return;
      pendingRender = true;
      afterDraw(renderOnce);
    };

    const computePresetPose = (preset: CameraPreset) => {
      const midY = Math.max(2.4, currentTowerHeight * 0.48);
      const distFactor = Math.max(1, currentTowerHeight / 7.2);

      if (preset === 'rooftop') {
        return {
          pos: new THREE.Vector3(
            8.4 * distFactor,
            currentTowerHeight + 4.8,
            9.2 * distFactor
          ),
          target: new THREE.Vector3(0, currentTowerHeight - 0.5, 0),
        };
      }
      if (preset === 'street') {
        return {
          pos: new THREE.Vector3(7.6, 3.0, 10.6),
          target: new THREE.Vector3(0, Math.min(midY, 4.2), 0),
        };
      }
      return {
        pos: new THREE.Vector3(
          11.2 * distFactor,
          midY + 4.4 * distFactor,
          12.8 * distFactor
        ),
        target: new THREE.Vector3(0, midY, 0),
      };
    };

    const applyExplodedOffsetsImmediate = (isExp: boolean) => {
      const gap = isExp ? 0.55 : 0;
      floorGroups.forEach((entry, idx) => {
        entry.group.position.y = entry.baseY + idx * gap;
      });
      if (rooftopGroup) {
        rooftopGroup.position.y = rooftopBaseY + floorGroups.length * gap;
      }
    };

    const startSmoothCameraMove = (preset: CameraPreset, immediate = false) => {
      currentPreset = preset;
      const { pos, target } = computePresetPose(preset);

      if (immediate || isSoftwareGl) {
        cameraGoalPos = null;
        cameraGoalTarget = null;
        camera.position.copy(pos);
        controls.target.copy(target);
        controls.update();
        requestRender();
        return;
      }

      cameraGoalPos = pos;
      cameraGoalTarget = target;

      if (transitionRafId) cancelAnimationFrame(transitionRafId);
      let lastTime = performance.now();

      const step = (now: number) => {
        if (disposed || !cameraGoalPos || !cameraGoalTarget) {
          transitionRafId = 0;
          return;
        }
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        const alpha = 1 - Math.exp(-7 * dt);

        camera.position.lerp(cameraGoalPos, alpha);
        controls.target.lerp(cameraGoalTarget, alpha);
        controls.update();
        renderer.render(scene, camera);

        const posDist = camera.position.distanceTo(cameraGoalPos);
        const tgtDist = controls.target.distanceTo(cameraGoalTarget);
        if (posDist < 0.04 && tgtDist < 0.04) {
          camera.position.copy(cameraGoalPos);
          controls.target.copy(cameraGoalTarget);
          controls.update();
          cameraGoalPos = null;
          cameraGoalTarget = null;
          transitionRafId = 0;
          renderer.render(scene, camera);
          return;
        }
        transitionRafId = requestAnimationFrame(step);
      };

      transitionRafId = requestAnimationFrame(step);
    };

    const rebuildTower = (
      nextFloors: BuildingFloor[],
      nextTier: BuildingTier,
      nextBlueprint: boolean,
      nextSelectedId: string | null,
      nextExploded: boolean
    ) => {
      // Clear & dispose previous tower children
      while (towerRoot.children.length > 0) {
        const child = towerRoot.children[0];
        towerRoot.remove(child);
        disposeObjectTree(child);
      }

      floorGroups = [];
      pickableMeshes = [];
      currentExploded = nextExploded;

      const inkLineMat = new THREE.LineBasicMaterial({ color: INK_COLOR });
      const selectedLineMat = new THREE.LineBasicMaterial({
        color: ACCENT_RED,
      });

      const lobby = buildGroundLobbyGroup(
        maxAnisotropy,
        inkLineMat,
        !isSoftwareGl
      );
      towerRoot.add(lobby);

      let cursorY = 0.34 + LOBBY_HEIGHT + 0.18;

      nextFloors.forEach((floor, idx) => {
        const { group, hitMesh } = buildDisciplineFloorGroup(
          floor,
          idx,
          maxAnisotropy,
          inkLineMat,
          selectedLineMat,
          floor.id === nextSelectedId,
          !isSoftwareGl
        );
        group.position.y = cursorY;
        towerRoot.add(group);
        floorGroups.push({ group, baseY: cursorY, floorId: floor.id });
        pickableMeshes.push(hitMesh);
        cursorY += FLOOR_HEIGHT;
      });

      const topSetback =
        nextFloors.length >= 6 ? 0.38 : nextFloors.length >= 4 ? 0.18 : 0;
      rooftopBaseY = cursorY;
      rooftopGroup = buildRooftopCrown(
        nextTier.level,
        FLOOR_WIDTH - topSetback,
        FLOOR_DEPTH - topSetback,
        nextBlueprint,
        maxAnisotropy,
        inkLineMat,
        !isSoftwareGl
      );
      rooftopGroup.position.y = rooftopBaseY;
      towerRoot.add(rooftopGroup);

      currentTowerHeight =
        rooftopBaseY + (nextBlueprint ? 2.4 : 1.6) + nextTier.level * 0.3;

      applyExplodedOffsetsImmediate(currentExploded);
      requestRender();
    };

    // Initial tower build & camera framing
    rebuildTower(
      initialPropsRef.current.floors,
      initialPropsRef.current.tier,
      initialPropsRef.current.hasNextBlueprint,
      initialPropsRef.current.selectedFloorId,
      initialPropsRef.current.exploded
    );
    startSmoothCameraMove('overview', true);

    controls.addEventListener('change', requestRender);

    // Raycasting for floor click & hover
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverTime = 0;

    const getIntersectedFloorId = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData?.floorId as string) || null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      // Cancel preset animation if user manually interacts
      cameraGoalPos = null;
      cameraGoalTarget = null;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drags

      const floorId = getIntersectedFloorId(e.clientX, e.clientY);
      onSelectFloorRef.current(floorId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;

      const floorId = getIntersectedFloorId(e.clientX, e.clientY);
      canvas.style.cursor = floorId ? 'pointer' : 'grab';
      setHoveredFloorId((prev) => (prev === floorId ? prev : floorId));
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointermove', handlePointerMove);

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 280);
      const h = Math.max(Math.floor(entry.contentRect.height), 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneApiRef.current = {
      rebuildTower: (f, t, b, s, exp) => {
        const prevCount = floorGroups.length;
        rebuildTower(f, t, b, s, exp);
        if (f.length !== prevCount) {
          startSmoothCameraMove(currentPreset, isSoftwareGl);
        }
      },
      applyPreset: (preset) => startSmoothCameraMove(preset, false),
      setExploded: (nextExp) => {
        currentExploded = nextExp;
        applyExplodedOffsetsImmediate(nextExp);
        requestRender();
      },
    };

    return () => {
      disposed = true;
      if (transitionRafId) cancelAnimationFrame(transitionRafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointermove', handlePointerMove);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeObjectTree(towerRoot);
      disposeObjectTree(surroundings);
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
      sceneApiRef.current = null;
    };
  }, []);

  // Synchronize floor updates and selection into the Three.js scene without remounting WebGL
  React.useEffect(() => {
    sceneApiRef.current?.rebuildTower(
      floors,
      tier,
      hasNextBlueprint,
      selectedFloorId,
      exploded
    );
  }, [floors, tier, hasNextBlueprint, selectedFloorId, exploded]);

  const handlePresetClick = (preset: CameraPreset) => {
    setCameraPreset(preset);
    sceneApiRef.current?.applyPreset(preset);
  };

  const handleToggleExploded = () => {
    setExploded((prev) => {
      const next = !prev;
      sceneApiRef.current?.setExploded(next);
      return next;
    });
  };

  const hoveredFloor = React.useMemo(
    () => floors.find((f) => f.id === hoveredFloorId) ?? null,
    [floors, hoveredFloorId]
  );

  return (
    <div
      className="relative w-full h-[460px] lg:h-[500px] rounded-2xl border-2 border-[#1d4ed8]/25 bg-[#f6f2e6] overflow-hidden select-none"
      data-testid="student-building-viewport"
    >
      {/* Dedicated empty mount node for WebGL canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Minimal Architectural Stamp (solid paper surface, zero backdrop-blur) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 flex flex-wrap items-center gap-2">
        <div className="rounded-lg border border-[#1d4ed8]/30 bg-[#fbf8ef] px-3 py-1.5 shadow-sm">
          <div className="flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-[#1d4ed8]" />
            <span className="font-mono text-xs font-bold tracking-tight text-[#1e3a8a]">
              TORRE DE {studentName.split(' ')[0].toUpperCase()} ·{' '}
              {floors.length} {floors.length === 1 ? 'ANDAR' : 'ANDARES'}
            </span>
          </div>
          <p className="text-[11px] text-[#3b5598] mt-0.5">
            Nível {tier.level} · {tier.name}
          </p>
        </div>

        {hoveredFloor && (
          <div className="rounded-lg border border-[#dc2626]/40 bg-[#fffdf7] px-2.5 py-1 shadow-sm">
            <p className="font-mono text-[11px] font-semibold text-[#1e3a8a]">
              Andar {hoveredFloor.floorNumber}: {hoveredFloor.title}
            </p>
          </div>
        )}
      </div>

      {/* Collapsible Single-Row Bottom Control Dock (solid paper surface, zero backdrop-filter) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-1.5rem)]">
        <div className="rounded-xl border border-[#1d4ed8]/30 bg-[#fbf8ef] shadow-md">
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap">
            <Camera className="h-3.5 w-3.5 text-[#1d4ed8] shrink-0" />

            {dockExpanded && (
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'overview', label: 'Geral' },
                    { id: 'rooftop', label: 'Topo' },
                    { id: 'street', label: 'Rua' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset.id)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                      cameraPreset === preset.id
                        ? 'bg-[#1d4ed8] text-white'
                        : 'text-[#1e3a8a] hover:bg-[#1d4ed8]/10'
                    )}
                  >
                    {preset.label}
                  </button>
                ))}

                <div className="mx-0.5 h-4 w-px bg-[#1d4ed8]/20" />

                <button
                  type="button"
                  onClick={handleToggleExploded}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    exploded
                      ? 'bg-[#dc2626] text-white'
                      : 'text-[#1e3a8a] hover:bg-[#1d4ed8]/10'
                  )}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" />
                  <span>{exploded ? 'Unir' : 'Separar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectFloor(null);
                    handlePresetClick('overview');
                  }}
                  title="Redefinir visão"
                  aria-label="Redefinir visão"
                  className="inline-flex items-center justify-center rounded-md p-1.5 text-[#1e3a8a] hover:bg-[#1d4ed8]/10 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDockExpanded((prev) => !prev)}
              aria-label={
                dockExpanded ? 'Recolher controles 3D' : 'Expandir controles 3D'
              }
              className="inline-flex items-center justify-center rounded-md p-1 text-[#1e3a8a] hover:bg-[#1d4ed8]/10"
            >
              {dockExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Subtle hint badge in top-right */}
      <div className="pointer-events-none absolute top-3.5 right-3.5 hidden md:flex items-center gap-1.5 rounded-lg border border-[#1d4ed8]/20 bg-[#fbf8ef] px-2.5 py-1 text-[11px] font-medium text-[#3b5598]">
        <Sparkles className="h-3 w-3 text-[#d97706]" />
        <span>Arraste para girar · Clique em um andar</span>
      </div>
    </div>
  );
}
