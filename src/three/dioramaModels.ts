import * as THREE from 'three';
import { ANOMALIES, AnomalyId, DEPARTMENTS, DepartmentId, FlowMode } from '../data/auditData';
import { DioramaMaterials } from './materials';

export interface AnomalyBeaconHandle {
  id: AnomalyId;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  stemMesh: THREE.Mesh;
  exclamationGroup: THREE.Group;
  checkGroup: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  baseY: number;
}

export interface FlowPacketHandle {
  mesh: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  speed: number;
  offset: number;
  mode: FlowMode;
}

export interface DioramaHandles {
  root: THREE.Group;
  layers: {
    base: THREE.Group;
    structures: THREE.Group;
    props: THREE.Group;
    flows: THREE.Group;
    markers: THREE.Group;
  };
  hitboxes: THREE.Mesh[];
  departmentHighlights: Map<DepartmentId, THREE.Mesh>;
  anomalyBeacons: Map<AnomalyId, AnomalyBeaconHandle>;
  normalFlowGroup: THREE.Group;
  vouchingFlowGroup: THREE.Group;
  tracingFlowGroup: THREE.Group;
  packets: FlowPacketHandle[];
  forkliftForks: THREE.Group;
  conveyorRollers: THREE.Mesh[];
  dispose: () => void;
}

export function buildAuditDiorama(materials: DioramaMaterials): DioramaHandles {
  const disposableGeometries: THREE.BufferGeometry[] = [];
  const disposableMaterials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMaterials.push(m);
    return m;
  };

  // Helper: creates a stroked-toon mesh (PBR mesh + crisp EdgesGeometry ink outline)
  const makeStrokedBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Group => {
    const g = new THREE.Group();
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    g.add(mesh);
    const edges = trackGeo(new THREE.EdgesGeometry(geo, 15));
    g.add(new THREE.LineSegments(edges, materials.inkEdge));
    return g;
  };

  // Helper: soft radial contact shadow grounded at Y = 0.045
  const addContactShadow = (parent: THREE.Object3D, sx: number, sz: number, y = 0.045) => {
    const geo = trackGeo(new THREE.PlaneGeometry(sx, sz));
    const m = new THREE.Mesh(geo, materials.contactShadow);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    parent.add(m);
  };

  // Helper: procedural composite employee figure (6 parts: legs, torso, head, hair, L/R arms)
  const makeClerkFigure = (shirtMat: THREE.Material): THREE.Group => {
    const fig = new THREE.Group();
    const legs = makeStrokedBox(0.32, 0.36, 0.22, materials.darkSlateMetal);
    legs.position.y = 0.18;
    fig.add(legs);

    const torso = makeStrokedBox(0.38, 0.44, 0.24, shirtMat);
    torso.position.y = 0.58;
    fig.add(torso);

    const headGeo = trackGeo(new THREE.SphereGeometry(0.15, 16, 14));
    const head = new THREE.Mesh(headGeo, materials.skinTone);
    head.position.y = 0.96;
    head.castShadow = true;
    fig.add(head);

    const hairGeo = trackGeo(new THREE.SphereGeometry(0.158, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const hair = new THREE.Mesh(hairGeo, materials.darkSlateMetal);
    hair.position.y = 0.98;
    fig.add(hair);

    const armL = makeStrokedBox(0.1, 0.34, 0.12, shirtMat);
    armL.position.set(-0.25, 0.58, 0.06);
    armL.rotation.x = -0.35;
    fig.add(armL);

    const armR = makeStrokedBox(0.1, 0.34, 0.12, shirtMat);
    armR.position.set(0.25, 0.58, 0.06);
    armR.rotation.x = -0.35;
    fig.add(armR);

    addContactShadow(fig, 0.75, 0.75, 0.01);
    return fig;
  };

  // Helper: composite office desk with monitor & keyboard (6 parts)
  const makeWorkstation = (
    screenMat: THREE.Material,
    accentColor: number,
    width = 2.0,
    depth = 1.0
  ): THREE.Group => {
    const desk = new THREE.Group();
    // Tabletop
    const top = makeStrokedBox(width, 0.1, depth, materials.woodDesk);
    top.position.y = 0.75;
    desk.add(top);

    // Steel legs (4)
    const legOffsets: [number, number][] = [
      [-width / 2 + 0.12, -depth / 2 + 0.12],
      [width / 2 - 0.12, -depth / 2 + 0.12],
      [-width / 2 + 0.12, depth / 2 - 0.12],
      [width / 2 - 0.12, depth / 2 - 0.12],
    ];
    legOffsets.forEach(([lx, lz]) => {
      const leg = makeStrokedBox(0.08, 0.7, 0.08, materials.darkSlateMetal);
      leg.position.set(lx, 0.35, lz);
      desk.add(leg);
    });

    // Monitor stand + bezel + glowing screen
    const stand = makeStrokedBox(0.16, 0.24, 0.14, materials.darkSlateMetal);
    stand.position.set(0, 0.92, -0.18);
    desk.add(stand);

    const monitorBody = makeStrokedBox(0.95, 0.58, 0.07, materials.darkSlateMetal);
    monitorBody.position.set(0, 1.24, -0.16);
    desk.add(monitorBody);

    const screenGeo = trackGeo(new THREE.PlaneGeometry(0.86, 0.49));
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 1.24, -0.12);
    desk.add(screen);

    // Keyboard & paper stack
    const kb = makeStrokedBox(0.45, 0.03, 0.18, materials.darkSlateMetal);
    kb.position.set(0, 0.815, 0.16);
    desk.add(kb);

    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.2 })
    );
    const binder = makeStrokedBox(0.28, 0.08, 0.36, accentMat);
    binder.position.set(width * 0.32, 0.84, 0.05);
    desk.add(binder);

    addContactShadow(desk, width + 0.4, depth + 0.4, 0.01);
    return desk;
  };

  // Helper: potted architectural plant (Lathe pot + 4 foliage tiers)
  const makePlant = (scale = 1): THREE.Group => {
    const plant = new THREE.Group();
    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.18, 0),
      new THREE.Vector2(0.24, 0.36),
      new THREE.Vector2(0.21, 0.38),
      new THREE.Vector2(0.01, 0.36),
    ];
    const potGeo = trackGeo(new THREE.LatheGeometry(pts, 14));
    const pot = new THREE.Mesh(potGeo, materials.terracottaPot);
    pot.castShadow = true;
    plant.add(pot);

    const leafOffsets: [number, number, number, number][] = [
      [0, 0.56, 0, 0.26],
      [-0.14, 0.48, 0.1, 0.18],
      [0.14, 0.49, -0.1, 0.19],
      [0.05, 0.68, 0.06, 0.16],
    ];
    leafOffsets.forEach(([x, y, z, r]) => {
      const geo = trackGeo(new THREE.DodecahedronGeometry(r, 0));
      const leaf = new THREE.Mesh(geo, materials.plantLeaf);
      leaf.position.set(x, y, z);
      leaf.castShadow = true;
      plant.add(leaf);
    });
    plant.scale.setScalar(scale);
    return plant;
  };

  // =========================================================================
  // ROOT & EXPLODED LAYER CONTAINERS
  // =========================================================================
  const root = new THREE.Group();
  const base = new THREE.Group();
  const structures = new THREE.Group();
  const props = new THREE.Group();
  const flows = new THREE.Group();
  const markers = new THREE.Group();
  root.add(base, structures, props, flows, markers);

  const hitboxes: THREE.Mesh[] = [];
  const departmentHighlights = new Map<DepartmentId, THREE.Mesh>();
  const anomalyBeacons = new Map<AnomalyId, AnomalyBeaconHandle>();
  const conveyorRollers: THREE.Mesh[] = [];

  // =========================================================================
  // 1. ARCHITECTURAL PLINTH & FLOOR ZONES (Base Layer)
  // =========================================================================
  // Beveled main plinth slab (ExtrudeGeometry)
  const plinthShape = new THREE.Shape();
  const pw = 11.4;
  const pd = 7.6;
  const cr = 0.6;
  plinthShape.moveTo(-pw + cr, -pd);
  plinthShape.lineTo(pw - cr, -pd);
  plinthShape.quadraticCurveTo(pw, -pd, pw, -pd + cr);
  plinthShape.lineTo(pw, pd - cr);
  plinthShape.quadraticCurveTo(pw, pd, pw - cr, pd);
  plinthShape.lineTo(-pw + cr, pd);
  plinthShape.quadraticCurveTo(-pw, pd, -pw, pd - cr);
  plinthShape.lineTo(-pw, -pd + cr);
  plinthShape.quadraticCurveTo(-pw, -pd, -pw + cr, -pd);

  const plinthGeo = trackGeo(
    new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.7,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    })
  );
  plinthGeo.rotateX(Math.PI / 2);
  const plinthMesh = new THREE.Mesh(plinthGeo, materials.plinthBase);
  plinthMesh.position.y = 0.0;
  plinthMesh.receiveShadow = true;
  base.add(plinthMesh);

  const plinthEdges = trackGeo(new THREE.EdgesGeometry(plinthGeo, 20));
  const plinthOutline = new THREE.LineSegments(plinthEdges, materials.inkEdge);
  plinthOutline.position.y = 0.0;
  base.add(plinthOutline);

  // Dark metallic rim band at bottom of plinth
  const rimBand = makeStrokedBox(22.9, 0.22, 15.3, materials.plinthRim, false, true);
  rimBand.position.y = -0.66;
  base.add(rimBand);

  // Office Floor Zone (Left & Center)
  const officePad = makeStrokedBox(13.6, 0.06, 13.6, materials.officeFloor, false, true);
  officePad.position.set(-3.4, 0.03, 0);
  base.add(officePad);

  // Warehouse Floor Zone (Right-Back & Right-Mid)
  const whPad = makeStrokedBox(7.2, 0.06, 9.2, materials.warehouseFloor, false, true);
  whPad.position.set(7.1, 0.03, -2.0);
  base.add(whPad);

  // Asphalt Loading Dock Apron (Right-Front)
  const dockPad = makeStrokedBox(7.2, 0.05, 4.4, materials.asphalt, false, true);
  dockPad.position.set(7.1, 0.025, 4.8);
  base.add(dockPad);

  // Exterior Stylized Trees around diorama perimeter (composite 3-part trees)
  const treeCoords: [number, number][] = [
    [-10.4, -6.5],
    [-10.4, 6.4],
    [3.4, -6.6],
  ];
  treeCoords.forEach(([tx, tz]) => {
    const tree = new THREE.Group();
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 0.9, 10));
    const trunk = new THREE.Mesh(trunkGeo, materials.palletWood);
    trunk.position.y = 0.45;
    trunk.castShadow = true;
    tree.add(trunk);

    [
      [0, 1.25, 0, 0.62],
      [0, 1.75, 0, 0.46],
    ].forEach(([cx, cy, cz, r]) => {
      const crownGeo = trackGeo(new THREE.IcosahedronGeometry(r, 1));
      const crown = new THREE.Mesh(crownGeo, materials.plantLeaf);
      crown.position.set(cx, cy, cz);
      crown.castShadow = true;
      tree.add(crown);
    });
    addContactShadow(tree, 1.4, 1.4, 0.02);
    tree.position.set(tx, 0.04, tz);
    base.add(tree);
  });

  // =========================================================================
  // 2. DEPARTMENT ZONE PADS, HIGHLIGHT RINGS & PROXY HITBOXES
  // =========================================================================
  const deptSizes: Record<DepartmentId, [number, number, number]> = {
    penjualan: [5.4, 2.2, 4.8],
    kredit: [5.2, 2.2, 4.8],
    gudang: [6.8, 3.0, 11.4],
    penagihan: [5.2, 2.2, 4.8],
    akuntansi: [5.4, 2.2, 4.8],
  };

  DEPARTMENTS.forEach((dept) => {
    const [dx, , dz] = dept.position;
    const [hw, hh, hd] = deptSizes[dept.id];

    // Subtle colored architectural floor trim & highlight plane
    const accentHex = new THREE.Color(dept.accentColor);
    const padMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.12,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const padGeo = trackGeo(new THREE.PlaneGeometry(hw - 0.3, hd - 0.3));
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(dx, 0.068, dept.id === 'gudang' ? 0.8 : dz);
    base.add(pad);
    departmentHighlights.set(dept.id, pad);

    // Invisible Raycaster Layer 1 Hitbox
    const hitGeo = trackGeo(new THREE.BoxGeometry(hw, hh, hd));
    const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
    const hitbox = new THREE.Mesh(hitGeo, hitMat);
    hitbox.position.set(dx, hh / 2, dept.id === 'gudang' ? 0.8 : dz);
    hitbox.layers.set(1);
    hitbox.userData = { kind: 'department', id: dept.id };
    structures.add(hitbox);
    hitboxes.push(hitbox);
  });

  // =========================================================================
  // 3. DEPT 1: DEPARTEMEN PENJUALAN (-6.8, 0, -4.2)
  // =========================================================================
  {
    const gStruct = new THREE.Group();
    gStruct.position.set(-6.8, 0.06, -4.2);

    // Cutaway Back & Left Architectural Walls
    const backWall = makeStrokedBox(5.0, 2.0, 0.16, materials.wallWhite);
    backWall.position.set(0, 1.0, -2.1);
    gStruct.add(backWall);

    const leftWall = makeStrokedBox(0.16, 2.0, 4.2, materials.wallWhite);
    leftWall.position.set(-2.45, 1.0, 0);
    gStruct.add(leftWall);

    // Blue Header Fascia Strip
    const fascia = makeStrokedBox(5.04, 0.24, 0.2, materials.shirtBlue);
    fascia.position.set(0, 2.08, -2.1);
    gStruct.add(fascia);

    // Wall Kanban / Sales Order Board
    const board = makeStrokedBox(1.9, 0.9, 0.08, materials.darkSlateMetal);
    board.position.set(-0.3, 1.25, -1.98);
    gStruct.add(board);
    const boardPaper = makeStrokedBox(1.72, 0.72, 0.04, materials.paperWhite, false, false);
    boardPaper.position.set(-0.3, 1.25, -1.93);
    gStruct.add(boardPaper);
    structures.add(gStruct);

    const gProps = new THREE.Group();
    gProps.position.set(-6.8, 0.06, -4.2);

    const desk = makeWorkstation(materials.screenSales, 0x2563eb, 2.2, 1.05);
    desk.position.set(0, 0, -0.3);
    gProps.add(desk);

    // L-shaped reception return
    const sideDesk = makeStrokedBox(0.75, 0.78, 1.25, materials.woodDesk);
    sideDesk.position.set(-1.35, 0.39, 0.3);
    gProps.add(sideDesk);

    // Stack of Sales Order (SO) forms
    for (let s = 0; s < 3; s++) {
      const soPaper = makeStrokedBox(0.36, 0.05, 0.44, materials.paperWhite);
      soPaper.position.set(-1.35, 0.81 + s * 0.055, 0.25);
      soPaper.rotation.y = (s - 1) * 0.08;
      gProps.add(soPaper);
    }

    const clerk = makeClerkFigure(materials.shirtBlue);
    clerk.position.set(0, 0, 0.58);
    clerk.rotation.y = Math.PI;
    gProps.add(clerk);

    const plant = makePlant(1.0);
    plant.position.set(1.85, 0, -1.45);
    gProps.add(plant);
    props.add(gProps);
  }

  // =========================================================================
  // 4. DEPT 2: DEPARTEMEN KREDIT (0.0, 0, -4.2)
  // =========================================================================
  {
    const gStruct = new THREE.Group();
    gStruct.position.set(0, 0.06, -4.2);

    const backWall = makeStrokedBox(4.8, 2.0, 0.16, materials.wallWhite);
    backWall.position.set(0, 1.0, -2.1);
    gStruct.add(backWall);

    // Frosted Glass Partition separating Penjualan & Kredit
    const glassGeo = trackGeo(new THREE.BoxGeometry(0.1, 1.75, 3.8));
    const glassWall = new THREE.Mesh(glassGeo, materials.glassPartition);
    glassWall.position.set(-2.55, 0.9, -0.1);
    gStruct.add(glassWall);

    const glassFrame = makeStrokedBox(0.14, 0.1, 3.84, materials.darkSlateMetal);
    glassFrame.position.set(-2.55, 1.8, -0.1);
    gStruct.add(glassFrame);

    // Amber Header Strip
    const fascia = makeStrokedBox(4.84, 0.24, 0.2, materials.shirtAmber);
    fascia.position.set(0, 2.08, -2.1);
    gStruct.add(fascia);
    structures.add(gStruct);

    const gProps = new THREE.Group();
    gProps.position.set(0, 0.06, -4.2);

    const desk = makeWorkstation(materials.screenCredit, 0xd97706, 2.1, 1.05);
    desk.position.set(-0.2, 0, -0.2);
    gProps.add(desk);

    // Heavy Credit Vault / Safe (4 parts: body, door, brushed steel wheel, handle)
    const safeBody = makeStrokedBox(0.95, 1.25, 0.85, materials.darkSlateMetal);
    safeBody.position.set(1.65, 0.625, -1.25);
    gProps.add(safeBody);

    const dialGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18));
    const dial = new THREE.Mesh(dialGeo, materials.brushedSteel);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(1.65, 0.72, -0.8);
    gProps.add(dial);

    // Stamp Press on Desk
    const stampBase = makeStrokedBox(0.24, 0.08, 0.24, materials.darkSlateMetal);
    stampBase.position.set(-0.9, 0.84, 0.05);
    gProps.add(stampBase);
    const stampKnob = makeStrokedBox(0.12, 0.18, 0.12, materials.shirtAmber);
    stampKnob.position.set(-0.9, 0.96, 0.05);
    gProps.add(stampKnob);

    const manager = makeClerkFigure(materials.shirtAmber);
    manager.position.set(-0.2, 0, 0.68);
    manager.rotation.y = Math.PI;
    gProps.add(manager);
    props.add(gProps);
  }

  // =========================================================================
  // 5. DEPT 3: DEPARTEMEN GUDANG & PENGIRIMAN (6.8, 0, -1.0)
  // =========================================================================
  let forkliftForksRef!: THREE.Group;
  {
    const gStruct = new THREE.Group();
    gStruct.position.set(6.8, 0.06, -1.0);

    // Steel Warehouse Portal Frame Pillars (4 columns + roof truss beams)
    const pillarPos: [number, number][] = [
      [-2.9, -4.8],
      [2.9, -4.8],
      [-2.9, 0.8],
      [2.9, 0.8],
    ];
    pillarPos.forEach(([px, pz]) => {
      const col = makeStrokedBox(0.22, 2.8, 0.22, materials.darkSlateMetal);
      col.position.set(px, 1.4, pz);
      gStruct.add(col);
    });

    const roofBeamBack = makeStrokedBox(6.1, 0.22, 0.24, materials.shirtEmerald);
    roofBeamBack.position.set(0, 2.85, -4.8);
    gStruct.add(roofBeamBack);

    const roofBeamFront = makeStrokedBox(6.1, 0.22, 0.24, materials.shirtEmerald);
    roofBeamFront.position.set(0, 2.85, 0.8);
    gStruct.add(roofBeamFront);

    // High-Bay Pallet Racking (2 racks, 3 shelves each)
    [-1.7, 1.7].forEach((rx) => {
      const rack = new THREE.Group();
      rack.position.set(rx, 0, -3.5);
      [-1.0, 1.0].forEach((ux) => {
        [-0.45, 0.45].forEach((uz) => {
          const post = makeStrokedBox(0.08, 2.35, 0.08, materials.shirtBlue);
          post.position.set(ux, 1.175, uz);
          rack.add(post);
        });
      });
      [0.15, 0.95, 1.75].forEach((sy) => {
        const shelf = makeStrokedBox(2.15, 0.07, 0.98, materials.forkliftYellow);
        shelf.position.set(0, sy, 0);
        rack.add(shelf);
      });
      gStruct.add(rack);
    });
    structures.add(gStruct);

    // InstancedMesh for 24 Consumer Goods Cartons (PROD-A) on the warehouse racks
    const boxCount = 24;
    const instGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.46));
    const instBoxes = new THREE.InstancedMesh(instGeo, materials.crateCardboard, boxCount);
    instBoxes.castShadow = true;
    instBoxes.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    let idx = 0;
    [-1.7, 1.7].forEach((rx) => {
      [0.4, 1.2, 2.0].forEach((sy) => {
        [-0.55, 0.0, 0.55, 0.55].slice(0, 4).forEach((ox, bIdx) => {
          if (idx >= boxCount) return;
          const oz = bIdx === 3 ? -0.22 : 0.14;
          dummy.position.set(6.8 + rx + (bIdx === 3 ? -0.55 : ox), 0.06 + sy, -1.0 - 3.5 + oz);
          dummy.rotation.set(0, ((idx * 19) % 7) * 0.05 - 0.15, 0);
          const s = 0.92 + ((idx * 17) % 10) * 0.015;
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          instBoxes.setMatrixAt(idx, dummy.matrix);
          tint.setHSL(0.09, 0.35, 0.88 + ((idx * 13) % 5) * 0.03);
          instBoxes.setColorAt(idx, tint);
          idx++;
        });
      });
    });
    instBoxes.instanceMatrix.needsUpdate = true;
    if (instBoxes.instanceColor) instBoxes.instanceColor.needsUpdate = true;
    instBoxes.computeBoundingSphere();
    props.add(instBoxes);

    // Motorized Roller Conveyor Ramp + Shipping Log Podium
    const gProps = new THREE.Group();
    gProps.position.set(6.8, 0.06, -1.0);

    const conveyorFrame = makeStrokedBox(2.9, 0.18, 1.05, materials.darkSlateMetal);
    conveyorFrame.position.set(-0.3, 0.62, 1.7);
    conveyorFrame.rotation.z = -0.22;
    gProps.add(conveyorFrame);

    const rollerGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 12));
    for (let r = 0; r < 7; r++) {
      const roller = new THREE.Mesh(rollerGeo, materials.brushedSteel);
      roller.rotation.x = Math.PI / 2;
      const rx = -1.4 + r * 0.37;
      roller.position.set(rx, 0.72 - rx * 0.22, 1.7);
      gProps.add(roller);
      conveyorRollers.push(roller);
    }

    // Shipping Log & BL Printer Podium
    const podium = makeStrokedBox(0.95, 1.0, 0.75, materials.woodDesk);
    podium.position.set(-2.2, 0.5, 0.1);
    gProps.add(podium);

    const blDoc = makeStrokedBox(0.45, 0.04, 0.36, materials.paperWhite);
    blDoc.position.set(-2.2, 1.02, 0.1);
    gProps.add(blDoc);

    const whClerk = makeClerkFigure(materials.shirtEmerald);
    whClerk.position.set(-2.2, 0, -0.7);
    gProps.add(whClerk);

    // Articulated Yellow Forklift (8 parts: chassis, counterweight, cab cage, 4 wheels, animated mast+forks)
    const forklift = new THREE.Group();
    forklift.position.set(1.9, 0, 1.9);
    forklift.rotation.y = -0.55;

    const flBody = makeStrokedBox(0.92, 0.56, 1.32, materials.forkliftYellow);
    flBody.position.set(0, 0.42, 0);
    forklift.add(flBody);

    const flCounter = makeStrokedBox(0.9, 0.42, 0.36, materials.darkSlateMetal);
    flCounter.position.set(0, 0.45, -0.62);
    forklift.add(flCounter);

    const flRoof = makeStrokedBox(0.82, 0.07, 0.85, materials.darkSlateMetal);
    flRoof.position.set(0, 1.38, -0.1);
    forklift.add(flRoof);

    [
      [-0.36, -0.45],
      [0.36, -0.45],
      [-0.36, 0.28],
      [0.36, 0.28],
    ].forEach(([cx, cz]) => {
      const post = makeStrokedBox(0.06, 0.7, 0.06, materials.darkSlateMetal);
      post.position.set(cx, 1.02, cz);
      forklift.add(post);
    });

    const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16));
    [
      [-0.48, 0.22, 0.44],
      [0.48, 0.22, 0.44],
      [-0.48, 0.2, -0.48],
      [0.48, 0.2, -0.48],
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, materials.rubberTire);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      forklift.add(w);
    });

    const mastL = makeStrokedBox(0.08, 1.5, 0.08, materials.darkSlateMetal);
    mastL.position.set(-0.28, 0.85, 0.72);
    forklift.add(mastL);
    const mastR = makeStrokedBox(0.08, 1.5, 0.08, materials.darkSlateMetal);
    mastR.position.set(0.28, 0.85, 0.72);
    forklift.add(mastR);

    const flForks = new THREE.Group();
    [-0.22, 0.22].forEach((fx) => {
      const fork = makeStrokedBox(0.1, 0.05, 0.85, materials.brushedSteel);
      fork.position.set(fx, 0.22, 1.12);
      flForks.add(fork);
    });
    const palletCarry = makeStrokedBox(0.75, 0.1, 0.75, materials.palletWood);
    palletCarry.position.set(0, 0.29, 1.15);
    flForks.add(palletCarry);
    const boxCarry = makeStrokedBox(0.45, 0.4, 0.45, materials.crateCardboard);
    boxCarry.position.set(0, 0.54, 1.15);
    flForks.add(boxCarry);
    forklift.add(flForks);
    forkliftForksRef = flForks;
    addContactShadow(forklift, 1.8, 2.2, 0.01);
    gProps.add(forklift);

    // Delivery Box Truck parked at Loading Dock (Cutoff SJ-1006 site, 10 parts)
    const truck = new THREE.Group();
    truck.position.set(1.4, 0, 5.4);
    truck.rotation.y = Math.PI / 2;

    const cargoBox = makeStrokedBox(1.75, 1.65, 2.95, materials.truckBody);
    cargoBox.position.set(0, 1.28, -0.55);
    truck.add(cargoBox);

    const cargoStripe = makeStrokedBox(1.79, 0.22, 2.98, materials.shirtEmerald);
    cargoStripe.position.set(0, 1.32, -0.55);
    truck.add(cargoStripe);

    const cab = makeStrokedBox(1.62, 1.28, 1.2, materials.truckCab);
    cab.position.set(0, 1.08, 1.58);
    truck.add(cab);

    const windshield = makeStrokedBox(1.44, 0.55, 0.08, materials.darkSlateMetal);
    windshield.position.set(0, 1.32, 2.16);
    truck.add(windshield);

    const bumper = makeStrokedBox(1.68, 0.22, 0.2, materials.brushedSteel);
    bumper.position.set(0, 0.38, 2.2);
    truck.add(bumper);

    const truckWheelGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 18));
    [
      [-0.86, 0.32, 1.55],
      [0.86, 0.32, 1.55],
      [-0.86, 0.32, -0.95],
      [0.86, 0.32, -0.95],
      [-0.86, 0.32, -1.75],
      [0.86, 0.32, -1.75],
    ].forEach(([wx, wy, wz]) => {
      const tw = new THREE.Mesh(truckWheelGeo, materials.rubberTire);
      tw.rotation.z = Math.PI / 2;
      tw.position.set(wx, wy, wz);
      tw.castShadow = true;
      truck.add(tw);
    });
    addContactShadow(truck, 2.5, 4.9, 0.01);
    gProps.add(truck);

    props.add(gProps);
  }

    // =========================================================================
    // 6. DEPT 4: DEPARTEMEN PENAGIHAN / BILLING (0.2, 0, 3.8)
    // =========================================================================
    {
      const gStruct = new THREE.Group();
      gStruct.position.set(0.2, 0.06, 3.8);

      // Low architectural divider wall (so front isometric camera sees straight into desk!)
      const divider = makeStrokedBox(4.8, 0.95, 0.16, materials.wallWhite);
      divider.position.set(0, 0.475, -2.1);
      gStruct.add(divider);

      const trim = makeStrokedBox(4.84, 0.14, 0.2, materials.shirtViolet);
      trim.position.set(0, 1.0, -2.1);
      gStruct.add(trim);
      structures.add(gStruct);

      const gProps = new THREE.Group();
      gProps.position.set(0.2, 0.06, 3.8);

      const desk = makeWorkstation(materials.screenBilling, 0x7c3aed, 2.5, 1.15);
      desk.position.set(0, 0, -0.35);
      gProps.add(desk);

      // 3-Way Match Illuminated Trays (SO, BL, Price List) on desk
      [-0.78, -0.42, -0.06].forEach((tx, idx) => {
        const trayColor = idx === 2 ? materials.shirtAmber : materials.shirtViolet;
        const tray = makeStrokedBox(0.3, 0.05, 0.36, trayColor);
        tray.position.set(tx, 0.82, 0.22);
        gProps.add(tray);
        const sheet = makeStrokedBox(0.24, 0.02, 0.3, materials.paperWhite, false, false);
        sheet.position.set(tx, 0.855, 0.22);
        gProps.add(sheet);
      });

      // Invoice Laser Printer Station
      const printerStand = makeStrokedBox(0.75, 0.65, 0.65, materials.wallWhite);
      printerStand.position.set(1.75, 0.325, -0.4);
      gProps.add(printerStand);
      const printer = makeStrokedBox(0.56, 0.32, 0.5, materials.darkSlateMetal);
      printer.position.set(1.75, 0.81, -0.4);
      gProps.add(printer);

      const billingClerk = makeClerkFigure(materials.shirtViolet);
      billingClerk.position.set(0, 0, 0.62);
      billingClerk.rotation.y = Math.PI;
      gProps.add(billingClerk);
      props.add(gProps);
    }

    // =========================================================================
    // 7. DEPT 5: DEPARTEMEN AKUNTANSI (-6.8, 0, 3.8)
    // =========================================================================
    {
      const gStruct = new THREE.Group();
      gStruct.position.set(-6.8, 0.06, 3.8);

      const leftWall = makeStrokedBox(0.16, 1.85, 4.4, materials.wallWhite);
      leftWall.position.set(-2.45, 0.925, 0);
      gStruct.add(leftWall);

      const fascia = makeStrokedBox(0.2, 0.2, 4.44, materials.shirtTeal);
      fascia.position.set(-2.45, 1.92, 0);
      gStruct.add(fascia);
      structures.add(gStruct);

      const gProps = new THREE.Group();
      gProps.position.set(-6.8, 0.06, 3.8);

      const desk = makeWorkstation(materials.screenAccounting, 0x0f766e, 2.2, 1.1);
      desk.position.set(0.2, 0, -0.35);
      gProps.add(desk);

      // ERP Server Rack (with glowing LED strips)
      const rack = makeStrokedBox(0.75, 1.75, 0.75, materials.darkSlateMetal);
      rack.position.set(-1.75, 0.875, -1.35);
      gProps.add(rack);
      [0.45, 0.85, 1.25].forEach((ly, li) => {
        const ledMat = trackMat(
          new THREE.MeshBasicMaterial({ color: li === 0 ? 0xef4444 : 0x10b981 })
        );
        const led = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.05, 0.04)), ledMat);
        led.position.set(-1.75, ly, -0.96);
        gProps.add(led);
      });

      // General Ledger & AR Sub Ledger Archive Shelving
      const shelfUnit = makeStrokedBox(0.55, 1.45, 1.7, materials.woodDesk);
      shelfUnit.position.set(-1.95, 0.725, 0.55);
      gProps.add(shelfUnit);
      for (let b = 0; b < 5; b++) {
        const bookMat = b % 2 === 0 ? materials.shirtTeal : materials.shirtBlue;
        const book = makeStrokedBox(0.32, 0.34, 0.14, bookMat);
        book.position.set(-1.82, 0.95, 0.0 + b * 0.24);
        gProps.add(book);
      }

      const accountant = makeClerkFigure(materials.shirtTeal);
      accountant.position.set(0.2, 0, 0.62);
      accountant.rotation.y = Math.PI;
      gProps.add(accountant);
      props.add(gProps);
    }

    // =========================================================================
    // 8. 3D WORKFLOW CONDUITS (NORMAL, VOUCHING, TRACING) & ANIMATED PACKETS
    // =========================================================================
    const normalFlowGroup = new THREE.Group();
    const vouchingFlowGroup = new THREE.Group();
    const tracingFlowGroup = new THREE.Group();
    vouchingFlowGroup.visible = false;
    tracingFlowGroup.visible = false;
    flows.add(normalFlowGroup, vouchingFlowGroup, tracingFlowGroup);

    const packets: FlowPacketHandle[] = [];

    const addFlowCurve = (
      points: THREE.Vector3[],
      colorHex: number,
      targetGroup: THREE.Group,
      mode: FlowMode,
      speed: number,
      packetCount: number,
      dashed = false
    ) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 48, 0.055, 8, false));
      const tubeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.35,
          roughness: 0.35,
          metalness: 0.2,
          transparent: dashed,
          opacity: dashed ? 0.85 : 0.92,
        })
      );
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      targetGroup.add(tubeMesh);

      // Arrowhead cone at end of curve
      const endPt = curve.getPointAt(0.98);
      const tangent = curve.getTangentAt(0.98);
      const coneGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.42, 12));
      const cone = new THREE.Mesh(coneGeo, tubeMat);
      cone.position.copy(endPt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      targetGroup.add(cone);

      // Animated document/audit packets traveling along spline
      for (let i = 0; i < packetCount; i++) {
        const pkt = new THREE.Group();
        const card = makeStrokedBox(0.34, 0.14, 0.26, materials.paperWhite, true, false);
        pkt.add(card);
        const ribbonMat = trackMat(
          new THREE.MeshBasicMaterial({ color: colorHex })
        );
        const ribbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.05, 0.1)), ribbonMat);
        ribbon.position.y = 0.075;
        pkt.add(ribbon);

        targetGroup.add(pkt);
        packets.push({
          mesh: pkt,
          curve,
          speed,
          offset: i / packetCount,
          mode,
        });
      }
    };

    // Normal 5-Department Sales Cycle Loop
    addFlowCurve(
      [
        new THREE.Vector3(-5.0, 0.55, -4.0),
        new THREE.Vector3(-2.6, 0.55, -4.0),
        new THREE.Vector3(0.0, 0.55, -3.5),
        new THREE.Vector3(3.2, 0.55, -3.2),
        new THREE.Vector3(5.6, 0.55, -1.6),
        new THREE.Vector3(5.6, 0.55, 2.2),
        new THREE.Vector3(2.8, 0.55, 3.6),
        new THREE.Vector3(0.2, 0.55, 3.6),
        new THREE.Vector3(-3.2, 0.55, 3.6),
        new THREE.Vector3(-5.8, 0.55, 3.6),
      ],
      0x2563eb,
      normalFlowGroup,
      'normal',
      0.085,
      4
    );

    // Vouching (Backward Testing: Akuntansi -> Penagihan -> Gudang, flags missing BL on SJ-1003)
    addFlowCurve(
      [
        new THREE.Vector3(-6.2, 1.35, 3.6),
        new THREE.Vector3(-3.0, 1.65, 3.6),
        new THREE.Vector3(0.2, 1.65, 3.6),
        new THREE.Vector3(3.5, 1.75, 1.4),
        new THREE.Vector3(5.8, 1.45, -1.2),
      ],
      0xdc2626,
      vouchingFlowGroup,
      'vouching',
      0.16,
      3
    );

    // Tracing (Forward Testing: Gudang BL-803 -> Penagihan -> Akuntansi, detects Unbilled Shipment)
    addFlowCurve(
      [
        new THREE.Vector3(5.8, 1.45, -1.8),
        new THREE.Vector3(3.6, 1.75, 1.2),
        new THREE.Vector3(0.2, 1.65, 3.8),
        new THREE.Vector3(-3.0, 1.65, 3.8),
        new THREE.Vector3(-6.2, 1.35, 3.8),
      ],
      0x059669,
      tracingFlowGroup,
      'tracing',
      0.16,
      3
    );

    // =========================================================================
    // 9. FIVE INTERACTIVE ANOMALY BEACONS (⚠ FLAGS)
    // =========================================================================
    ANOMALIES.forEach((anom) => {
      const [mx, my, mz] = anom.markerPosition;
      const beaconGroup = new THREE.Group();
      beaconGroup.position.set(mx, my, mz);

      const baseColor = new THREE.Color(anom.severityColor);
      const coreMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.3,
        })
      );

      // Primary Warning Diamond / Octahedron
      const coreGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.castShadow = true;
      beaconGroup.add(coreMesh);

      const coreEdges = trackGeo(new THREE.EdgesGeometry(coreGeo, 10));
      coreMesh.add(new THREE.LineSegments(coreEdges, materials.inkEdge));

      // Exclamation mark crest inside halo
      const exclamationGroup = new THREE.Group();
      const bar = makeStrokedBox(0.11, 0.34, 0.11, materials.paperWhite, false, false);
      bar.position.y = 0.72;
      const dot = makeStrokedBox(0.11, 0.11, 0.11, materials.paperWhite, false, false);
      dot.position.y = 0.46;
      exclamationGroup.add(bar, dot);
      beaconGroup.add(exclamationGroup);

      // Verified Checkmark Group (shown when AJE/TOC remediated)
      const checkGroup = new THREE.Group();
      checkGroup.visible = false;
      const checkShort = makeStrokedBox(0.12, 0.26, 0.12, materials.paperWhite, false, false);
      checkShort.position.set(-0.1, 0.62, 0);
      checkShort.rotation.z = 0.72;
      const checkLong = makeStrokedBox(0.12, 0.46, 0.12, materials.paperWhite, false, false);
      checkLong.position.set(0.11, 0.7, 0);
      checkLong.rotation.z = -0.68;
      checkGroup.add(checkShort, checkLong);
      beaconGroup.add(checkGroup);

      // Vertical Stem down to floor target ring
      const stemH = my - 0.12;
      const stemGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.03, stemH, 8));
      const stemMat = trackMat(
        new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 0.55 })
      );
      const stemMesh = new THREE.Mesh(stemGeo, stemMat);
      stemMesh.position.y = -stemH / 2 - 0.1;
      beaconGroup.add(stemMesh);

      const ringGeo = trackGeo(new THREE.RingGeometry(0.45, 0.62, 24));
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: baseColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        })
      );
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = -my + 0.08;
      beaconGroup.add(ringMesh);

      // Proxy Hitbox for reliable raycasting
      const hitGeo = trackGeo(new THREE.SphereGeometry(0.72, 10, 10));
      const hitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
      const hitbox = new THREE.Mesh(hitGeo, hitMat);
      hitbox.position.y = 0.2;
      hitbox.layers.set(1);
      hitbox.userData = { kind: 'anomaly', id: anom.id };
      beaconGroup.add(hitbox);
      hitboxes.push(hitbox);

      markers.add(beaconGroup);
      anomalyBeacons.set(anom.id, {
        id: anom.id,
        group: beaconGroup,
        coreMesh,
        ringMesh,
        stemMesh,
        exclamationGroup,
        checkGroup,
        coreMat,
        ringMat,
        baseY: my,
      });
    });

    return {
      root,
      layers: { base, structures, props, flows, markers },
      hitboxes,
      departmentHighlights,
      anomalyBeacons,
      normalFlowGroup,
      vouchingFlowGroup,
      tracingFlowGroup,
      packets,
      forkliftForks: forkliftForksRef,
      conveyorRollers,
      dispose: () => {
        disposableGeometries.forEach((g) => g.dispose());
        disposableMaterials.forEach((m) => m.dispose());
      },
    };
}
