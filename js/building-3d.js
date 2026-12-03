/**
 * ALA-TOO ARCH — Процедурный 3D-генератор зданий и стадий строительства (Three.js r128)
 * Параметры заказа: type, area, floors (1-5), style, roofType, stage (1-4).
 */

const STYLE_PALETTES = {
  'modern-glass': {
    wallColor: 0x353941,
    wallRoughness: 0.45,
    glassColor: 0x6BB2D6,
    glassOpacity: 0.62,
    frameColor: 0x1F2227,
    accentColor: 0xC5A47E
  },
  'concrete-minimal': {
    wallColor: 0x7A7D82,
    wallRoughness: 0.88,
    glassColor: 0x7BA4B8,
    glassOpacity: 0.45,
    frameColor: 0x2F3136,
    accentColor: 0xC5A47E
  },
  'wood-chalet': {
    wallColor: 0x8B6343,
    wallRoughness: 0.82,
    glassColor: 0x89B5C9,
    glassOpacity: 0.46,
    frameColor: 0x4A3525,
    accentColor: 0xD4B48E
  },
  'classic-stone': {
    wallColor: 0xCBBBA4,
    wallRoughness: 0.72,
    glassColor: 0x7BA4B8,
    glassOpacity: 0.48,
    frameColor: 0x3A3A3A,
    accentColor: 0xC5A47E
  }
};

export class Building3DViewport {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container || typeof THREE === 'undefined') return;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a1a);
    this.scene.fog = new THREE.FogExp2(0x1a1a1a, 0.011);

    const width = this.container.clientWidth || 700;
    const height = this.container.clientHeight || 440;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 300);
    this.camera.position.set(22, 16, 24);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 85;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 1.2;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };
    this.renderer.domElement.style.touchAction = 'pan-y';

    this.wireframeMode = false;
    this.currentOrder = null;
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.buildingGroup);

    this.setupEnvironment();
    this.bindResize();
    this.animate();
  }

  setupEnvironment() {
    const gridHelper = new THREE.GridHelper(60, 30, 0xC5A47E, 0x2F2F2F);
    gridHelper.position.y = -0.02;
    gridHelper.material.opacity = 0.45;
    gridHelper.material.transparent = true;
    this.scene.add(gridHelper);

    const groundGeo = new THREE.PlaneGeometry(80, 80);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1D1D1D,
      roughness: 0.95,
      metalness: 0.05
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const ambient = new THREE.AmbientLight(0xffffff, 0.58);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xFFE7C7, 1.15);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 80;
    const d = 24;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8FA8C8, 0.35);
    fillLight.position.set(-16, 12, -14);
    this.scene.add(fillLight);
  }

  clearBuilding() {
    this.buildingGroup.traverse((obj) => {
      if (obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    while (this.buildingGroup.children.length > 0) {
      this.buildingGroup.remove(this.buildingGroup.children[0]);
    }
  }

  /**
   * Процедурная генерация 3D-объекта по параметрам заказа.
   * @param {Object} order
   * @param {boolean} keepCamera - сохранять ли текущее положение камеры (удобно при живом редактировании)
   */
  renderOrder(order, keepCamera = false) {
    if (!order || !this.scene) return;
    this.currentOrder = order;
    this.clearBuilding();

    const area = Math.max(50, Math.min(2500, Number(order.area) || 250));
    const floors = Math.max(1, Math.min(5, Number(order.floors) || 2));
    const stage = Math.max(1, Math.min(4, Number(order.stage) || 1));
    const type = order.type || 'house';
    const styleKey = STYLE_PALETTES[order.style] ? order.style : 'classic-stone';
    const roofType = ['flat', 'pitched', 'terrace'].includes(order.roofType) ? order.roofType : 'flat';
    const palette = STYLE_PALETTES[styleKey];

    const floorArea = area / floors;
    const aspect = type === 'commercial' ? 1.55 : type === 'cottage' ? 1.25 : 1.35;
    const rawW = Math.sqrt(floorArea * aspect);
    const rawD = floorArea / rawW;
    const W = Math.max(6, Math.min(22, rawW));
    const D = Math.max(5, Math.min(16, rawD));
    const floorH = type === 'commercial' ? 3.3 : 2.9;

    const matConcrete = new THREE.MeshStandardMaterial({ color: 0x6E6E6E, roughness: 0.85, metalness: 0.1 });
    const matDarkConcrete = new THREE.MeshStandardMaterial({ color: palette.frameColor, roughness: 0.9, metalness: 0.1 });
    const matFacade = new THREE.MeshStandardMaterial({
      color: palette.wallColor,
      roughness: palette.wallRoughness,
      metalness: styleKey === 'modern-glass' ? 0.35 : 0.08
    });
    const matGlass = new THREE.MeshStandardMaterial({
      color: palette.glassColor,
      roughness: 0.12,
      metalness: 0.8,
      transparent: true,
      opacity: palette.glassOpacity
    });
    const matGold = new THREE.MeshStandardMaterial({
      color: palette.accentColor,
      roughness: 0.35,
      metalness: 0.75
    });
    const matGoldGlow = new THREE.MeshStandardMaterial({
      color: palette.accentColor,
      emissive: palette.accentColor,
      emissiveIntensity: 1.4,
      roughness: 0.2
    });
    const matWood = new THREE.MeshStandardMaterial({ color: 0x7D5B3E, roughness: 0.8 });
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x3D5A45, roughness: 0.9 });
    const matRoofSlate = new THREE.MeshStandardMaterial({ color: 0x2B2D33, roughness: 0.65, metalness: 0.25 });

    const addMesh = (geo, mat, x = 0, y = 0, z = 0, castShadow = true) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      this.buildingGroup.add(mesh);
      return mesh;
    };

    // =====================================================================
    // СТАДИЯ 1: Фундамент и нулевой цикл (25%)
    // =====================================================================
    const plotW = W + 6;
    const plotD = D + 6;
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(plotW, 0.05, plotD));
    const borderLines = new THREE.LineSegments(borderGeo, new THREE.LineBasicMaterial({ color: 0xC5A47E }));
    borderLines.position.y = 0.03;
    this.buildingGroup.add(borderLines);

    const axisMat = new THREE.LineBasicMaterial({ color: 0xC5A47E, transparent: true, opacity: 0.75 });
    this.buildingGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-plotW / 2 - 2, 0.05, 0), new THREE.Vector3(plotW / 2 + 2, 0.05, 0)]),
      axisMat
    ));
    this.buildingGroup.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.05, -plotD / 2 - 2), new THREE.Vector3(0, 0.05, plotD / 2 + 2)]),
      axisMat
    ));

    addMesh(new THREE.BoxGeometry(W + 1.4, 0.25, D + 1.4), matDarkConcrete, 0, 0.12, 0, false);
    addMesh(new THREE.BoxGeometry(W + 0.6, 0.45, D + 0.6), matConcrete, 0, 0.42, 0);

    const pileGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.8, 10);
    const colsX = Math.max(3, Math.round(W / 3.5) + 1);
    const colsZ = Math.max(2, Math.round(D / 3.5) + 1);
    for (let ix = 0; ix < colsX; ix++) {
      for (let iz = 0; iz < colsZ; iz++) {
        const px = -W / 2 + (ix * W) / (colsX - 1);
        const pz = -D / 2 + (iz * D) / (colsZ - 1);
        addMesh(pileGeo, matDarkConcrete, px, 0.2, pz, false);
      }
    }

    // =====================================================================
    // СТАДИЯ 2: Монолитный каркас (50%)
    // =====================================================================
    if (stage >= 2) {
      const baseTop = 0.65;
      const colGeo = new THREE.BoxGeometry(0.38, floorH, 0.38);

      const coreW = Math.min(2.6, W * 0.28);
      const coreD = Math.min(2.6, D * 0.32);
      addMesh(new THREE.BoxGeometry(coreW, floors * floorH, coreD), matDarkConcrete, -W * 0.15, baseTop + (floors * floorH) / 2, -D * 0.12);

      for (let f = 0; f < floors; f++) {
        const yFloor = baseTop + f * floorH;
        const levelW = (type === 'house' && f > 0) ? W * 0.86 : W;
        const offsetX = (type === 'house' && f > 0) ? W * 0.1 : 0;

        for (let ix = 0; ix < colsX; ix++) {
          for (let iz = 0; iz < colsZ; iz++) {
            const cx = offsetX - levelW / 2 + (ix * levelW) / (colsX - 1);
            const cz = -D / 2 + (iz * D) / (colsZ - 1);
            addMesh(colGeo, matConcrete, cx, yFloor + floorH / 2, cz);
          }
        }

        addMesh(new THREE.BoxGeometry(levelW + 0.5, 0.28, D + 0.5), matConcrete, offsetX, yFloor + floorH, 0);
      }
    }

    // =====================================================================
    // СТАДИЯ 3: Фасады, стены, остекление и тип кровли (75%)
    // =====================================================================
    if (stage >= 3) {
      const baseTop = 0.65;
      for (let f = 0; f < floors; f++) {
        const yFloor = baseTop + f * floorH;
        const levelW = (type === 'house' && f > 0) ? W * 0.86 : W;
        const offsetX = (type === 'house' && f > 0) ? W * 0.1 : 0;
        const wallH = floorH - 0.28;

        // Для modern-glass боковые стены также частично стеклянные
        if (styleKey === 'modern-glass') {
          addMesh(new THREE.BoxGeometry(0.18, wallH, D - 0.4), matGlass, offsetX - levelW / 2 + 0.16, yFloor + wallH / 2, 0);
          addMesh(new THREE.BoxGeometry(0.18, wallH, D - 0.4), matGlass, offsetX + levelW / 2 - 0.16, yFloor + wallH / 2, 0);
        } else {
          addMesh(new THREE.BoxGeometry(0.32, wallH, D), matFacade, offsetX - levelW / 2 + 0.16, yFloor + wallH / 2, 0);
          addMesh(new THREE.BoxGeometry(0.32, wallH, D), matFacade, offsetX + levelW / 2 - 0.16, yFloor + wallH / 2, 0);
        }

        // Задняя стена
        if (type === 'commercial' || styleKey === 'modern-glass') {
          addMesh(new THREE.BoxGeometry(levelW - 0.5, wallH, 0.12), matGlass, offsetX, yFloor + wallH / 2, -D / 2 + 0.15);
        } else {
          addMesh(new THREE.BoxGeometry(levelW - 0.4, wallH, 0.3), matFacade, offsetX, yFloor + wallH / 2, -D / 2 + 0.15);
        }

        // Передний витражный фасад
        addMesh(new THREE.BoxGeometry(levelW - 0.5, wallH, 0.12), matGlass, offsetX, yFloor + wallH / 2, D / 2 - 0.15);

        const mullions = Math.max(3, Math.round(levelW / 2.2));
        for (let m = 1; m < mullions; m++) {
          const mx = offsetX - levelW / 2 + (m * levelW) / mullions;
          addMesh(new THREE.BoxGeometry(0.08, wallH, 0.18), matDarkConcrete, mx, yFloor + wallH / 2, D / 2 - 0.15);
        }
      }

      // Кровля в зависимости от roofType (flat | pitched | terrace)
      const roofW = (type === 'house' && floors > 1) ? W * 0.86 : W;
      const roofOffsetX = (type === 'house' && floors > 1) ? W * 0.1 : 0;
      const roofY = baseTop + floors * floorH;

      if (roofType === 'pitched') {
        // Скатная (двускатная / вальмовая) кровля
        const ridgeH = Math.min(3.2, Math.max(1.8, D * 0.25));
        const roofGeo = new THREE.ConeGeometry(Math.max(roofW, D) * 0.78, ridgeH, 4);
        const pitchedRoof = new THREE.Mesh(roofGeo, matRoofSlate);
        pitchedRoof.rotation.y = Math.PI / 4;
        pitchedRoof.scale.set((roofW + 1.2) / Math.max(roofW, D), 1, (D + 1.2) / Math.max(roofW, D));
        pitchedRoof.position.set(roofOffsetX, roofY + ridgeH / 2 + 0.14, 0);
        pitchedRoof.castShadow = true;
        pitchedRoof.receiveShadow = true;
        this.buildingGroup.add(pitchedRoof);
      } else if (roofType === 'terrace') {
        // Эксплуатируемая терраса со стеклянным ограждением и деревянным настилом
        addMesh(new THREE.BoxGeometry(roofW + 0.5, 0.14, D + 0.5), matWood, roofOffsetX, roofY + 0.2, 0);
        const railH = 0.9;
        addMesh(new THREE.BoxGeometry(roofW + 0.4, railH, 0.08), matGlass, roofOffsetX, roofY + railH / 2 + 0.25, D / 2 + 0.15);
        addMesh(new THREE.BoxGeometry(roofW + 0.4, railH, 0.08), matGlass, roofOffsetX, roofY + railH / 2 + 0.25, -D / 2 - 0.15);
        addMesh(new THREE.BoxGeometry(0.08, railH, D + 0.4), matGlass, roofOffsetX - roofW / 2 - 0.15, roofY + railH / 2 + 0.25, 0);
        addMesh(new THREE.BoxGeometry(0.08, railH, D + 0.4), matGlass, roofOffsetX + roofW / 2 + 0.15, roofY + railH / 2 + 0.25, 0);

        // Пергола на кровле
        const pergolaW = roofW * 0.55;
        const pergolaD = D * 0.55;
        const pH = 2.1;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          addMesh(new THREE.BoxGeometry(0.14, pH, 0.14), matDarkConcrete, roofOffsetX + sx * (pergolaW / 2), roofY + 0.25 + pH / 2, sz * (pergolaD / 2));
        });
        for (let b = 0; b < 5; b++) {
          const bz = -pergolaD / 2 + (b * pergolaD) / 4;
          addMesh(new THREE.BoxGeometry(pergolaW + 0.4, 0.1, 0.12), matWood, roofOffsetX, roofY + 0.25 + pH, bz);
        }
      } else {
        // Классическая плоская кровля с парапетами
        const parapetH = 0.55;
        addMesh(new THREE.BoxGeometry(roofW + 0.5, 0.12, D + 0.5), matDarkConcrete, roofOffsetX, roofY + 0.18, 0);
        addMesh(new THREE.BoxGeometry(roofW + 0.5, parapetH, 0.22), matFacade, roofOffsetX, roofY + parapetH / 2 + 0.1, D / 2 + 0.14);
        addMesh(new THREE.BoxGeometry(roofW + 0.5, parapetH, 0.22), matFacade, roofOffsetX, roofY + parapetH / 2 + 0.1, -D / 2 - 0.14);
        addMesh(new THREE.BoxGeometry(0.22, parapetH, D + 0.5), matFacade, roofOffsetX - roofW / 2 - 0.14, roofY + parapetH / 2 + 0.1, 0);
        addMesh(new THREE.BoxGeometry(0.22, parapetH, D + 0.5), matFacade, roofOffsetX + roofW / 2 + 0.14, roofY + parapetH / 2 + 0.1, 0);
      }
    }

    // =====================================================================
    // СТАДИЯ 4: Готовый объект, подсветка #C5A47E и ландшафт (100%)
    // =====================================================================
    if (stage >= 4) {
      const baseTop = 0.65;
      const roofW = (type === 'house' && floors > 1) ? W * 0.86 : W;
      const roofOffsetX = (type === 'house' && floors > 1) ? W * 0.1 : 0;
      const roofY = baseTop + floors * floorH;

      for (let f = 1; f <= floors; f++) {
        const yStrip = baseTop + f * floorH;
        const wStrip = (type === 'house' && f > 1) ? W * 0.86 : W;
        const xStrip = (type === 'house' && f > 1) ? W * 0.1 : 0;
        addMesh(new THREE.BoxGeometry(wStrip + 0.56, 0.08, D + 0.56), matGoldGlow, xStrip, yStrip, 0, false);
      }
      if (roofType === 'flat') {
        addMesh(new THREE.BoxGeometry(roofW + 0.58, 0.09, D + 0.58), matGoldGlow, roofOffsetX, roofY + 0.68, 0, false);
      }

      const warmLight = new THREE.PointLight(0xC5A47E, 2.0, 28);
      warmLight.position.set(0, baseTop + (floors * floorH) * 0.5, D / 2 + 2.5);
      this.buildingGroup.add(warmLight);

      addMesh(new THREE.BoxGeometry(W + 3.4, 0.14, 3.2), matWood, 0, 0.07, D / 2 + 1.9, false);
      addMesh(new THREE.BoxGeometry(4.2, 0.08, 3.2), matDarkConcrete, -W / 2 - 2.2, 0.04, 1.5, false);

      addMesh(new THREE.BoxGeometry(3.2, 0.1, D + 2), matGreen, W / 2 + 2.1, 0.05, 0, false);
      [
        [W / 2 + 2.2, -D / 3],
        [W / 2 + 2.0, D / 3],
        [-W / 2 - 2.2, -D / 2]
      ].forEach(([tx, tz]) => {
        addMesh(new THREE.CylinderGeometry(0.1, 0.14, 1.4, 8), matWood, tx, 0.7, tz);
        addMesh(new THREE.ConeGeometry(0.95, 2.2, 7), matGreen, tx, 2.1, tz);
      });

      addMesh(new THREE.BoxGeometry(3.6, 0.14, 1.5), matGold, 0, baseTop + 2.6, D / 2 + 0.75);
    }

    this.applyWireframeState();
    if (!keepCamera) {
      this.resetCamera();
    }
  }

  applyWireframeState() {
    this.buildingGroup.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => { m.wireframe = this.wireframeMode; });
        } else {
          obj.material.wireframe = this.wireframeMode;
        }
      }
    });
  }

  toggleWireframe() {
    this.wireframeMode = !this.wireframeMode;
    this.applyWireframeState();
    return this.wireframeMode;
  }

  toggleAutoRotate() {
    if (!this.controls) return false;
    this.controls.autoRotate = !this.controls.autoRotate;
    return this.controls.autoRotate;
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    const area = this.currentOrder ? Number(this.currentOrder.area) || 250 : 250;
    const floors = this.currentOrder ? Number(this.currentOrder.floors) || 2 : 2;
    const dist = Math.max(18, Math.min(44, 14 + Math.sqrt(area) * 0.55 + floors * 1.8));
    this.camera.position.set(dist * 0.85, dist * 0.55, dist * 0.95);
    this.controls.target.set(0, (floors * 1.4), 0);
    this.controls.update();
  }

  updateViewportSize() {
    if (!this.container || !this.renderer || !this.camera) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }
  }

  bindResize() {
    window.addEventListener('resize', () => this.updateViewportSize());
    if (typeof ResizeObserver !== 'undefined' && this.container) {
      this.resizeObserver = new ResizeObserver(() => this.updateViewportSize());
      this.resizeObserver.observe(this.container);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
