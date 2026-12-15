import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getThemeById, TankAccessoryId, ThemeId, WorldTheme } from '../data/themes';

export interface TargetChoiceData {
  value: number;
  label?: string;
  disabled?: boolean;
}

interface TargetMeshEntry {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  value: number;
  label: string;
  keepActiveOnMiss: boolean;
  disabled: boolean;
  wobbleTime: number;
  popScale: number;
  destroyed: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  initialScale: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  arcHeight: number;
  progress: number;
  duration: number;
  trailTimer: number;
  isRebound: boolean;
  onImpact?: () => void;
}

export interface TankSceneCallbacks {
  onTargetClick?: (index: number, value: number) => void;
  onTargetHover?: (index: number | null) => void;
}

export class TankScene3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private rafId = 0;

  private theme: WorldTheme;
  private accessory: TankAccessoryId = 'none';
  private callbacks: TankSceneCallbacks;

  // Scene groups
  private envGroup = new THREE.Group();
  private tankGroup = new THREE.Group();
  private turretGroup = new THREE.Group();
  private cannonGroup = new THREE.Group();
  private accessoryGroup = new THREE.Group();
  private targetsGroup = new THREE.Group();
  private effectsGroup = new THREE.Group();
  private aimDotsGroup = new THREE.Group();

  // Animated environment objects
  private floatingDecor: Array<{ obj: THREE.Object3D; baseY: number; speed: number; phase: number; spin?: number }> = [];
  private targetEntries: TargetMeshEntry[] = [];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private projectiles: ActiveProjectile[] = [];
  private aimDots: THREE.Mesh[] = [];

  // Tank animation state
  private desiredTurretYaw = 0;
  private currentTurretYaw = 0;
  private cannonRecoil = 0;
  private tankHopTime = 0;
  private eyes = new THREE.Group();
  private preview = true;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private previewStars = new THREE.Group();
  private cameraShake = 0;
  private hoveredIndex: number | null = null;
  private aimedIndex: number | null = null;
  private isFiring = false;
  private victoryMode = false;
  private fireworkTimer = 0;

  // Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private baseCameraPos = new THREE.Vector3(0, 6.2, 11.4);
  private pointerParallax = new THREE.Vector2(0, 0);

  // Shared geometries for particles
  private particleGeos: {
    box: THREE.BoxGeometry;
    sphere: THREE.SphereGeometry;
    octa: THREE.OctahedronGeometry;
    coin: THREE.CylinderGeometry;
  };

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialThemeId: ThemeId,
    initialAccessory: TankAccessoryId,
    callbacks: TankSceneCallbacks = {}
  ) {
    this.container = container;
    this.theme = getThemeById(initialThemeId);
    this.accessory = initialAccessory;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    this.camera.position.copy(this.baseCameraPos);
    this.camera.lookAt(0, 1.8, -2.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.particleGeos = {
      box: new THREE.BoxGeometry(0.28, 0.28, 0.28),
      sphere: new THREE.SphereGeometry(0.18, 10, 10),
      octa: new THREE.OctahedronGeometry(0.22, 0),
      coin: new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12),
    };

    this.setupLighting();

    this.scene.add(this.envGroup);
    this.scene.add(this.tankGroup);
    this.scene.add(this.previewStars);
    this.buildStars();
    this.scene.add(this.targetsGroup);
    this.scene.add(this.aimDotsGroup);
    this.scene.add(this.effectsGroup);

    this.buildAimDots();
    this.buildEnvironment();
    this.buildTank();

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.handleResize();
    this.clock.start();
    this.animate();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xffffff, 0xb7d2ef, 1.65);
    hemi.position.set(0, 20, 0);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xfff7dc, 2.25);
    dir.position.set(8, 16, 10);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 45;
    dir.shadow.camera.left = -14;
    dir.shadow.camera.right = 14;
    dir.shadow.camera.top = 14;
    dir.shadow.camera.bottom = -14;
    dir.shadow.bias = -0.0005;
    this.scene.add(dir);

    const rim = new THREE.DirectionalLight(0xadf7ff, 1.65);
    rim.position.set(-9, 8, -10);
    this.scene.add(rim);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          if (
            node.geometry &&
            node.geometry !== this.particleGeos.box &&
            node.geometry !== this.particleGeos.sphere &&
            node.geometry !== this.particleGeos.octa &&
            node.geometry !== this.particleGeos.coin
          ) {
            node.geometry.dispose();
          }
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach((m) => {
            if (m) {
              const std = m as THREE.MeshStandardMaterial;
              if (std.map) std.map.dispose();
              m.dispose();
            }
          });
        }
      });
    }
  }

  private createGroundTexture(theme: WorldTheme): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const baseHex = `#${theme.groundColor.toString(16).padStart(6, '0')}`;
    const accentHex = `#${theme.groundAccent.toString(16).padStart(6, '0')}`;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    if (theme.id === 'bloques') {
      const tile = 64;
      for (let y = 0; y < 512; y += tile) {
        for (let x = 0; x < 512; x += tile) {
          ctx.fillStyle = (x / tile + y / tile) % 2 === 0 ? baseHex : accentHex;
          ctx.fillRect(x, y, tile, tile);
          ctx.strokeStyle = 'rgba(0,0,0,0.08)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, tile, tile);
        }
      }
    } else if (theme.id === 'galaxia') {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
    } else if (theme.id === 'champinon') {
      // Racing grass stripes + central lane hint
      for (let i = 0; i < 512; i += 64) {
        ctx.fillStyle = (i / 64) % 2 === 0 ? baseHex : accentHex;
        ctx.fillRect(0, i, 512, 64);
      }
    } else if (theme.id === 'rayo') {
      // Stadium concentric rings
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(256, 256, 180, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.lineTo(512, 256);
      ctx.stroke();
    } else if (theme.id === 'arrecife') {
      // Sand ripples
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.25;
      for (let y = 24; y < 512; y += 48) {
        ctx.beginPath();
        for (let x = 0; x <= 512; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * 0.04) * 8);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      // Parque soft grass patches
      ctx.fillStyle = accentHex;
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 40; i++) {
        const x = (i * 97) % 512;
        const y = (i * 137) % 512;
        ctx.beginPath();
        ctx.arc(x, y, 22 + (i % 15), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 6);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private buildStars(): void {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5;
      const radius = i % 2 ? 0.17 : 0.33;
      const x = radius * Math.sin(angle);
      const y = radius * Math.cos(angle);
      if (i === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    star.closePath();
    const geometry = new THREE.ExtrudeGeometry(star, {
      depth: 0.09, bevelThickness: 0.045, bevelSize: 0.038, bevelSegments: 3,
    });
    const gold = new THREE.MeshStandardMaterial({
      color: 0xffca10, emissive: 0xff8900, emissiveIntensity: 0.36, roughness: 0.31,
    });
    [[-2.2, 1.9, 4.1], [2.4, 1.1, 4.4], [-1.6, 2.5, 3.5]].forEach(([x,y,z], i) => {
      const mesh = new THREE.Mesh(geometry, gold);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(i === 2 ? 0.53 : 1);
      mesh.rotation.z = i === 1 ? -0.3 : 0.28;
      this.previewStars.add(mesh);
    });
  }

  private buildEnvironment(): void {
    this.clearGroup(this.envGroup);
    this.floatingDecor = [];

    this.scene.fog = new THREE.FogExp2(this.theme.fogColor, this.theme.id === 'galaxia' ? 0.018 : 0.014);

    // Arena ground plane
    const groundTex = this.createGroundTexture(this.theme);
    const groundGeo = new THREE.CircleGeometry(36, 48);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: this.theme.id === 'galaxia' ? 0.4 : 0.85,
      metalness: this.theme.id === 'galaxia' ? 0.3 : 0.05,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.envGroup.add(ground);

    // Tank pad platform under the tank
    const padGeo = new THREE.CylinderGeometry(2.6, 2.9, 0.25, 24);
    const padMat = new THREE.MeshStandardMaterial({
      color: this.theme.tankSecondary,
      roughness: 0.5,
      metalness: 0.15,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(0, 0.12, 4.2);
    pad.receiveShadow = true;
    this.envGroup.add(pad);
    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(2.42, 0.065, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0xffdb4d, emissive: 0xf6a508, emissiveIntensity: 0.36 })
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0, 0.255, 4.2);
    this.envGroup.add(trim);

    // Theme-specific scenic props around the arena
    if (this.theme.id === 'bloques') {
      // Layer the horizon with soft, faceted hills and patches of wildflowers.
      for (let i = 0; i < 13; i++) {
        const hill = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1, 1),
          new THREE.MeshStandardMaterial({ color: i % 2 ? 0x369c86 : 0x76bd52, flatShading: true })
        );
        hill.scale.set(6, 3 + (i*7)%5, 6);
        hill.position.set((i - 6)*4, -0.8, -20 + (i % 3)*2);
        this.envGroup.add(hill);
      }
      const petals = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.13), new THREE.MeshStandardMaterial(), 110
      );
      for (let i = 0; i < 110; i++) {
        const x = (i % 2 ? -1 : 1) * (2.9 + (i * 3.19) % 8);
        const z = 6 - (i * 5.02) % 13;
        petals.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.11, z));
        petals.setColorAt(i, new THREE.Color([0xffdb22, 0xff7974, 0xfffdee][i%3]));
      }
      this.envGroup.add(petals);
      // Voxel trees and clouds
      const treePositions = [
        [-9, 0, -9],
        [-12, 0, -3],
        [9.5, 0, -8.5],
        [12, 0, -2],
        [-6, 0, -14],
        [6, 0, -14],
      ];
      treePositions.forEach(([x, y, z], i) => {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 2.6, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
        );
        trunk.position.y = 1.3;
        trunk.castShadow = true;
        tree.add(trunk);

        const leaves = new THREE.Mesh(
          new RoundedBoxGeometry(2.6, 2.2, 2.6, 2, 0.2),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.85 })
        );
        leaves.position.y = 3.2;
        leaves.castShadow = true;
        tree.add(leaves);
        const top = new THREE.Mesh(new RoundedBoxGeometry(1.75, 1.4, 1.75, 2, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x7ad839 }));
        top.position.set(0.2, 4.45, 0);
        tree.add(top);

        tree.position.set(x, y, z);
        this.envGroup.add(tree);
      });

      // Pixel clouds
      for (let i = 0; i < 6; i++) {
        const cloud = new THREE.Mesh(
          new RoundedBoxGeometry(3.8 + (i % 2) * 1.4, 0.8, 2.0, 3, 0.4),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
        );
        const puff = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.45, 1.8, 3, 0.6), cloud.material);
        puff.position.set(-0.2, 0.44, 0);
        cloud.add(puff);
        const y = 7.5 + (i % 3) * 1.2;
        cloud.position.set(-14 + i * 5.6, y, -16 - (i % 2) * 4);
        this.envGroup.add(cloud);
        this.floatingDecor.push({ obj: cloud, baseY: y, speed: 0.7, phase: i * 1.1 });
      }
    } else if (this.theme.id === 'champinon') {
      // Green pipes + playful hills + floating coins in background
      const pipeCoords = [
        [-8.5, -8],
        [8.5, -8],
        [-11.5, -2],
        [11.5, -2],
      ];
      pipeCoords.forEach(([x, z], idx) => {
        const pipe = new THREE.Group();
        const h = idx < 2 ? 3.2 : 2.2;
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.9, 0.9, h, 20),
          new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35, metalness: 0.1 })
        );
        body.position.y = h / 2;
        body.castShadow = true;
        pipe.add(body);

        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(1.12, 1.12, 0.55, 20),
          new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.3, metalness: 0.1 })
        );
        rim.position.y = h + 0.15;
        rim.castShadow = true;
        pipe.add(rim);

        pipe.position.set(x, 0, z);
        this.envGroup.add(pipe);
      });

      // Rolling hills in far background
      [-9, 0, 9].forEach((x, idx) => {
        const hill = new THREE.Mesh(
          new THREE.SphereGeometry(4.5 + (idx === 1 ? 1.5 : 0), 20, 16, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshStandardMaterial({ color: idx === 1 ? 0x15803d : 0x16a34a, roughness: 0.85 })
        );
        hill.position.set(x, 0, -17);
        this.envGroup.add(hill);
      });
    } else if (this.theme.id === 'rayo') {
      // Stadium energy pillars with floating crystals
      const pillarCoords = [
        [-9.5, -7.5],
        [9.5, -7.5],
        [-11, -1.5],
        [11, -1.5],
        [0, -13],
      ];
      pillarCoords.forEach(([x, z], i) => {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.75, 4.2, 8),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.3 })
        );
        pillar.position.set(x, 2.1, z);
        pillar.castShadow = true;
        this.envGroup.add(pillar);

        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.85, 0),
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? 0xfacc15 : 0xef4444,
            emissive: i % 2 === 0 ? 0xca8a04 : 0x991b1b,
            emissiveIntensity: 0.45,
            roughness: 0.2,
          })
        );
        crystal.position.set(x, 5.2, z);
        this.envGroup.add(crystal);
        this.floatingDecor.push({ obj: crystal, baseY: 5.2, speed: 1.5, phase: i, spin: 1.4 });
      });
    } else if (this.theme.id === 'parque') {
      // Cozy pastel trees and floating colorful balloons
      const treeSpots = [
        [-10, -8],
        [10, -8],
        [-12, -1],
        [12, -1],
      ];
      treeSpots.forEach(([x, z]) => {
        const group = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.5, 2.6, 12),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.9 })
        );
        trunk.position.y = 1.3;
        trunk.castShadow = true;
        group.add(trunk);

        const crown = new THREE.Mesh(
          new THREE.SphereGeometry(1.9, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.85 })
        );
        crown.position.y = 3.4;
        crown.castShadow = true;
        group.add(crown);

        group.position.set(x, 0, z);
        this.envGroup.add(group);
      });

      const balloonColors = [0xfb7185, 0x60a5fa, 0xfacc15, 0xc084fc, 0x34d399];
      for (let i = 0; i < 7; i++) {
        const balloon = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 16, 16),
          new THREE.MeshStandardMaterial({
            color: balloonColors[i % balloonColors.length],
            roughness: 0.25,
            metalness: 0.05,
          })
        );
        const y = 4.6 + (i % 3) * 1.4;
        balloon.position.set(-12 + i * 4, y, -12 - (i % 2) * 3);
        balloon.scale.set(1, 1.18, 1);
        this.envGroup.add(balloon);
        this.floatingDecor.push({ obj: balloon, baseY: y, speed: 1.1, phase: i * 0.9 });
      }
    } else if (this.theme.id === 'galaxia') {
      // Starfield, glowing golden turbo rings, and a cosmic planet
      const starGeo = new THREE.BufferGeometry();
      const starCount = 260;
      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 65;
        positions[i * 3 + 1] = 2 + Math.random() * 24;
        positions[i * 3 + 2] = -6 - Math.random() * 35;
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const stars = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9 })
      );
      this.envGroup.add(stars);

      // Spinning golden rings
      [-8, 0, 8].forEach((x, idx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.15, 0.18, 12, 24),
          new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: 0xd97706,
            emissiveIntensity: 0.45,
            metalness: 0.7,
            roughness: 0.2,
          })
        );
        const y = 4.8 + (idx === 1 ? 1.4 : 0);
        ring.position.set(x, y, -12);
        this.envGroup.add(ring);
        this.floatingDecor.push({ obj: ring, baseY: y, speed: 1.2, phase: idx, spin: 1.8 });
      });

      // Ringed planet in upper sky
      const planetGroup = new THREE.Group();
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(2.2, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0x831843, emissiveIntensity: 0.35, roughness: 0.5 })
      );
      planetGroup.add(planet);
      const saturnRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.28, 8, 32),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.5 })
      );
      saturnRing.rotation.x = Math.PI / 2.6;
      planetGroup.add(saturnRing);
      planetGroup.position.set(10, 10, -24);
      this.envGroup.add(planetGroup);
      this.floatingDecor.push({ obj: planetGroup, baseY: 10, speed: 0.4, phase: 0, spin: 0.25 });
    } else if (this.theme.id === 'arrecife') {
      // Colorful corals and floating translucent bubbles
      const coralColors = [0xf472b6, 0xfb923c, 0xa78bfa, 0x34d399];
      const coralSpots = [
        [-9, -8],
        [-11.5, -2.5],
        [9.5, -8.5],
        [11.5, -2],
        [-4.5, -13],
        [5, -13],
      ];
      coralSpots.forEach(([x, z], i) => {
        const coral = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({
          color: coralColors[i % coralColors.length],
          roughness: 0.6,
        });
        for (let b = 0; b < 3; b++) {
          const branch = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.5 + b * 0.45, 6, 12), mat);
          branch.position.set((b - 1) * 0.55, 1.1, 0);
          branch.rotation.z = (b - 1) * 0.28;
          coral.add(branch);
        }
        coral.position.set(x, 0, z);
        this.envGroup.add(coral);
      });

      for (let i = 0; i < 14; i++) {
        const bubble = new THREE.Mesh(
          new THREE.SphereGeometry(0.28 + (i % 3) * 0.16, 14, 14),
          new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.55,
            roughness: 0.05,
            metalness: 0.1,
          })
        );
        const y = 2 + (i % 5) * 1.6;
        bubble.position.set(-12 + i * 1.9, y, -7 - (i % 4) * 3);
        this.envGroup.add(bubble);
        this.floatingDecor.push({ obj: bubble, baseY: y, speed: 1.4 + (i % 3) * 0.3, phase: i * 0.7 });
      }
    }
  }

  private buildTank(): void {
    this.clearGroup(this.tankGroup);
    this.turretGroup = new THREE.Group();
    this.cannonGroup = new THREE.Group();
    this.accessoryGroup = new THREE.Group();

    const primaryMat = new THREE.MeshStandardMaterial({
      color: this.theme.tankPrimary,
      roughness: 0.38,
      metalness: 0.12,
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      color: this.theme.tankSecondary,
      roughness: 0.45,
      metalness: 0.15,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: this.theme.tankAccent,
      emissive: this.theme.tankAccent,
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.2,
    });
    const wheelMat = new THREE.MeshStandardMaterial({
      color: this.theme.tankWheel,
      roughness: 0.75,
    });

    // Treads left & right
    [-1.25, 1.25].forEach((x) => {
      const tread = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.83, 2.75, 4, 0.32), wheelMat);
      tread.position.set(x, 0.45, 0);
      tread.castShadow = true;
      tread.receiveShadow = true;
      this.tankGroup.add(tread);

      const fender = new THREE.Mesh(new RoundedBoxGeometry(0.77, 0.23, 2.68, 2, 0.105), primaryMat);
      fender.position.set(x, 0.97, 0);
      this.tankGroup.add(fender);
      const light = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.15, 0.12, 2, 0.05), accentMat);
      light.position.set(x, 0.97, 1.34);
      this.tankGroup.add(light);

      // Cute wheel hubs along each tread
      [-0.85, 0, 0.85].forEach((z) => {
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.74, 14), accentMat);
        hub.rotation.z = Math.PI / 2;
        hub.position.set(x, 0.42, z);
        this.tankGroup.add(hub);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.8, 16), wheelMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.copy(hub.position);
        this.tankGroup.add(cap);
      });
    });

    // Main chassis body
    const hull = new THREE.Mesh(new RoundedBoxGeometry(2.26, 1.1, 2.56, 4, 0.29), primaryMat);
    hull.position.set(0, 0.88, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.tankGroup.add(hull);

    // Front bumper / accent stripe
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.28, 0.32), secondaryMat);
    bumper.position.set(0, 0.68, -1.22);
    bumper.castShadow = true;
    this.tankGroup.add(bumper);

    // The pilot blinks as a single group, including the highlights.
    this.eyes = new THREE.Group();
    this.eyes.position.set(0, 1.02, 1.27);
    this.tankGroup.add(this.eyes);
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.23 });
    const ink = new THREE.MeshStandardMaterial({ color: 0x071633, roughness: 0.28 });
    for (const x of [-0.46, 0.46]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), white);
      eye.scale.set(1, 1.09, 0.65);
      eye.position.x = x;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), ink);
      pupil.position.set(x + 0.028, 0.025, 0.117);
      pupil.scale.z = 0.58;
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), white);
      shine.position.set(x + 0.08, 0.09, 0.195);
      this.eyes.add(eye, pupil, shine);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 24, Math.PI * 0.82), ink);
    smile.rotation.z = Math.PI * 1.09;
    smile.position.set(0, 0.89, 1.294);
    this.tankGroup.add(smile);

    // Turret base
    this.turretGroup.position.set(0, 1.48, 0);

    const turretBody =
      this.theme.id === 'bloques'
        ? new THREE.Mesh(new RoundedBoxGeometry(1.66, 0.92, 1.56, 4, 0.22), primaryMat)
        : new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.82, 18), primaryMat);
    turretBody.castShadow = true;
    this.turretGroup.add(turretBody);

    // Turret hatch ring
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.18, 16), secondaryMat);
    hatch.position.y = 0.44;
    this.turretGroup.add(hatch);

    // Theme-specific adorable turret features
    if (this.theme.id === 'rayo') {
      // Lightning ears
      [-0.52, 0.52].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.85, 6), primaryMat);
        ear.position.set(x, 0.72, 0.1);
        ear.rotation.z = x < 0 ? 0.35 : -0.35;
        this.turretGroup.add(ear);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), wheelMat);
        tip.position.set(x * 1.22, 1.08, 0.1);
        tip.rotation.z = x < 0 ? 0.35 : -0.35;
        this.turretGroup.add(tip);
      });
    } else if (this.theme.id === 'parque') {
      // Cute puppy ears
      [-0.65, 0.65].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.45, 6, 10), secondaryMat);
        ear.position.set(x, 0.55, 0.15);
        ear.rotation.z = x < 0 ? 0.4 : -0.4;
        this.turretGroup.add(ear);
      });
    } else if (this.theme.id === 'galaxia') {
      // Cyber side thrusters
      [-0.95, 0.95].forEach((x) => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.9), accentMat);
        wing.position.set(x, 0.05, 0.15);
        this.turretGroup.add(wing);
      });
    } else if (this.theme.id === 'arrecife') {
      // Submarine periscope
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.75, 10), secondaryMat);
      pipe.position.set(0.38, 0.75, 0.2);
      this.turretGroup.add(pipe);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.34), accentMat);
      lens.position.set(0.38, 1.08, 0.08);
      this.turretGroup.add(lens);
    } else if (this.theme.id === 'champinon') {
      // Racing twin exhaust pipes
      [-0.5, 0.5].forEach((x) => {
        const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.65, 10), accentMat);
        exhaust.position.set(x, 0.15, 0.85);
        exhaust.rotation.x = 0.65;
        this.turretGroup.add(exhaust);
      });
    }

    // Cannon barrel group (for smooth recoil)
    this.cannonGroup.position.set(0, 0.06, -0.75);
    const barrelGeo =
      this.theme.id === 'bloques'
        ? new THREE.BoxGeometry(0.34, 0.34, 1.75)
        : new THREE.CylinderGeometry(0.17, 0.22, 1.75, 16);
    const barrel = new THREE.Mesh(barrelGeo, secondaryMat);
    if (this.theme.id !== 'bloques') {
      barrel.rotation.x = Math.PI / 2;
    }
    barrel.position.set(0, 0, -0.82);
    barrel.castShadow = true;
    this.cannonGroup.add(barrel);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 16), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0, -1.68);
    this.cannonGroup.add(muzzle);

    this.turretGroup.add(this.cannonGroup);

    // Attach unlockable accessory on top of turret hatch
    this.accessoryGroup.position.set(0, 0.58, 0);
    this.buildAccessoryMesh();
    this.turretGroup.add(this.accessoryGroup);

    this.tankGroup.add(this.turretGroup);
    this.tankGroup.position.set(0, 0.25, 4.2);
  }

  private buildAccessoryMesh(): void {
    this.clearGroup(this.accessoryGroup);
    if (this.accessory === 'none') return;

    if (this.accessory === 'flag') {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })
      );
      pole.position.set(-0.22, 0.55, 0.2);
      this.accessoryGroup.add(pole);

      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.36, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.25 })
      );
      banner.position.set(0.08, 0.92, 0.2);
      this.accessoryGroup.add(banner);
    } else if (this.accessory === 'star') {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xd97706,
          emissiveIntensity: 0.4,
          metalness: 0.4,
          roughness: 0.2,
        })
      );
      star.position.y = 0.5;
      this.accessoryGroup.add(star);
    } else if (this.accessory === 'crown') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xb45309,
        emissiveIntensity: 0.3,
        metalness: 0.65,
        roughness: 0.2,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.28, 12), goldMat);
      base.position.y = 0.18;
      this.accessoryGroup.add(base);
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), goldMat);
        spike.position.set(Math.cos(angle) * 0.28, 0.42, Math.sin(angle) * 0.28);
        this.accessoryGroup.add(spike);
      }
    } else if (this.accessory === 'antenna') {
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.06, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 })
      );
      stem.position.y = 0.45;
      this.accessoryGroup.add(stem);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.85 })
      );
      orb.position.y = 0.96;
      this.accessoryGroup.add(orb);
    } else if (this.accessory === 'halo') {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.08, 12, 28),
        new THREE.MeshStandardMaterial({
          color: 0xfde047,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.75,
        })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.72;
      this.accessoryGroup.add(halo);
    }
  }

  private buildAimDots(): void {
    this.clearGroup(this.aimDotsGroup);
    this.aimDots = [];
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (let i = 0; i < 10; i++) {
      const dotMat = new THREE.MeshStandardMaterial({
        color: this.theme.projectileColor,
        emissive: this.theme.projectileColor,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.85 - i * 0.05,
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.visible = false;
      this.aimDotsGroup.add(dot);
      this.aimDots.push(dot);
    }
  }

  private createNumberTexture(text: string, theme: WorldTheme, disabled = false): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Rounded background card
    ctx.clearRect(0, 0, 256, 256);
    const r = 42;
    ctx.beginPath();
    ctx.moveTo(16 + r, 16);
    ctx.lineTo(240 - r, 16);
    ctx.quadraticCurveTo(240, 16, 240, 16 + r);
    ctx.lineTo(240, 240 - r);
    ctx.quadraticCurveTo(240, 240, 240 - r, 240);
    ctx.lineTo(16 + r, 240);
    ctx.quadraticCurveTo(16, 240, 16, 240 - r);
    ctx.lineTo(16, 16 + r);
    ctx.quadraticCurveTo(16, 16, 16 + r, 16);
    ctx.closePath();

    ctx.fillStyle = disabled ? '#cbd5e1' : theme.targetTextBg;
    ctx.fill();

    ctx.lineWidth = 14;
    ctx.strokeStyle = disabled ? '#94a3b8' : theme.targetBorderColor;
    ctx.stroke();

    // Subtle corner dots
    if (!disabled) {
      ctx.fillStyle = theme.targetBorderColor;
      [
        [44, 44],
        [212, 44],
        [44, 212],
        [212, 212],
      ].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Crisp high-contrast number
    ctx.fillStyle = disabled ? '#64748b' : theme.targetTextColor;
    ctx.font = `700 ${text.length >= 3 ? '104px' : '124px'} "Fredoka", "Nunito", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 134);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = getThemeById(themeId);
    this.buildEnvironment();
    this.buildTank();
    this.buildAimDots();
    // Re-render current targets with new theme aesthetic
    if (this.targetEntries.length > 0) {
      const currentData = this.targetEntries.map((t) => ({
        value: t.value,
        label: t.label,
        disabled: t.disabled,
      }));
      this.setTargets(currentData);
    }
  }

  public setAccessory(accessory: TankAccessoryId): void {
    this.accessory = accessory;
    this.buildAccessoryMesh();
  }

  public setTargets(choices: TargetChoiceData[]): void {
    if (this.isFiring) {
      this.clearGroup(this.effectsGroup);
      this.projectiles = [];
      this.particles = [];
      this.shockwaves = [];
      this.isFiring = false;
    }
    this.desiredTurretYaw = this.currentTurretYaw = 0;
    this.clearGroup(this.targetsGroup);
    this.targetEntries = [];
    this.hoveredIndex = null;
    this.aimedIndex = null;
    this.victoryMode = false;
    this.hideAimDots();

    const count = choices.length;
    this.preview = count === 0;
    this.previewStars.visible = this.preview;
    const spreadX = count === 1 ? 0 : count === 3 ? 3.55 : 2.85;

    choices.forEach((choice, idx) => {
      const tGroup = new THREE.Group();
      const offsetIndex = idx - (count - 1) / 2;
      const x = offsetIndex * spreadX;
      // Gentle semicircle arc facing the tank
      const z = -3.4 - Math.abs(offsetIndex) * 0.55;
      const y = count === 1 ? 3.2 : 2.95 + (idx % 2 === 0 ? 0.18 : -0.1);

      // Themed 3D target backing shape
      let backingGeo: THREE.BufferGeometry;
      if (this.theme.id === 'bloques' || this.theme.id === 'champinon') {
        backingGeo = new RoundedBoxGeometry(1.96, 1.96, 1.35, 3, 0.18);
      } else if (this.theme.id === 'galaxia') {
        backingGeo = new THREE.OctahedronGeometry(1.22, 0);
      } else {
        backingGeo = new THREE.SphereGeometry(1.12, 20, 20);
      }

      const backingMat = new THREE.MeshStandardMaterial({
        color: choice.disabled ? 0x94a3b8 : idx % 2 === 0 ? this.theme.targetPrimary : this.theme.targetSecondary,
        roughness: 0.3,
        metalness: this.theme.id === 'galaxia' ? 0.45 : 0.1,
        transparent: choice.disabled ? true : false,
        opacity: choice.disabled ? 0.55 : 1,
      });

      const hitMesh = new THREE.Mesh(backingGeo, backingMat);
      hitMesh.castShadow = true;
      hitMesh.userData = { targetIndex: idx };
      tGroup.add(hitMesh);

      // Crisp front number badge facing the player
      const labelText = choice.label ?? String(choice.value);
      const numTex = this.createNumberTexture(labelText, this.theme, choice.disabled);
      const badgeGeo = new THREE.PlaneGeometry(1.62, 1.62);
      const badgeMat = new THREE.MeshBasicMaterial({
        map: numTex,
        fog: false,
        toneMapped: false,
        transparent: true,
      });
      const badge = new THREE.Mesh(badgeGeo, badgeMat);
      badge.position.set(0, 0, this.theme.id === 'bloques' || this.theme.id === 'champinon' ? 0.72 : 1.16);
      badge.userData = { targetIndex: idx };
      tGroup.add(badge);

      // Selection / aim halo ring around target
      const ringGeo = new THREE.TorusGeometry(1.42, 0.08, 10, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.z = 0.2;
      tGroup.add(ringMesh);

      // Little balloon string for Parque theme
      if (this.theme.id === 'parque') {
        const stringMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        stringMesh.position.y = -1.65;
        tGroup.add(stringMesh);
      }

      tGroup.position.set(x, y, z);
      tGroup.scale.set(0.01, 0.01, 0.01); // Pop-in animation!
      this.targetsGroup.add(tGroup);

      this.targetEntries.push({
        group: tGroup,
        hitMesh,
        ringMesh,
        basePos: new THREE.Vector3(x, y, z),
        value: choice.value,
        label: labelText,
        keepActiveOnMiss: count === 1,
        disabled: Boolean(choice.disabled),
        wobbleTime: 0,
        popScale: 0.01,
        destroyed: false,
      });
    });
    this.handleResize();
  }

  public aimAtTarget(index: number | null): void {
    this.aimedIndex = index;
    if (index === null || !this.targetEntries[index] || this.targetEntries[index].destroyed) {
      this.desiredTurretYaw = 0;
      this.hideAimDots();
      return;
    }
    const targetPos = this.targetEntries[index].group.position;
    const dx = targetPos.x - this.tankGroup.position.x;
    const dz = targetPos.z - this.tankGroup.position.z;
    // Barrel points along -Z when yaw = 0
    this.desiredTurretYaw = Math.atan2(-dx, -dz);
    this.updateAimDots(targetPos);
  }

  private hideAimDots(): void {
    this.aimDots.forEach((d) => (d.visible = false));
  }

  private updateAimDots(targetPos: THREE.Vector3): void {
    const start = this.getMuzzleWorldPosition();
    const arcHeight = 2.0;
    this.aimDots.forEach((dot, i) => {
      const t = (i + 1) / (this.aimDots.length + 1);
      const pos = new THREE.Vector3().lerpVectors(start, targetPos, t);
      pos.y += Math.sin(t * Math.PI) * arcHeight;
      dot.position.copy(pos);
      dot.visible = true;
    });
  }

  private getMuzzleWorldPosition(): THREE.Vector3 {
    const localMuzzle = new THREE.Vector3(0, 0.1, -2.45);
    localMuzzle.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.currentTurretYaw);
    return new THREE.Vector3(
      this.tankGroup.position.x + localMuzzle.x,
      this.tankGroup.position.y + 1.54 + localMuzzle.y,
      this.tankGroup.position.z + localMuzzle.z
    );
  }

  public fireAtTarget(index: number, isCorrect: boolean, onComplete: () => void): void {
    const entry = this.targetEntries[index];
    if (!entry) {
      onComplete();
      return;
    }

    if (this.reduced.matches) {
      if (isCorrect) {
        entry.destroyed = true;
        entry.group.visible = false;
      }
      else if (!entry.keepActiveOnMiss) {
        entry.disabled = true;
        this.dimTargetEntry(entry);
      }
      onComplete();
      return;
    }
    this.isFiring = true;
    this.aimAtTarget(index);
    // Snap turret a bit faster toward target before launch
    const targetPos = entry.group.position.clone();
    const dx = targetPos.x - this.tankGroup.position.x;
    const dz = targetPos.z - this.tankGroup.position.z;
    this.desiredTurretYaw = Math.atan2(-dx, -dz);
    this.currentTurretYaw = THREE.MathUtils.lerp(this.currentTurretYaw, this.desiredTurretYaw, 0.65);
    this.turretGroup.rotation.y = this.currentTurretYaw;

    // Trigger barrel recoil + muzzle flash particles
    this.cannonRecoil = 1.0;
    const startPos = this.getMuzzleWorldPosition();
    this.spawnBurst(startPos, 8, 2.2, 0.35);

    const projGeo =
      this.theme.id === 'bloques'
        ? new THREE.BoxGeometry(0.45, 0.45, 0.45)
        : new THREE.SphereGeometry(0.32, 16, 16);
    const projMat = new THREE.MeshStandardMaterial({
      color: this.theme.projectileColor,
      emissive: this.theme.projectileColor,
      emissiveIntensity: 0.75,
      roughness: 0.15,
    });
    const projMesh = new THREE.Mesh(projGeo, projMat);
    projMesh.position.copy(startPos);
    this.effectsGroup.add(projMesh);

    this.projectiles.push({
      mesh: projMesh,
      start: startPos,
      end: targetPos,
      arcHeight: 2.1,
      progress: 0,
      duration: 0.34,
      trailTimer: 0,
      isRebound: false,
      onImpact: () => {
        if (isCorrect) {
          entry.destroyed = true;
          entry.group.visible = false;
          this.spawnBurst(targetPos, 38, 6.2, 0.95);
          this.spawnShockwave(targetPos);
          this.cameraShake = 0.28;
          this.tankHopTime = 1.0;
          this.hideAimDots();
          this.isFiring = false;
          onComplete();
        } else {
          // Comical harmless bounce off the wrong target!
          entry.wobbleTime = 1.0;
          if (!entry.keepActiveOnMiss) {
            entry.disabled = true;
            this.dimTargetEntry(entry);
          }
          this.spawnBurst(targetPos, 10, 3.0, 0.45);
          this.spawnReboundProjectile(targetPos, () => {
            this.isFiring = false;
            onComplete();
          });
        }
      },
    });
  }

  private dimTargetEntry(entry: TargetMeshEntry): void {
    const mat = entry.hitMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(0x94a3b8);
    mat.transparent = true;
    mat.opacity = 0.52;

    // Update badge texture to muted state
    entry.group.children.forEach((child) => {
      if (child instanceof THREE.Mesh && child !== entry.hitMesh && child !== entry.ringMesh) {
        const badgeMat = child.material as THREE.MeshBasicMaterial;
        if (badgeMat.map) {
          badgeMat.map.dispose();
          badgeMat.map = this.createNumberTexture(entry.label, this.theme, true);
          badgeMat.needsUpdate = true;
        }
      }
    });
  }

  private spawnReboundProjectile(fromPos: THREE.Vector3, onDone: () => void): void {
    const projMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        emissive: 0xf97316,
        emissiveIntensity: 0.5,
      })
    );
    projMesh.position.copy(fromPos);
    this.effectsGroup.add(projMesh);

    const side = fromPos.x >= 0 ? 1 : -1;
    const bounceEnd = new THREE.Vector3(fromPos.x + side * 2.2, 0.4, fromPos.z + 2.5);

    this.projectiles.push({
      mesh: projMesh,
      start: fromPos.clone(),
      end: bounceEnd,
      arcHeight: 2.3,
      progress: 0,
      duration: 0.38,
      trailTimer: 0,
      isRebound: true,
      onImpact: () => {
        this.spawnBurst(bounceEnd, 6, 1.8, 0.35);
        onDone();
      },
    });
  }

  private spawnShockwave(pos: THREE.Vector3): void {
    const ringGeo = new THREE.RingGeometry(0.3, 0.65, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.copy(pos);
    mesh.lookAt(this.camera.position);
    this.effectsGroup.add(mesh);
    this.shockwaves.push({ mesh, life: 0, maxLife: 0.45 });
  }

  private spawnBurst(origin: THREE.Vector3, count: number, speed: number, maxLife: number): void {
    const palette = this.theme.particleColors;
    for (let i = 0; i < count; i++) {
      const color = palette[i % palette.length];
      let geo: THREE.BufferGeometry = this.particleGeos.octa;
      if (this.theme.id === 'bloques') geo = this.particleGeos.box;
      else if (this.theme.id === 'champinon') geo = this.particleGeos.coin;
      else if (this.theme.id === 'arrecife' || this.theme.id === 'parque') geo = this.particleGeos.sphere;

      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const scale = 0.65 + Math.random() * 0.85;
      mesh.scale.setScalar(scale);
      this.effectsGroup.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.78;
      const mag = speed * (0.45 + Math.random() * 0.75);

      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * mag,
          Math.cos(phi) * mag + 2.2,
          Math.sin(phi) * Math.sin(theta) * mag
        ),
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        ),
        life: 0,
        maxLife: maxLife * (0.75 + Math.random() * 0.45),
        gravity: this.theme.id === 'arrecife' ? -2.2 : 11.5,
        initialScale: scale,
      });
    }
  }

  public triggerVictoryFireworks(): void {
    this.victoryMode = true;
    this.fireworkTimer = 0;
    this.preview = false;
    this.previewStars.visible = false;
    this.handleResize();
    if (!this.reduced.matches) this.spawnBurst(new THREE.Vector3(0, 5.2, -3.5), 44, 7.2, 1.25);
  }

  public stopVictoryFireworks(): void {
    this.victoryMode = false;
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    dom.addEventListener('pointerleave', this.handlePointerLeave);
  }

  private updatePointerFromEvent(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.pointerParallax.set(this.pointer.x * 0.45, this.pointer.y * 0.25);
  }

  private raycastTargets(): number | null {
    if (this.targetEntries.length < 2) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hitables: THREE.Object3D[] = [];
    this.targetEntries.forEach((entry) => {
      if (!entry.destroyed && !entry.disabled) {
        hitables.push(entry.group);
      }
    });
    const hits = this.raycaster.intersectObjects(hitables, true);
    const idx = hits.find(hit => hit.object.userData.targetIndex !== undefined)?.object.userData.targetIndex;
    return typeof idx === 'number' ? idx : null;
  }

  private handlePointerMove = (event: PointerEvent): void => {
    this.updatePointerFromEvent(event);
    if (this.isFiring) return;
    const idx = this.raycastTargets();
    if (idx !== this.hoveredIndex) {
      this.hoveredIndex = idx;
      this.renderer.domElement.style.cursor = idx !== null ? 'pointer' : 'default';
      this.aimAtTarget(idx);
      this.callbacks.onTargetHover?.(idx);
    }
  };

  private handlePointerLeave = (): void => {
    this.pointerParallax.set(0, 0);
    if (this.hoveredIndex !== null) {
      this.hoveredIndex = null;
      this.renderer.domElement.style.cursor = 'default';
      this.aimAtTarget(null);
      this.callbacks.onTargetHover?.(null);
    }
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.updatePointerFromEvent(event);
    if (this.isFiring) return;
    const idx = this.raycastTargets();
    if (idx !== null && this.targetEntries[idx] && !this.targetEntries[idx].disabled) {
      this.callbacks.onTargetClick?.(idx, this.targetEntries[idx].value);
    }
  };

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const aspect = width / height;
    const wide = width > 860;
    if (this.preview) {
      const d = Math.max(6.6, (wide ? 13 : 7.6) / aspect);
      this.baseCameraPos.set(0, 1.3 + d * 0.29, 4.2 + d);
      this.camera.setViewOffset(width, height, wide ? width * 0.22 : 0, -height * 0.065, width, height);
    } else {
      const distance = Math.max(16, 14.8 / aspect - 3.4);
      this.baseCameraPos.set(0, 6.7, distance);
      this.camera.clearViewOffset();
      this.camera.aspect = aspect;
      if (this.targetEntries.length === 1 && aspect >= 0.8 && height > 500) {
        this.camera.setViewOffset(width, height, 0, height * 0.045, width, height);
      }
    }
    this.camera.position.copy(this.baseCameraPos);
    this.camera.updateProjectionMatrix();
    const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2800000 / (width * height)));
    if (this.renderer.getPixelRatio() !== density) this.renderer.setPixelRatio(density);
    const canvas = this.renderer.domElement;
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) this.renderer.setSize(width, height);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const calm = this.reduced.matches;
    const elapsed = calm ? 0 : this.clock.elapsedTime;
    if (calm) {
      this.cameraShake = this.tankHopTime = this.cannonRecoil = 0;
      this.pointerParallax.set(0, 0);
    }
    this.eyes.scale.y = 1 - 0.95 * Math.max(0, 1 - Math.abs(elapsed % 4 - 3.7) * 11);
    this.tankGroup.rotation.y = this.preview ? -0.52 + Math.sin(elapsed * 0.72) * 0.11 : 0;
    this.previewStars.position.y = Math.sin(elapsed * 2.4) * 0.11;
    this.previewStars.children.forEach((star, i) => {
      star.rotation.y = Math.sin(elapsed * 1.8 + i) * 0.64;
    });

    // Smooth camera parallax + impact shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
      shakeX = (Math.random() - 0.5) * this.cameraShake;
      shakeY = (Math.random() - 0.5) * this.cameraShake;
    }

    this.camera.position.x = THREE.MathUtils.lerp(
      this.camera.position.x,
      this.baseCameraPos.x + this.pointerParallax.x + shakeX,
      0.08
    );
    this.camera.position.y = THREE.MathUtils.lerp(
      this.camera.position.y,
      this.baseCameraPos.y + this.pointerParallax.y + shakeY,
      0.08
    );
    this.camera.position.z = THREE.MathUtils.lerp(this.camera.position.z, this.baseCameraPos.z, 0.08);
    if (this.preview) this.camera.lookAt(0, 1.27, 4.2);
    else this.camera.lookAt(0, 1.22, -1.5);

    // Floating background decor
    this.floatingDecor.forEach((item) => {
      item.obj.position.y = item.baseY + Math.sin(elapsed * item.speed + item.phase) * 0.35;
      if (!calm && item.spin) {
        item.obj.rotation.y += dt * item.spin;
      }
    });

    // Tank idle breathing + joyful hop + recoil
    if (this.tankHopTime > 0) {
      this.tankHopTime = Math.max(0, this.tankHopTime - dt * 2.3);
      const hop = Math.sin(this.tankHopTime * Math.PI) * 0.85;
      this.tankGroup.position.y = 0.25 + hop;
      this.tankGroup.rotation.z = Math.sin(this.tankHopTime * Math.PI * 2) * 0.09;
    } else {
      this.tankGroup.position.y = 0.25 + Math.sin(elapsed * 2.8) * 0.03;
      this.tankGroup.rotation.z = THREE.MathUtils.lerp(this.tankGroup.rotation.z, 0, 0.12);
    }

    if (this.preview) {
      this.turretGroup.rotation.y = -0.91 + Math.sin(elapsed * 1.15) * 0.16;
    } else if (this.victoryMode && !calm) {
      this.turretGroup.rotation.y += dt * 2.6;
      this.fireworkTimer -= dt;
      if (this.fireworkTimer <= 0) {
        this.fireworkTimer = 0.75;
        const fx = (Math.random() - 0.5) * 9;
        const fy = 4.2 + Math.random() * 2.6;
        const fz = -4 - Math.random() * 4;
        this.spawnBurst(new THREE.Vector3(fx, fy, fz), 32, 6.2, 1.1);
      }
    } else {
      this.currentTurretYaw = THREE.MathUtils.lerp(this.currentTurretYaw, this.desiredTurretYaw, Math.min(1, dt * 10));
      this.turretGroup.rotation.y = this.currentTurretYaw;
    }

    if (this.cannonRecoil > 0) {
      this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 5.2);
      this.cannonGroup.position.z = -0.75 + this.cannonRecoil * 0.45;
    } else {
      this.cannonGroup.position.z = -0.75;
    }

    // Accessory gentle rotation
    if (!calm && (this.accessory === 'star' || this.accessory === 'halo')) {
      this.accessoryGroup.rotation.y += dt * 1.6;
    }

    // Animate 3D targets
    this.targetEntries.forEach((entry, idx) => {
      if (entry.destroyed) return;
      // Pop-in spring
      entry.popScale = calm ? 1 : Math.min(1, entry.popScale + dt * 2.6);
      const spring = 1 + (entry.popScale - 1) ** 2 * (2.7 * entry.popScale - 1);
      const isAimed = this.aimedIndex === idx && !entry.disabled;
      const hoverBoost = isAimed ? 1.13 : 1.0;

      // Floating motion
      const floatY = Math.sin(elapsed * 2.1 + idx * 1.3) * 0.22;
      entry.group.position.y = entry.basePos.y + floatY;

      // Wobble on wrong hit
      if (entry.wobbleTime > 0) {
        entry.wobbleTime = Math.max(0, entry.wobbleTime - dt * 2.4);
        entry.group.rotation.z = Math.sin(entry.wobbleTime * Math.PI * 6) * 0.25 * entry.wobbleTime;
      } else {
        entry.group.rotation.z = THREE.MathUtils.lerp(entry.group.rotation.z, 0, 0.15);
      }

      // Face gently toward camera
      entry.group.rotation.y = Math.sin(elapsed * 1.1 + idx) * 0.08;
      const targetScale = spring * hoverBoost;
      entry.group.scale.setScalar(calm ? 1 : THREE.MathUtils.lerp(entry.group.scale.x, targetScale, 1 - Math.exp(-dt * 24)));

      // Glowing aim ring
      const ringMat = entry.ringMesh.material as THREE.MeshBasicMaterial;
      ringMat.opacity = THREE.MathUtils.lerp(ringMat.opacity, isAimed ? 0.92 : 0, 0.2);
      entry.ringMesh.rotation.z += dt * 1.8;
    });

    // Animate projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.progress += dt / p.duration;
      const t = Math.min(p.progress, 1);

      const pos = new THREE.Vector3().lerpVectors(p.start, p.end, t);
      pos.y += Math.sin(t * Math.PI) * p.arcHeight;
      p.mesh.position.copy(pos);
      p.mesh.rotation.x += dt * 10;
      p.mesh.rotation.y += dt * 10;

      // Trail sparkles
      p.trailTimer += dt;
      if (p.trailTimer > 0.03) {
        p.trailTimer = 0;
        this.spawnBurst(pos, 1, 0.7, 0.22);
      }

      if (p.progress >= 1) {
        this.effectsGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
        p.onImpact?.();
      }
    }

    // Animate particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const part = this.particles[i];
      part.life += dt;
      if (part.life >= part.maxLife) {
        this.effectsGroup.remove(part.mesh);
        (part.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      part.velocity.y -= part.gravity * dt;
      part.mesh.position.addScaledVector(part.velocity, dt);
      part.mesh.rotation.x += part.rotSpeed.x * dt;
      part.mesh.rotation.y += part.rotSpeed.y * dt;
      const fade = 1 - part.life / part.maxLife;
      part.mesh.scale.setScalar(Math.max(0.01, part.initialScale * fade));
    }

    // Animate shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      if (sw.life >= sw.maxLife) {
        this.effectsGroup.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const p = sw.life / sw.maxLife;
      sw.mesh.scale.setScalar(1 + p * 3.8);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - p);
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    dom.removeEventListener('pointerleave', this.handlePointerLeave);

    this.clearGroup(this.envGroup);
    this.clearGroup(this.tankGroup);
    this.clearGroup(this.targetsGroup);
    this.clearGroup(this.effectsGroup);
    this.clearGroup(this.aimDotsGroup);
    this.clearGroup(this.previewStars);
    this.scene.traverse(obj => { if (obj instanceof THREE.Light) obj.dispose(); });

    this.particleGeos.box.dispose();
    this.particleGeos.sphere.dispose();
    this.particleGeos.octa.dispose();
    this.particleGeos.coin.dispose();

    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
