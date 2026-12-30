import { BLISS_ASSETS } from "./bliss-assets.js";

export class VirtualTour {
  constructor({ panel, onError }) {
    this.panel = panel;
    this.onError = onError;
    this.viewer = null;
    this.currentSceneId = null;
    this.loader = document.querySelector("#tour-loader");
    this.roomButtons = document.querySelector("#tour-room-buttons");
    this.bindControls();
    this.renderRoomButtons();
  }

  bindControls() {
    document.querySelector("#tour-fullscreen").addEventListener("click", () => this.toggleFullscreen());
    document.addEventListener("fullscreenchange", () => {
      document.querySelector("#tour-fullscreen").textContent =
        document.fullscreenElement === this.panel ? "Exit full screen" : "Full screen";
      this.viewer?.resize();
    });
  }

  renderRoomButtons() {
    const fragment = document.createDocumentFragment();
    const scenes = Object.values(BLISS_ASSETS.tour.scenes);

    scenes.forEach((scene, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tour-room-button";
      button.dataset.sceneId = scene.id;
      button.setAttribute("aria-pressed", "false");

      const number = document.createElement("span");
      number.className = "tour-room-button__index";
      number.textContent = String(index + 1).padStart(2, "0");

      const label = document.createElement("span");
      label.textContent = scene.label;
      button.append(number, label);
      button.addEventListener("click", () => this.loadScene(scene.id));
      fragment.append(button);
    });

    this.roomButtons.replaceChildren(fragment);
  }

  open() {
    if (!window.pannellum || typeof window.pannellum.viewer !== "function") {
      this.onError("The virtual-tour library could not be loaded. Check the local Pannellum files.");
      return;
    }

    if (!this.viewer) {
      try {
        this.createViewer();
      } catch (error) {
        console.error("Could not initialize the sample virtual tour.", error);
        this.loader.textContent = "The virtual tour could not be initialized. Check the local Pannellum files.";
        this.loader.classList.remove("is-hidden");
        this.onError("The virtual tour could not be initialized. Check its local library and panorama assets.");
        return;
      }
    }

    window.requestAnimationFrame(() => this.viewer?.resize());
  }

  createViewer() {
    const scenes = {};

    for (const scene of Object.values(BLISS_ASSETS.tour.scenes)) {
      scenes[scene.id] = {
        type: "equirectangular",
        panorama: scene.panorama,
        autoLoad: true,
        showControls: false,
        hotSpots: scene.hotspots.map((hotspot) => ({
          pitch: hotspot.pitch,
          yaw: hotspot.yaw,
          type: "scene",
          text: hotspot.label,
          sceneId: hotspot.target
        }))
      };
    }

    this.viewer = window.pannellum.viewer("tour-viewer", {
      default: {
        firstScene: BLISS_ASSETS.tour.firstScene,
        sceneFadeDuration: 650,
        autoLoad: true,
        showControls: false,
        showZoomCtrl: true,
        showFullscreenCtrl: false,
        compass: false
      },
      scenes
    });

    this.viewer.on("load", () => {
      this.loader.classList.add("is-hidden");
      this.setCurrentScene(this.viewer.getScene());
    });
    this.viewer.on("scenechange", (sceneId) => this.setCurrentScene(sceneId));
    this.viewer.on("error", (message) => {
      console.error("Could not load a sample 360-degree panorama.", message);
      this.loader.textContent = "The sample 360-degree panorama could not be loaded. Check its local asset path.";
      this.loader.classList.remove("is-hidden");
      this.onError("A sample panorama failed to load. Check the local panorama paths in js/bliss-assets.js.");
    });
  }

  loadScene(sceneId) {
    const scene = BLISS_ASSETS.tour.scenes[sceneId];
    if (!scene) {
      throw new Error(`Unknown sample virtual-tour room: ${sceneId}`);
    }
    if (!this.viewer) {
      this.open();
      return;
    }

    this.loader.textContent = `Loading ${scene.label.toLowerCase()} panorama...`;
    this.loader.classList.remove("is-hidden");
    this.viewer.loadScene(scene.id);
  }

  setCurrentScene(sceneId) {
    if (!sceneId || !BLISS_ASSETS.tour.scenes[sceneId]) {
      return;
    }

    this.currentSceneId = sceneId;
    this.loader.classList.add("is-hidden");
    this.roomButtons.querySelectorAll(".tour-room-button").forEach((button) => {
      const isActive = button.dataset.sceneId === sceneId;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  async toggleFullscreen() {
    try {
      if (document.fullscreenElement === this.panel) {
        await document.exitFullscreen();
      } else {
        await this.panel.requestFullscreen();
      }
    } catch (error) {
      console.error("Could not change virtual-tour fullscreen mode.", error);
      this.onError("Full-screen mode is unavailable in this browser.");
    }
  }
}
