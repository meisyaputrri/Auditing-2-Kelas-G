import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { DioramaMaterials } from './materials';
import { audioSynth } from './audioSynth';

export interface PhysicsCrateItem {
  body: CANNON.Body;
  mesh: THREE.Group;
  hasLanded: boolean;
}

export class WarehousePhysicsWorld {
  public world: CANNON.World;
  public cratesGroup: THREE.Group;
  private items: PhysicsCrateItem[] = [];
  private sharedGeo: THREE.BoxGeometry;
  private sharedEdges: THREE.EdgesGeometry;
  private tapeGeo: THREE.BoxGeometry;
  private maxCrates = 14;
  private crateMat: CANNON.Material;
  private groundMat: CANNON.Material;

  constructor(materials: DioramaMaterials) {
    this.cratesGroup = new THREE.Group();
    this.cratesGroup.name = 'PhysicsCrates';

    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -14.5, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.crateMat = new CANNON.Material('crate');
    this.groundMat = new CANNON.Material('ground');

    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.crateMat, this.groundMat, {
        friction: 0.42,
        restitution: 0.25,
      })
    );
    this.world.addContactMaterial(
      new CANNON.ContactMaterial(this.crateMat, this.crateMat, {
        friction: 0.48,
        restitution: 0.18,
      })
    );

    // 1. Main ground plane at Y = 0.04 (flush with warehouse floor top)
    const groundBody = new CANNON.Body({
      mass: 0,
      material: this.groundMat,
      shape: new CANNON.Plane(),
    });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    groundBody.position.set(0, 0.04, 0);
    this.world.addBody(groundBody);

    // 2. Angled Conveyor Ramp Collider in Warehouse (X: 5.5..8.2, Z: -0.2..1.4)
    const rampBody = new CANNON.Body({
      mass: 0,
      material: this.groundMat,
      shape: new CANNON.Box(new CANNON.Vec3(1.4, 0.1, 0.6)),
    });
    rampBody.position.set(6.5, 0.65, 0.7);
    rampBody.quaternion.setFromEuler(0, 0, -0.22);
    this.world.addBody(rampBody);

    // 3. Dock Bumper walls to keep crates cleanly in the loading zone
    const addWall = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => {
      const b = new CANNON.Body({
        mass: 0,
        material: this.groundMat,
        shape: new CANNON.Box(new CANNON.Vec3(hx, hy, hz)),
      });
      b.position.set(x, y, z);
      this.world.addBody(b);
    };
    addWall(10.6, 0.6, 1.5, 0.2, 0.8, 3.8);
    addWall(4.8, 0.6, 1.5, 0.15, 0.8, 2.8);

    // Shared geometries for pooled dynamic crates
    this.sharedGeo = new THREE.BoxGeometry(0.46, 0.42, 0.46);
    this.sharedEdges = new THREE.EdgesGeometry(this.sharedGeo, 15);
    this.tapeGeo = new THREE.BoxGeometry(0.47, 0.05, 0.14);

    // Seed 4 initial crates settled on the dock pallet
    for (let i = 0; i < 4; i++) {
      this.spawnCrate(
        7.35 + (i % 2) * 0.52,
        0.3 + Math.floor(i / 2) * 0.45,
        1.15 + (i % 2) * 0.25,
        materials,
        false
      );
    }
  }

  public spawnCrate(
    x: number,
    y: number,
    z: number,
    materials: DioramaMaterials,
    withImpulse = true
  ): void {
    // Recycle oldest dynamic crate if pool is full
    if (this.items.length >= this.maxCrates) {
      const oldest = this.items.shift()!;
      this.world.removeBody(oldest.body);
      this.cratesGroup.remove(oldest.mesh);
    }

    const body = new CANNON.Body({
      mass: 2.2,
      material: this.crateMat,
      shape: new CANNON.Box(new CANNON.Vec3(0.23, 0.21, 0.23)),
      linearDamping: 0.2,
      angularDamping: 0.35,
    });
    body.position.set(x, y, z);
    if (withImpulse) {
      body.velocity.set(0.9 + Math.random() * 0.5, -0.4, 0.5 + Math.random() * 0.4);
      body.angularVelocity.set(
        (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 2.5
      );
    }

    body.addEventListener('collide', () => {
      const item = this.items.find((it) => it.body === body);
      if (item && !item.hasLanded && withImpulse) {
        item.hasLanded = true;
        audioSynth.playCrateDrop();
      }
    });

    // Composite 3-part stroked-toon crate mesh
    const group = new THREE.Group();
    const boxMesh = new THREE.Mesh(this.sharedGeo, materials.crateCardboard);
    boxMesh.castShadow = true;
    boxMesh.receiveShadow = true;
    group.add(boxMesh);

    const tapeMesh = new THREE.Mesh(this.tapeGeo, materials.paperWhite);
    tapeMesh.position.y = 0.195;
    group.add(tapeMesh);

    const outline = new THREE.LineSegments(this.sharedEdges, materials.inkEdge);
    group.add(outline);

    group.position.set(x, y, z);
    this.world.addBody(body);
    this.cratesGroup.add(group);

    this.items.push({ body, mesh: group, hasLanded: !withImpulse });
  }

  public spawnShipmentBatch(materials: DioramaMaterials): void {
    for (let i = 0; i < 3; i++) {
      this.spawnCrate(
        5.55 + (i % 2) * 0.36,
        1.55 + i * 0.48,
        0.55 + (i - 1) * 0.22,
        materials,
        true
      );
    }
  }

  public pulseCrates(): void {
    this.items.forEach((item, idx) => {
      item.body.wakeUp();
      item.body.applyImpulse(
        new CANNON.Vec3(0, 3.2 + (idx % 3) * 0.6, 0),
        new CANNON.Vec3(0, 0, 0)
      );
    });
  }

  public step(dt: number): void {
    const clamped = Math.min(dt, 0.05);
    this.world.step(1 / 60, clamped, 3);

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      item.mesh.position.set(
        item.body.position.x,
        item.body.position.y,
        item.body.position.z
      );
      item.mesh.quaternion.set(
        item.body.quaternion.x,
        item.body.quaternion.y,
        item.body.quaternion.z,
        item.body.quaternion.w
      );
    }
  }

  public dispose(): void {
    this.sharedGeo.dispose();
    this.sharedEdges.dispose();
    this.tapeGeo.dispose();
    this.items.forEach((item) => this.world.removeBody(item.body));
    this.items = [];
  }
}
