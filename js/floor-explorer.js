import { BLISS_ASSETS, getLevelById } from "./bliss-assets.js";

export class FloorExplorer {
  constructor({ panel, onChange, onError }) {
    this.panel = panel;
    this.onChange = onChange;
    this.onError = onError;
    this.levelSelect = document.querySelector("#level-select");
    this.title = document.querySelector("#floor-panel-title");
    this.description = document.querySelector("#floor-plan-description");
    this.planTag = document.querySelector("#floor-plan-tag");
    this.positionLabel = document.querySelector("#floor-position");
    this.image = document.querySelector("#floor-plan-image");
    this.loader = document.querySelector("#plan-loader");
    this.viewport = document.querySelector("#plan-viewport");
    this.zoomLabel = document.querySelector("#plan-zoom-label");
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.pointer = null;
    this.loadToken = 0;

    this.populateLevelOptions();
    this.bindControls();
    this.selectLevel("floor-1", { notify: false });
  }

  populateLevelOptions() {
    const fragment = document.createDocumentFragment();

    for (const level of BLISS_ASSETS.levels) {
      const option = document.createElement("option");
      option.value = level.id;
      option.textContent = level.name;
      fragment.append(option);
    }

    this.levelSelect.replaceChildren(fragment);
  }

  bindControls() {
    this.levelSelect.addEventListener("change", () => {
      this.selectLevel(this.levelSelect.value);
    });

    document.querySelector("#plan-zoom-in").addEventListener("click", () => this.setZoom(this.zoom + 0.25));
    document.querySelector("#plan-zoom-out").addEventListener("click", () => this.setZoom(this.zoom - 0.25));
    document.querySelector("#plan-reset").addEventListener("click", () => this.resetZoom());
    document.querySelector("#plan-fullscreen").addEventListener("click", () => this.toggleFullscreen());
    document.querySelector("#floor-previous").addEventListener("click", () => this.moveFloor(-1));
    document.querySelector("#floor-next").addEventListener("click", () => this.moveFloor(1));

    this.viewport.addEventListener("pointerdown", (event) => this.startPan(event));
    this.viewport.addEventListener("pointermove", (event) => this.movePan(event));
    this.viewport.addEventListener("pointerup", (event) => this.endPan(event));
    this.viewport.addEventListener("pointercancel", (event) => this.endPan(event));
    this.viewport.addEventListener("wheel", (event) => {
      if (!this.panel.hidden) {
        event.preventDefault();
        this.setZoom(this.zoom + (event.deltaY < 0 ? 0.15 : -0.15));
      }
    }, { passive: false });

    document.addEventListener("fullscreenchange", () => {
      const button = document.querySelector("#plan-fullscreen");
      button.textContent = document.fullscreenElement === this.panel ? "Exit full screen" : "Full screen";
    });

  }

  selectLevel(levelId, { notify = true } = {}) {
    const level = getLevelById(levelId);
    if (!level) {
      throw new Error(`Unknown Bliss floor-plan level: ${levelId}`);
    }

    const plan = BLISS_ASSETS.floorPlans[level.planId];
    if (!plan) {
      throw new Error(`Missing Bliss floor-plan configuration: ${level.planId}`);
    }

    this.currentLevelId = level.id;
    this.levelSelect.value = level.id;
    this.title.textContent = level.name;
    this.planTag.textContent = level.kind === "plan" ? "SITE PLAN" : "PLAN REFERENCE";
    this.description.textContent = `${plan.label}. ${plan.sourceNote}`;
    this.image.alt = plan.alt;
    this.loader.textContent = "Loading plan...";
    this.loader.classList.remove("is-hidden", "is-error");
    this.image.classList.remove("is-loaded");

    const token = ++this.loadToken;
    this.image.onload = () => {
      if (token !== this.loadToken) {
        return;
      }
      this.image.classList.add("is-loaded");
      this.loader.classList.add("is-hidden");
      this.loader.classList.remove("is-error");
    };
    this.image.onerror = () => {
      if (token !== this.loadToken) {
        return;
      }
      this.image.classList.remove("is-loaded");
      this.loader.classList.remove("is-hidden");
      this.loader.classList.add("is-error");
      this.loader.textContent = "This floor-plan image could not be loaded. Check its path in js/bliss-assets.js.";
    };
    this.image.src = plan.path;

    this.resetZoom();
    this.updateFloorNavigation(level);

    if (notify) {
      this.onChange(level);
    }
  }

  updateFloorNavigation(level) {
    const floorIndex = BLISS_ASSETS.floors.findIndex((floor) => floor.id === level.id);
    const previous = document.querySelector("#floor-previous");
    const next = document.querySelector("#floor-next");
    const isResidentialFloor = floorIndex >= 0;

    previous.disabled = !isResidentialFloor || floorIndex === 0;
    next.disabled = !isResidentialFloor || floorIndex === BLISS_ASSETS.floors.length - 1;
    this.positionLabel.textContent = isResidentialFloor
      ? `FLOOR ${level.number} OF ${BLISS_ASSETS.project.floorCount}`
      : "PROJECT PLAN";
  }

  moveFloor(direction) {
    const currentIndex = BLISS_ASSETS.floors.findIndex((floor) => floor.id === this.currentLevelId);
    if (currentIndex < 0) {
      return;
    }

    const nextFloor = BLISS_ASSETS.floors[currentIndex + direction];
    if (nextFloor) {
      this.selectLevel(nextFloor.id);
    }
  }

  setZoom(value) {
    this.zoom = Math.max(1, Math.min(4, value));
    if (this.zoom === 1) {
      this.panX = 0;
      this.panY = 0;
    }
    this.applyTransform();
  }

  resetZoom() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }

  applyTransform() {
    this.image.style.transform = `translate3d(${this.panX}px, ${this.panY}px, 0) scale(${this.zoom})`;
    this.zoomLabel.textContent = `${Math.round(this.zoom * 100)}%`;
  }

  startPan(event) {
    if (this.zoom <= 1 || event.button !== 0) {
      return;
    }
    this.pointer = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: this.panX,
      startY: this.panY
    };
    this.viewport.setPointerCapture(event.pointerId);
    this.viewport.classList.add("is-dragging");
  }

  movePan(event) {
    if (!this.pointer || this.pointer.id !== event.pointerId) {
      return;
    }

    this.panX = this.pointer.startX + event.clientX - this.pointer.x;
    this.panY = this.pointer.startY + event.clientY - this.pointer.y;

    const maxX = this.viewport.clientWidth * (this.zoom - 1) / 2;
    const maxY = this.viewport.clientHeight * (this.zoom - 1) / 2;
    this.panX = Math.max(-maxX, Math.min(maxX, this.panX));
    this.panY = Math.max(-maxY, Math.min(maxY, this.panY));
    this.applyTransform();
  }

  endPan(event) {
    if (!this.pointer || this.pointer.id !== event.pointerId) {
      return;
    }
    if (this.viewport.hasPointerCapture(event.pointerId)) {
      this.viewport.releasePointerCapture(event.pointerId);
    }
    this.pointer = null;
    this.viewport.classList.remove("is-dragging");
  }

  async toggleFullscreen() {
    try {
      if (document.fullscreenElement === this.panel) {
        await document.exitFullscreen();
      } else {
        await this.panel.requestFullscreen();
      }
    } catch (error) {
      console.error("Could not change floor-plan fullscreen mode.", error);
      this.onError("Full-screen floor-plan viewing is unavailable in this browser.");
    }
  }
}
