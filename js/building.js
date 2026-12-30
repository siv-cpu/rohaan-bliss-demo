import * as THREE from "three";
import { GLTFLoader } from "../assets/vendor/three/addons/loaders/GLTFLoader.js";
import { BLISS_ASSETS } from "./bliss-assets.js";

const FLOOR_HEIGHT = 0.56;

export class BuildingViewer {
  constructor({ canvas, status, loading }) {
    this.canvas = canvas;
    this.status = status;
    this.loading = loading;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.building = null;
    this.floorNodes = new Map();
    this.floorHighlights = new Map();
    this.selectedFloor = null;
    this.isolated = false;
    this.pointer = null;
    this.active = true;
    this.rotationTarget = { x: 0, y: 0 };
    this.cameraTarget = new THREE.Vector3(0, 3.8, 0);
    this.defaultCameraPosition = new THREE.Vector3(10, 9, 15);
    this.animationFrame = 0;
    this.resizeObserver = null;
    this.gltfLoader = new GLTFLoader();

    try {
      this.initialize();
    } catch (error) {
      console.error("Could not initialize the interactive 3D viewer.", error);
      this.status.textContent = "Interactive 3D is unavailable in this browser. Check WebGL support.";
      this.loading.classList.add("is-hidden");
      this.canvas.hidden = true;
      return;
    }

    this.bindControls();
    if ("ResizeObserver" in window) {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener("resize", () => this.resize());
    this.resize();
    this.loadConfiguredModel();
    this.animate();
  }

  initialize() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe5edf1);
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    this.camera.position.copy(this.defaultCameraPosition);
    this.camera.lookAt(this.cameraTarget);

    const hemisphere = new THREE.HemisphereLight(0xffffff, 0x7d8d9c, 2.2);
    const keyLight = new THREE.DirectionalLight(0xfff2df, 3.1);
    keyLight.position.set(8, 14, 9);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 15;
    keyLight.shadow.camera.bottom = -8;
    this.scene.add(hemisphere, keyLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ color: 0xe1e8eb, roughness: 1 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  bindControls() {
    this.canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) {
        return;
      }
      this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.canvas.setPointerCapture(event.pointerId);
    });

    this.canvas.addEventListener("pointermove", (event) => {
      if (!this.pointer || this.pointer.id !== event.pointerId) {
        return;
      }
      const deltaX = event.clientX - this.pointer.x;
      const deltaY = event.clientY - this.pointer.y;
      this.pointer.x = event.clientX;
      this.pointer.y = event.clientY;
      this.rotationTarget.y += deltaX * 0.006;
      this.rotationTarget.x = THREE.MathUtils.clamp(this.rotationTarget.x + deltaY * 0.003, -0.3, 0.3);
    });

    const endPointer = (event) => {
      if (this.pointer && this.pointer.id === event.pointerId) {
        if (this.canvas.hasPointerCapture(event.pointerId)) {
          this.canvas.releasePointerCapture(event.pointerId);
        }
        this.pointer = null;
      }
    };
    this.canvas.addEventListener("pointerup", endPointer);
    this.canvas.addEventListener("pointercancel", endPointer);
    this.canvas.addEventListener("wheel", (event) => {
      event.preventDefault();
      this.zoom(event.deltaY > 0 ? 1.08 : 0.92);
    }, { passive: false });

    document.querySelector("#model-zoom-in").addEventListener("click", () => this.zoom(0.86));
    document.querySelector("#model-zoom-out").addEventListener("click", () => this.zoom(1.16));
    document.querySelector("#model-reset").addEventListener("click", () => this.resetView());
    document.querySelector("#model-isolate").addEventListener("click", () => this.toggleIsolation());
  }

  loadConfiguredModel() {
    if (!BLISS_ASSETS.model.path) {
      this.createDemoBuilding();
      this.setStatus("Interactive 3D demo geometry | Placeholder only; no Rohaan Bliss GLB was included.");
      this.loading.classList.add("is-hidden");
      return;
    }

    this.status.textContent = "Loading configured GLB model...";
    try {
      this.gltfLoader.load(
        BLISS_ASSETS.model.path,
        (gltf) => {
          try {
            this.addConfiguredModel(gltf.scene);
            const status = this.floorNodes.size
              ? "Configured GLB loaded. Select a floor to highlight or isolate it."
              : "Configured GLB loaded, but no floor-N groups were found for floor isolation.";
            this.setStatus(status);
            this.applyFloorVisibility();
            this.loading.classList.add("is-hidden");
          } catch (error) {
            console.error("The configured Bliss GLB could not be prepared.", error);
            this.createDemoBuilding();
            this.setStatus("Configured GLB could not be prepared; displaying the labelled demo placeholder.");
            this.applyFloorVisibility();
            this.loading.classList.add("is-hidden");
          }
        },
        undefined,
        (error) => {
          console.error(`Could not load the configured Bliss GLB: ${BLISS_ASSETS.model.path}`, error);
          this.createDemoBuilding();
          this.setStatus("Configured GLB failed to load; displaying the labelled demo placeholder.");
          this.applyFloorVisibility();
          this.loading.classList.add("is-hidden");
        }
      );
    } catch (error) {
      console.error(`Could not start loading the configured Bliss GLB: ${BLISS_ASSETS.model.path}`, error);
      this.createDemoBuilding();
      this.setStatus("Configured GLB could not be loaded; displaying the labelled demo placeholder.");
      this.applyFloorVisibility();
      this.loading.classList.add("is-hidden");
    }
  }

  createDemoBuilding() {
    if (this.building) {
      this.scene.remove(this.building);
    }
    for (const helper of this.floorHighlights.values()) {
      this.scene.remove(helper);
    }
    this.floorNodes.clear();
    this.floorHighlights.clear();

    const building = new THREE.Group();
    building.name = "procedural-demo-placeholder";

    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.78 });
    const slabMaterial = new THREE.MeshStandardMaterial({ color: 0xb9c0c3, roughness: 0.74 });
    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0x7eacbf,
      metalness: 0.22,
      roughness: 0.28
    });
    const railMaterial = new THREE.MeshStandardMaterial({
      color: 0xd8e4e9,
      metalness: 0.45,
      roughness: 0.34
    });

    for (let index = 0; index < BLISS_ASSETS.project.floorCount; index += 1) {
      const floorNumber = index + 1;
      const floor = new THREE.Group();
      floor.name = `floor-${floorNumber}`;
      floor.userData.baseY = index * FLOOR_HEIGHT;
      floor.position.y = floor.userData.baseY;
      const selectedFloorOutline = new THREE.Mesh(
        new THREE.BoxGeometry(7.65, 0.53, 5.2),
        new THREE.MeshBasicMaterial({
          color: 0x39aae0,
          transparent: true,
          opacity: 0.24,
          wireframe: true
        })
      );
      selectedFloorOutline.position.y = 0.3;
      selectedFloorOutline.visible = false;
      floor.userData.highlight = selectedFloorOutline;
      floor.add(selectedFloorOutline);

      const slab = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.13, 5), slabMaterial);
      slab.position.y = 0.03;
      slab.castShadow = true;
      slab.receiveShadow = true;
      floor.add(slab);

      const rearWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 0.16), bodyMaterial);
      rearWall.position.set(0, 0.3, -2.35);
      floor.add(rearWall);

      const sideWallGeometry = new THREE.BoxGeometry(0.16, 0.42, 4.65);
      const leftWall = new THREE.Mesh(sideWallGeometry, bodyMaterial);
      leftWall.position.set(-3.55, 0.3, 0);
      const rightWall = new THREE.Mesh(sideWallGeometry, bodyMaterial);
      rightWall.position.set(3.55, 0.3, 0);
      floor.add(leftWall, rightWall);

      const frontWindowBand = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.3, 0.08), glassMaterial);
      frontWindowBand.position.set(0, 0.3, 2.36);
      floor.add(frontWindowBand);

      for (let windowIndex = 0; windowIndex < 5; windowIndex += 1) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.1), railMaterial);
        divider.position.set(-2.55 + windowIndex * 1.28, 0.3, 2.4);
        floor.add(divider);
      }

      const balcony = new THREE.Mesh(new THREE.BoxGeometry(6.95, 0.08, 0.88), slabMaterial);
      balcony.position.set(0, 0.04, 2.8);
      balcony.castShadow = true;
      floor.add(balcony);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(6.85, 0.1, 0.045), railMaterial);
      rail.position.set(0, 0.38, 3.22);
      floor.add(rail);

      for (const x of [-3.35, -1.68, 0, 1.68, 3.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.31, 0.045), railMaterial);
        post.position.set(x, 0.22, 3.22);
        floor.add(post);
      }

      building.add(floor);
      this.floorNodes.set(floorNumber, floor);
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(7.85, 0.22, 5.3),
      new THREE.MeshStandardMaterial({ color: 0x8d999e, roughness: 0.72 })
    );
    roof.position.y = BLISS_ASSETS.project.floorCount * FLOOR_HEIGHT + 0.05;
    roof.castShadow = true;
    building.add(roof);

    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.38, 5.8),
      new THREE.MeshStandardMaterial({ color: 0xc3b9a8, roughness: 0.8 })
    );
    podium.position.y = -0.2;
    podium.castShadow = true;
    building.add(podium);

    const entrance = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.95, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x3e5869, metalness: 0.18, roughness: 0.38 })
    );
    entrance.position.set(0, 0.5, 2.93);
    building.add(entrance);

    this.building = building;
    this.scene.add(building);
  }

  addConfiguredModel(model) {
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(maxDimension) || maxDimension <= 0) {
      throw new Error("The configured GLB has no measurable geometry.");
    }

    const scale = 9 / maxDimension;
    model.scale.setScalar(scale);
    model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    const escapedPrefix = BLISS_ASSETS.model.floorNodePrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const floorNamePattern = new RegExp(`^${escapedPrefix}(\\d+)$`, "i");
    model.traverse((node) => {
      const match = node.name.trim().match(floorNamePattern);
      if (match) {
        const floorNumber = Number(match[1]);
        if (!this.floorNodes.has(floorNumber)) {
          this.floorNodes.set(floorNumber, node);
        }
      }

      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });

    this.building = model;
    this.scene.add(model);

    for (const [floorNumber, floorNode] of this.floorNodes) {
      const bounds = new THREE.Box3().setFromObject(floorNode);
      const highlight = new THREE.Box3Helper(bounds, new THREE.Color(0x39aae0));
      highlight.material.transparent = true;
      highlight.material.opacity = 0.82;
      highlight.visible = false;
      this.floorHighlights.set(floorNumber, highlight);
      this.scene.add(highlight);
    }
  }

  setSelectedFloor(levelId) {
    const match = String(levelId).match(/^floor-(\d+)$/);
    this.selectedFloor = match ? Number(match[1]) : null;
    if (!this.selectedFloor) {
      this.isolated = false;
      document.querySelector("#model-isolate").setAttribute("aria-pressed", "false");
    }
    this.applyFloorVisibility();
  }

  toggleIsolation() {
    if (!this.selectedFloor) {
      this.status.textContent = "Select one of the 14 floors before isolating it.";
      return;
    }
    if (!this.floorNodes.has(this.selectedFloor)) {
      this.status.textContent = `This GLB has no ${BLISS_ASSETS.model.floorNodePrefix}${this.selectedFloor} group to isolate.`;
      return;
    }
    this.isolated = !this.isolated;
    document.querySelector("#model-isolate").setAttribute("aria-pressed", String(this.isolated));
    this.applyFloorVisibility();
  }

  applyFloorVisibility() {
    if (!this.floorNodes.size) {
      return;
    }

    for (const [floorNumber, floorNode] of this.floorNodes) {
      const isSelected = floorNumber === this.selectedFloor;
      if (floorNode.userData.baseY === undefined && floorNode.position) {
        floorNode.userData.baseY = floorNode.position.y;
      }
      floorNode.visible = !this.isolated || isSelected;
      if (floorNode.userData.baseY !== undefined) {
        floorNode.position.y = floorNode.userData.baseY + (this.isolated && isSelected ? 0.8 : 0);
      }
      if (floorNode.userData.highlight) {
        floorNode.userData.highlight.visible = isSelected;
      }
      const highlight = this.floorHighlights.get(floorNumber);
      if (highlight) {
        highlight.box.setFromObject(floorNode);
        highlight.visible = isSelected;
      }
    }
  }

  focusEntry() {
    this.setSelectedFloor("floor-1");
    this.isolated = false;
    document.querySelector("#model-isolate").setAttribute("aria-pressed", "false");
    this.rotationTarget = { x: 0, y: 0 };
    this.cameraTarget.set(0, 0.6, 0);
    this.camera.position.set(7.6, 5.2, 12.2);
    this.camera.lookAt(this.cameraTarget);
    this.applyFloorVisibility();
  }

  zoom(multiplier) {
    const offset = this.camera.position.clone().sub(this.cameraTarget);
    const distance = THREE.MathUtils.clamp(offset.length() * multiplier, 7, 30);
    offset.setLength(distance);
    this.camera.position.copy(this.cameraTarget).add(offset);
  }

  resetView() {
    if (this.building) {
      this.building.rotation.set(0, 0, 0);
    }
    this.rotationTarget = { x: 0, y: 0 };
    this.cameraTarget.set(0, 3.8, 0);
    this.camera.position.copy(this.defaultCameraPosition);
    this.camera.lookAt(this.cameraTarget);
    this.isolated = false;
    document.querySelector("#model-isolate").setAttribute("aria-pressed", "false");
    this.applyFloorVisibility();
  }

  setStatus(message) {
    this.status.textContent = message;
  }

  resize() {
    if (!this.renderer || !this.camera) {
      return;
    }
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  animate() {
    if (!this.active) {
      return;
    }
    this.animationFrame = window.requestAnimationFrame(() => this.animate());
    if (!this.renderer || !this.scene || !this.camera) {
      return;
    }
    if (this.building) {
      this.building.rotation.x += (this.rotationTarget.x - this.building.rotation.x) * 0.08;
      this.building.rotation.y += (this.rotationTarget.y - this.building.rotation.y) * 0.08;
    }
    this.camera.lookAt(this.cameraTarget);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.setActive(false);
    this.resizeObserver?.disconnect();
    this.renderer?.dispose();
  }

  setActive(active) {
    this.active = active && Boolean(this.renderer);
    if (!this.active) {
      window.cancelAnimationFrame(this.animationFrame);
      this.animationFrame = 0;
      return;
    }
    if (!this.animationFrame) {
      this.animate();
    }
  }
}
