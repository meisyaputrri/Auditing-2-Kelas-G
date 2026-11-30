import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface DioramaMaterials {
  inkEdge: THREE.LineBasicMaterial;
  plinthBase: THREE.MeshStandardMaterial;
  plinthRim: THREE.MeshStandardMaterial;
  officeFloor: THREE.MeshStandardMaterial;
  warehouseFloor: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  wallWhite: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  darkSlateMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshPhysicalMaterial;
  glassPartition: THREE.MeshPhysicalMaterial;
  crateCardboard: THREE.MeshStandardMaterial;
  palletWood: THREE.MeshStandardMaterial;
  forkliftYellow: THREE.MeshStandardMaterial;
  truckBody: THREE.MeshStandardMaterial;
  truckCab: THREE.MeshStandardMaterial;
  rubberTire: THREE.MeshStandardMaterial;
  paperWhite: THREE.MeshStandardMaterial;
  plantLeaf: THREE.MeshStandardMaterial;
  terracottaPot: THREE.MeshStandardMaterial;
  skinTone: THREE.MeshStandardMaterial;
  shirtBlue: THREE.MeshStandardMaterial;
  shirtAmber: THREE.MeshStandardMaterial;
  shirtEmerald: THREE.MeshStandardMaterial;
  shirtViolet: THREE.MeshStandardMaterial;
  shirtTeal: THREE.MeshStandardMaterial;
  screenSales: THREE.MeshStandardMaterial;
  screenCredit: THREE.MeshStandardMaterial;
  screenBilling: THREE.MeshStandardMaterial;
  screenAccounting: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

export function createDioramaMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean
): DioramaMaterials {
  const all: THREE.Material[] = [];
  const reg = <T extends THREE.Material>(m: T): T => {
    all.push(m);
    return m;
  };

  // Architectural Stroked-Toon ink edge material
  const inkEdge = reg(
    new THREE.LineBasicMaterial({
      color: 0x1e293b,
      transparent: true,
      opacity: 0.72,
    })
  );

  const plinthBase = reg(
    new THREE.MeshStandardMaterial({
      color: 0xdbe3ec,
      roughness: 0.88,
      metalness: 0.04,
      roughnessMap: textures.roughnessNoise,
    })
  );

  const plinthRim = reg(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.35,
    })
  );

  const officeFloor = reg(
    new THREE.MeshStandardMaterial({
      map: textures.officeFloor,
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const warehouseFloor = reg(
    new THREE.MeshStandardMaterial({
      map: textures.warehouseFloor,
      roughness: 0.85,
      metalness: 0.08,
    })
  );

  const asphalt = reg(
    new THREE.MeshStandardMaterial({
      map: textures.roadAsphalt,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const wallWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const woodDesk = reg(
    new THREE.MeshStandardMaterial({
      color: 0xc28e5c,
      roughness: 0.68,
      metalness: 0.04,
    })
  );

  const darkSlateMetal = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.36,
      metalness: 0.72,
    })
  );

  const brushedSteel = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.75,
      clearcoat: 0.2,
    })
  );

  const glassPartition = reg(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.0,
      transmission: isSoftwareGl ? 0 : 0.82,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 1.0,
      ior: 1.5,
      thickness: 0.25,
      depthWrite: false,
    })
  );

  const crateCardboard = reg(
    new THREE.MeshStandardMaterial({
      map: textures.crateBox,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const palletWood = reg(
    new THREE.MeshStandardMaterial({
      color: 0xa16207,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const forkliftYellow = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.38,
      metalness: 0.28,
    })
  );

  const truckBody = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.45,
      metalness: 0.25,
    })
  );

  const truckCab = reg(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.32,
      metalness: 0.42,
    })
  );

  const rubberTire = reg(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.92,
      metalness: 0.04,
    })
  );

  const paperWhite = reg(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const plantLeaf = reg(
    new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.78,
      metalness: 0.0,
    })
  );

  const terracottaPot = reg(
    new THREE.MeshStandardMaterial({
      color: 0x9a3412,
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const skinTone = reg(
    new THREE.MeshStandardMaterial({
      color: 0xf1c29b,
      roughness: 0.72,
      metalness: 0.0,
    })
  );

  const makeShirt = (hex: number) =>
    reg(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.76,
        metalness: 0.04,
      })
    );

  const makeScreen = (map: THREE.CanvasTexture, emissiveHex: number) =>
    reg(
      new THREE.MeshStandardMaterial({
        map,
        emissive: emissiveHex,
        emissiveMap: map,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.1,
      })
    );

  const contactShadow = reg(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );

  return {
    inkEdge,
    plinthBase,
    plinthRim,
    officeFloor,
    warehouseFloor,
    asphalt,
    wallWhite,
    woodDesk,
    darkSlateMetal,
    brushedSteel,
    glassPartition,
    crateCardboard,
    palletWood,
    forkliftYellow,
    truckBody,
    truckCab,
    rubberTire,
    paperWhite,
    plantLeaf,
    terracottaPot,
    skinTone,
    shirtBlue: makeShirt(0x2563eb),
    shirtAmber: makeShirt(0xd97706),
    shirtEmerald: makeShirt(0x059669),
    shirtViolet: makeShirt(0x7c3aed),
    shirtTeal: makeShirt(0x0f766e),
    screenSales: makeScreen(textures.screenSales, 0x1d4ed8),
    screenCredit: makeScreen(textures.screenCredit, 0xd97706),
    screenBilling: makeScreen(textures.screenBilling, 0x7c3aed),
    screenAccounting: makeScreen(textures.screenAccounting, 0x0d9488),
    contactShadow,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}
