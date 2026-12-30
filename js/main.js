import { BLISS_ASSETS, getLevelById } from "./bliss-assets.js";
import { BuildingViewer } from "./building.js";
import { FloorExplorer } from "./floor-explorer.js";
import { HotspotController } from "./hotspots.js";
import { VirtualTour } from "./virtual-tour.js";

const hero = document.querySelector("#hero");
const elevation = document.querySelector("#bliss-elevation");
const elevationFallback = document.querySelector("#image-fallback");
const elevationArtwork = document.querySelector("#elevation-artwork");
const environment = document.querySelector("#hero-environment");
const panelShell = document.querySelector("#panel-shell");
const panels = {
  floor: document.querySelector("#floor-panel"),
  model: document.querySelector("#model-panel"),
  tour: document.querySelector("#tour-panel")
};
const toast = document.querySelector("#hero-toast");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let activePanel = null;
let buildingViewer = null;
let toastTimer = 0;
let elevationRevealed = false;

function revealElevation() {
  if (elevationRevealed) {
    return;
  }
  elevationRevealed = true;

  if (reducedMotion || !window.gsap) {
    hero.classList.add("is-ready");
    return;
  }

  window.gsap.fromTo(
    elevationArtwork,
    { opacity: 0, y: 22, scale: 1.2, filter: "blur(4px)" },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      duration: 1.7,
      ease: "power3.out",
      onComplete: () => hero.classList.add("is-ready")
    }
  );
}

function loadElevationAssets() {
  const image = BLISS_ASSETS.images.elevation;
  environment.style.backgroundImage = `url("${BLISS_ASSETS.images.environment.path}")`;
  elevation.alt = image.alt;
  elevation.addEventListener("load", revealElevation, { once: true });
  elevation.addEventListener("error", () => {
    console.error(`Could not load the Rohaan Bliss elevation image: ${image.path}`);
    elevationFallback.hidden = false;
  }, { once: true });
  elevation.src = image.path;

  if (elevation.complete && elevation.naturalWidth > 0) {
    revealElevation();
  }
}

function openPanel(panelKey) {
  const panel = panels[panelKey];
  if (!panel) {
    throw new Error(`Unknown Rohaan Bliss panel: ${panelKey}`);
  }

  for (const [key, element] of Object.entries(panels)) {
    element.hidden = key !== panelKey;
  }
  panelShell.hidden = false;
  buildingViewer?.setActive(panelKey === "model");
  activePanel = panelKey;
}

async function closePanels() {
  if (document.fullscreenElement && Object.values(panels).includes(document.fullscreenElement)) {
    try {
      await document.exitFullscreen();
    } catch (error) {
      console.error("Could not exit panel fullscreen mode.", error);
    }
  }

  panelShell.hidden = true;
  for (const panel of Object.values(panels)) {
    panel.hidden = true;
  }
  buildingViewer?.setActive(false);
  activePanel = null;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function syncLevel(level) {
  hotspots.selectLevel(level.id);
  buildingViewer?.setSelectedFloor(level.id);
}

function openLevel(levelId) {
  const level = getLevelById(levelId);
  if (!level) {
    throw new Error(`Unknown Rohaan Bliss floor or plan: ${levelId}`);
  }
  floorExplorer.selectLevel(levelId);
  openPanel("floor");
}

function openModel({ entryFocus = false } = {}) {
  openPanel("model");
  if (!buildingViewer) {
    buildingViewer = new BuildingViewer({
      canvas: document.querySelector("#building-canvas"),
      status: document.querySelector("#model-status"),
      loading: document.querySelector("#model-loading")
    });
  }

  const selectedLevelId = floorExplorer.currentLevelId || "floor-1";
  buildingViewer.setSelectedFloor(selectedLevelId);
  if (entryFocus) {
    buildingViewer.focusEntry();
  }
  window.requestAnimationFrame(() => buildingViewer?.resize());
}

function openTour() {
  openPanel("tour");
  virtualTour.open();
}

function openSpecialAction(action) {
  if (action === "3d") {
    openModel();
  } else if (action === "tour") {
    openTour();
  } else if (action === "entry") {
    floorExplorer.selectLevel("floor-1");
    openModel({ entryFocus: true });
  } else {
    throw new Error(`Unknown elevation hotspot action: ${action}`);
  }
}

const floorExplorer = new FloorExplorer({
  panel: panels.floor,
  onChange: syncLevel,
  onError: showToast
});

const hotspots = new HotspotController({
  container: document.querySelector("#hotspot-layer"),
  highlight: document.querySelector("#floor-highlight"),
  onLevelSelect: openLevel,
  onSpecialSelect: openSpecialAction
});

const virtualTour = new VirtualTour({
  panel: panels.tour,
  onError: showToast
});

document.querySelector("#open-plans").addEventListener("click", () => openLevel("floor-1"));
document.querySelector("#open-3d").addEventListener("click", () => openModel());
document.querySelector("#open-tour").addEventListener("click", openTour);
document.querySelector("#close-backdrop").addEventListener("click", closePanels);
document.querySelectorAll("[data-close-panel]").forEach((button) => {
  button.addEventListener("click", closePanels);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activePanel && !document.fullscreenElement) {
    closePanels();
  }
});

if (!reducedMotion) {
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || activePanel) {
      return;
    }
    const bounds = hero.getBoundingClientRect();
    const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
    const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;

    if (window.gsap) {
      window.gsap.to(environment, {
        x: offsetX * -12,
        y: offsetY * -8,
        duration: 0.8,
        ease: "power2.out",
        overwrite: "auto"
      });
      window.gsap.to(elevationArtwork, {
        x: offsetX * 5,
        y: offsetY * 3,
        duration: 0.9,
        ease: "power2.out",
        overwrite: "auto"
      });
    }
  });

  hero.addEventListener("pointerleave", () => {
    if (!window.gsap || activePanel) {
      return;
    }
    window.gsap.to([environment, elevationArtwork], {
      x: 0,
      y: 0,
      duration: 0.8,
      ease: "power2.out",
      overwrite: "auto"
    });
  });
}

document.title = `${BLISS_ASSETS.project.name} | Interactive Elevation`;
loadElevationAssets();
