(() => {
  'use strict';

  class PrinceThreeScene {
    constructor(canvas) {
      this.canvas = canvas;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x78a89b);
      this.scene.fog = new THREE.Fog(0x6f9b87, 34, 108);
      this.camera = new THREE.PerspectiveCamera(56, 1, 0.1, 180);
      this.camera.position.set(0, 6.3, 10.5);
      this.camera.lookAt(0, 1.8, -22);
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
      this.clock = 0;
      this.laneX = 0;
      this.objects = new Map();
      this.scenery = [];
      this.coins = [];
      this.makeLights();
      this.makeWorld();
      this.runner = this.makeRunner();
      this.scene.add(this.runner);
      this.monster = this.makeMonster();
      this.monster.position.set(0, 0, 8.8);
      this.monster.visible = false;
      this.scene.add(this.monster);
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    mat(color, roughness = 0.82, extra = {}) {
      return new THREE.MeshStandardMaterial({ color, roughness, ...extra });
    }

    box(parent, size, material, position, cast = true) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }

    makeLights() {
      this.scene.add(new THREE.HemisphereLight(0xdde5d0, 0x3b3429, 2.0));
      const sun = new THREE.DirectionalLight(0xffd09a, 3.5);
      sun.position.set(-12, 19, 7);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -17;
      sun.shadow.camera.right = 17;
      sun.shadow.camera.top = 24;
      sun.shadow.camera.bottom = -18;
      sun.shadow.bias = -0.0004;
      this.scene.add(sun);
      const fill = new THREE.PointLight(0xf39a52, 32, 35, 2);
      fill.position.set(8, 7, -18);
      this.scene.add(fill);
    }

    makeWorld() {
      const groundMat = this.mat(0x1f4e38);
      this.box(this.scene, [180, 0.3, 180], groundMat, [0, -0.32, -45], false);
      const roadMat = this.mat(0x665b43);
      this.box(this.scene, [9.2, 0.28, 126], roadMat, [0, -0.12, -48], false);
      const edgeMat = this.mat(0x9a8060);
      for (const x of [-4.72, 4.72]) this.box(this.scene, [0.3, 0.4, 126], edgeMat, [x, -0.02, -48]);
      const seamMat = this.mat(0x3e382d);
      const tileMat = this.mat(0x79694e);
      this.seams = [];
      for (let i = 0; i < 19; i++) {
        const z = 5 - i * 6.3;
        const seam = this.box(this.scene, [9.05, 0.025, 0.07], seamMat, [0, 0.035, z], false);
        this.seams.push(seam);
        if (i % 2 === 0) {
          for (const x of [-3.08, 0, 3.08]) this.box(this.scene, [2.95, 0.018, 0.035], tileMat, [x, 0.04, z - 2.9], false);
        }
      }
      const laneMat = new THREE.MeshStandardMaterial({ color: 0xd1b980, roughness: 1, transparent: true, opacity: 0.38 });
      for (const x of [-1.52, 1.52]) this.box(this.scene, [0.035, 0.02, 126], laneMat, [x, 0.045, -48], false);
      this.makeTemple();
      this.makeScenery();
      this.makeTorches();
    }

    makeTemple() {
      const stone = this.mat(0x64533c);
      const highlight = this.mat(0xb29361);
      const temple = new THREE.Group();
      temple.position.set(0, 0, -76);
      this.box(temple, [14, 1, 5], stone, [0, 0.5, -1]);
      this.box(temple, [12, 0.65, 4], highlight, [0, 1.25, -1]);
      this.box(temple, [10, 4.7, 2], stone, [0, 3.5, -1]);
      this.box(temple, [12.8, 0.65, 3.4], highlight, [0, 5.95, -1]);
      this.box(temple, [8.4, 1.25, 3], stone, [0, 6.8, -1]);
      for (let x = -4.3; x <= 4.31; x += 2.15) {
        this.box(temple, [0.38, 4.1, 2.45], highlight, [x, 3.45, 0.38]);
        this.box(temple, [0.58, 0.32, 2.75], stone, [x, 1.36, 0.38]);
      }
      const sun = new THREE.Mesh(new THREE.SphereGeometry(1.8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd183 }));
      sun.position.set(13, 15, -89);
      this.scene.add(sun);
      const aura = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12), new THREE.MeshBasicMaterial({ color: 0xe4a361, transparent: true, opacity: 0.16 }));
      aura.position.copy(sun.position);
      this.scene.add(aura);
      this.scene.add(temple);
    }

    makeTree() {
      const tree = new THREE.Group();
      const trunk = this.mat(0x59402c);
      const leaves = [this.mat(0x1d5a35), this.mat(0x2c7040), this.mat(0x4b8438)];
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 4.2, 8), trunk);
      stem.position.y = 2.05;
      stem.castShadow = true;
      tree.add(stem);
      for (let j = 0; j < 7; j++) {
        const angle = j / 7 * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.0, 5), leaves[j % leaves.length]);
        leaf.position.set(Math.cos(angle) * 1.15, 4.0 + (j % 2) * 0.22, Math.sin(angle) * 1.15);
        leaf.rotation.z = Math.PI / 2.8;
        leaf.rotation.y = -angle;
        leaf.castShadow = true;
        tree.add(leaf);
      }
      return tree;
    }

    makeScenery() {
      for (let i = 0; i < 24; i++) {
        const side = i % 2 ? 1 : -1;
        const tree = this.makeTree();
        const z = -5 - Math.floor(i / 2) * 9.5;
        const x = side * (7.0 + Math.random() * 5.5);
        const scale = 0.65 + Math.random() * 1.05;
        tree.position.set(x, -0.13, z);
        tree.scale.setScalar(scale);
        this.scene.add(tree);
        this.scenery.push({ group: tree, baseZ: z, x, scale });
      }
      const rockMat = this.mat(0x665b45);
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1;
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + Math.random() * 0.55, 0), rockMat);
        rock.position.set(side * (5.2 + Math.random() * 3), 0.2, -i * 5.4 - 8);
        rock.scale.y = 0.5 + Math.random() * 0.6;
        rock.rotation.set(Math.random(), Math.random(), Math.random());
        rock.castShadow = true;
        this.scene.add(rock);
        this.scenery.push({ group: rock, baseZ: rock.position.z, x: rock.position.x, scale: 1 });
      }
    }

    makeTorches() {
      const bronze = this.mat(0x57432c);
      const flameMat = new THREE.MeshStandardMaterial({ color: 0xffb84d, emissive: 0xff7c20, emissiveIntensity: 2.2, roughness: 0.5 });
      this.torches = [];
      for (let i = 0; i < 8; i++) {
        for (const side of [-1, 1]) {
          const group = new THREE.Group();
          const z = -4 - i * 13;
          this.box(group, [0.16, 1.8, 0.16], bronze, [side * 5.5, 0.9, 0]);
          this.box(group, [0.62, 0.16, 0.5], bronze, [side * 5.5, 1.83, 0]);
          const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 1), flameMat);
          flame.position.set(side * 5.5, 2.15, 0);
          group.add(flame);
          const light = new THREE.PointLight(0xff9d43, 2.5, 8);
          light.position.copy(flame.position);
          group.add(light);
          group.position.z = z;
          this.scene.add(group);
          this.torches.push({ group, baseZ: z, flame });
        }
      }
    }

    makeRunner() {
      const root = new THREE.Group();
      const skin = this.mat(0xc28b5b);
      const cloth = this.mat(0xb84d32);
      const dark = this.mat(0x302a24);
      const gold = this.mat(0xd4ad6d, 0.46, { metalness: 0.25 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.39, 0.66, 5, 10), cloth);
      torso.position.y = 1.27;
      torso.scale.set(1, 1, 0.82);
      torso.castShadow = true;
      root.add(torso);
      const sash = this.box(root, [0.76, 0.12, 0.62], gold, [0, 1.06, 0]);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 12), skin);
      head.position.set(0, 2.04, 0);
      head.castShadow = true;
      root.add(head);
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), dark);
      hair.position.set(0, 2.12, -0.015);
      root.add(hair);
      // Prince-style cloth tassels and leather shoulder guards.
      for (const side of [-1, 1]) {
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), gold);
        shoulder.position.set(side * 0.43, 1.62, 0);
        shoulder.scale.set(1.15, 0.55, 0.9);
        root.add(shoulder);
      }
      for (let i = 0; i < 3; i++) {
        const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 6), gold);
        tassel.position.set(-0.28 + i * 0.28, 0.78, 0.34);
        tassel.rotation.z = (i - 1) * 0.12;
        root.add(tassel);
      }
      this.limbs = { arms: [], legs: [] };
      for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * 0.48, 1.59, 0);
        this.makeLimb(arm, 0.62, skin, dark, 0.13);
        root.add(arm);
        this.limbs.arms.push(arm);
        const leg = new THREE.Group();
        leg.position.set(side * 0.22, 0.84, 0);
        this.makeLimb(leg, 0.77, dark, gold, 0.17);
        root.add(leg);
        this.limbs.legs.push(leg);
      }
      root.position.set(0, 0, 2.2);
      return root;
    }

    makeMonster() {
      const root = new THREE.Group();
      const fur = this.mat(0x2b2021);
      const mane = this.mat(0x4b3030);
      const skin = this.mat(0x6f5542);
      const red = this.mat(0xb66b43);
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.82, 1.32, 7, 12), fur);
      torso.position.y = 1.55;
      torso.scale.set(1.12, 1, 1.28);
      torso.castShadow = true;
      root.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.82, 16, 12), mane);
      head.position.set(0, 2.82, -0.02);
      head.scale.set(1.12, 0.88, 1.12);
      head.castShadow = true;
      root.add(head);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8), skin);
      muzzle.position.set(0, 2.45, 0.48);
      muzzle.scale.set(1.18, 0.7, 0.8);
      root.add(muzzle);
      // Jagged mane ridge around the demon-monkey head.
      for (let i = -3; i <= 3; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 7), mane);
        const a = i * 0.24;
        spike.position.set(Math.sin(a) * 0.82, 3.32 + Math.cos(a) * 0.08, -0.48 + i * 0.025);
        spike.rotation.z = -Math.sin(a) * 0.42;
        spike.castShadow = true;
        root.add(spike);
      }
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd26a }));
        eye.position.set(side * 0.27, 2.82, 0.62);
        root.add(eye);
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 7), this.mat(0xe6d6a7));
        fang.position.set(side * 0.22, 2.25, 0.68);
        fang.rotation.z = side * 0.12;
        root.add(fang);
        const arm = new THREE.Group();
        arm.position.set(side * 0.72, 2.05, 0);
        const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 1.22, 5, 8), fur);
        limb.position.y = -0.48;
        limb.rotation.z = side * 0.24;
        limb.castShadow = true;
        arm.add(limb);
        arm.name = side < 0 ? 'leftArm' : 'rightArm';
        root.add(arm);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.23, 0.82, 5, 8), fur);
        leg.position.set(side * 0.42, 0.48, 0);
        leg.castShadow = true;
        root.add(leg);
      }
      const ears = [];
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 7), red);
        ear.position.set(side * 0.52, 3.32, 0);
        ear.rotation.z = side * -0.18;
        root.add(ear);
        ears.push(ear);
      }
      root.userData.ears = ears;
      root.scale.setScalar(1.05);
      return root;
    }

    makeLimb(pivot, length, material, cuffMat, radius) {
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length * 0.55, 4, 8), material);
      upper.position.y = -length * 0.3;
      upper.castShadow = true;
      pivot.add(upper);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.14, 8), cuffMat);
      cuff.position.y = -length * 0.56;
      pivot.add(cuff);
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(radius * 0.76, length * 0.34, 4, 8), material);
      lower.position.set(0, -length * 0.75, 0.015);
      lower.castShadow = true;
      pivot.add(lower);
    }

    obstacleMesh(type) {
      const group = new THREE.Group();
      const stone = this.mat(0x98805b);
      const topStone = this.mat(0xc0a16d);
      const dark = this.mat(0x28251f);
      if (type === 'block') {
        this.box(group, [1.5, 1.55, 1.15], stone, [0, 0.79, 0]);
        this.box(group, [1.58, 0.18, 1.2], topStone, [0, 1.57, 0]);
        this.box(group, [0.64, 0.5, 0.025], dark, [0, 0.86, 0.59], false);
        for (const x of [-0.17, 0.17]) this.box(group, [0.055, 0.36, 0.035], topStone, [x, 0.86, 0.62], false);
      } else if (type === 'log') {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.45, 2.2, 10), this.mat(0x825333));
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.43;
        log.castShadow = true;
        group.add(log);
        const end = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.035, 12), topStone);
        end.rotation.z = Math.PI / 2;
        end.position.set(-1.12, 0.43, 0);
        group.add(end);
      } else if (type === 'arch') {
        this.box(group, [0.3, 2.8, 0.35], stone, [-1.03, 1.4, 0]);
        this.box(group, [0.3, 2.8, 0.35], stone, [1.03, 1.4, 0]);
        this.box(group, [2.55, 0.43, 0.48], topStone, [0, 2.77, 0]);
        this.box(group, [2.38, 0.09, 0.51], this.mat(0xe0c17c), [0, 3.02, 0]);
      } else {
        this.box(group, [2.45, 0.06, 2.25], dark, [0, 0.015, 0], false);
        const rim = this.mat(0x95613c);
        for (const x of [-1.28, 1.28]) this.box(group, [0.12, 0.12, 2.3], rim, [x, 0.06, 0]);
        this.box(group, [2.55, 0.12, 0.12], rim, [0, 0.06, -1.12]);
        this.box(group, [2.55, 0.12, 0.12], rim, [0, 0.06, 1.12]);
      }
      group.userData.type = type;
      return group;
    }

    coinMesh() {
      const group = new THREE.Group();
      const material = new THREE.MeshStandardMaterial({ color: 0xeab846, metalness: 0.75, roughness: 0.23, emissive: 0x70420e, emissiveIntensity: 0.4 });
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.12, 24), material);
      coin.rotation.x = Math.PI / 2;
      coin.castShadow = true;
      group.add(coin);
      const center = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 20), this.mat(0xffe59b, 0.3, { metalness: 0.55 }));
      center.position.z = 0.075;
      group.add(center);
      const light = new THREE.PointLight(0xffc85c, 1.2, 2.6);
      group.add(light);
      return group;
    }

    syncObjects(state) {
      const alive = new Set();
      for (let i = 0; i < state.objects.length; i++) {
        const item = state.objects[i];
        const key = item.id || (item.id = `${item.type}-${i}-${item.z.toFixed(2)}`);
        alive.add(key);
        let entry = this.objects.get(key);
        if (!entry) {
          const mesh = item.type === 'coin' ? this.coinMesh() : this.obstacleMesh(item.type);
          this.scene.add(mesh);
          entry = { mesh, phase: item.phase || Math.random() * 6, type: item.type };
          this.objects.set(key, entry);
        }
        const mesh = entry.mesh;
        mesh.position.set(item.lane * 2.35, item.type === 'coin' ? 1.42 : 0, 2.2 - item.z);
        if (item.type === 'coin') {
          mesh.position.y += Math.sin(this.clock * 4 + entry.phase) * 0.12;
          mesh.rotation.y = Math.sin(this.clock * 3 + entry.phase) * 0.18;
          mesh.rotation.z = this.clock * 1.3 + entry.phase;
        }
      }
      for (const [key, entry] of this.objects) {
        if (!alive.has(key)) {
          this.scene.remove(entry.mesh);
          entry.mesh.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material && child.material.dispose) child.material.dispose();
          });
          this.objects.delete(key);
        }
      }
    }

    resize() {
      const width = this.canvas.clientWidth || window.innerWidth;
      const height = this.canvas.clientHeight || window.innerHeight;
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }

    update(state, dt) {
      this.clock += dt;
      this.syncObjects(state);
      this.laneX += (state.lane * 2.35 - this.laneX) * Math.min(1, dt * 11);
      this.runner.position.x = this.laneX;
      this.runner.position.z = 2.2;
      const jumpProgress = state.jump > 0 ? 1 - state.jump / 0.78 : 0;
      this.runner.position.y = state.jump > 0 ? Math.sin(jumpProgress * Math.PI) * 2.15 : 0;
      const sliding = state.slide > 0;
      if (state.mode === 'captured') {
        this.monster.visible = true;
        const c = state.capture;
        this.monster.position.set(this.laneX * (1 - c * 0.35), 0, 8.8 - c * 5.8);
        this.monster.position.y = Math.sin(c * Math.PI * 2) * 0.12;
        this.monster.rotation.y = Math.PI;
        this.runner.rotation.z = -c * 1.25;
        this.runner.position.z = 2.2 - c * 1.4;
        this.runner.position.y = state.jump > 0 ? this.runner.position.y : -c * 0.65;
        this.runner.scale.setScalar(1 - c * 0.42);
        const leftArm = this.monster.getObjectByName('leftArm');
        const rightArm = this.monster.getObjectByName('rightArm');
        if (leftArm) leftArm.rotation.x = -0.8 - Math.sin(c * 18) * 0.35;
        if (rightArm) rightArm.rotation.x = -0.8 + Math.sin(c * 18) * 0.35;
        this.camera.position.z += (7.2 - this.camera.position.z) * Math.min(1, dt * 3);
        this.camera.position.y += (5.2 - this.camera.position.y) * Math.min(1, dt * 3);
      } else {
        this.monster.visible = state.mode === 'running' || state.mode === 'paused';
        if (this.monster.visible) {
          const chaseBob = Math.sin(this.clock * 10) * 0.12;
          this.monster.position.set(this.laneX * 0.72, chaseBob, 7.25);
          this.monster.rotation.y = Math.PI;
          this.monster.scale.setScalar(0.88);
          const leftArm = this.monster.getObjectByName('leftArm');
          const rightArm = this.monster.getObjectByName('rightArm');
          if (leftArm) leftArm.rotation.x = -0.48 + Math.sin(this.clock * 10) * 0.34;
          if (rightArm) rightArm.rotation.x = -0.48 - Math.sin(this.clock * 10) * 0.34;
        } else {
          this.monster.visible = false;
        }
        this.runner.scale.setScalar(1);
        this.runner.rotation.z = (state.lane * 2.35 - this.laneX) * 0.045;
        this.camera.position.z += (10.5 - this.camera.position.z) * Math.min(1, dt * 2);
        this.camera.position.y += (6.3 - this.camera.position.y) * Math.min(1, dt * 2);
      }
      this.runner.scale.y = sliding ? 0.49 : 1;
      this.runner.position.y += sliding ? 0.02 : 0;
      const run = state.mode === 'running' ? this.clock * 12 : 0;
      for (let i = 0; i < 2; i++) {
        const swing = Math.sin(run + i * Math.PI) * (sliding ? 0.16 : 0.68);
        this.limbs.legs[i].rotation.x = swing;
        this.limbs.arms[i].rotation.x = -swing * 0.86;
        this.limbs.arms[i].rotation.z = (i === 0 ? 1 : -1) * 0.08;
      }
      this.runner.rotation.z = (state.lane * 2.35 - this.laneX) * 0.045;
      const travel = state.mode === 'running' ? state.speed * dt : 0;
      for (const item of this.scenery) {
        item.group.position.z += travel;
        if (item.group.position.z > 9) item.group.position.z -= 114;
      }
      for (const seam of this.seams) {
        seam.position.z += travel;
        if (seam.position.z > 8) seam.position.z -= 119;
      }
      for (const torch of this.torches) {
        torch.group.position.z += travel;
        if (torch.group.position.z > 8) torch.group.position.z -= 104;
        torch.flame.scale.y = 0.8 + Math.sin(this.clock * 13 + torch.baseZ) * 0.2;
      }
      this.camera.position.x += (this.laneX * 0.12 - this.camera.position.x) * Math.min(1, dt * 2.4);
      this.camera.lookAt(this.laneX * 0.08, 1.8, -22);
      this.renderer.render(this.scene, this.camera);
    }
  }

  try {
    window.princeThree = new PrinceThreeScene(document.getElementById('scene3d'));
    document.documentElement.classList.add('webgl-ready');
  } catch (error) {
    console.error('Prince Run 3D renderer unavailable; using the 2D fallback.', error);
    document.documentElement.classList.add('webgl-fallback');
  }
})();
