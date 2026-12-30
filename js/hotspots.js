import { BLISS_ASSETS, getFloorById } from "./bliss-assets.js";

const svgNamespace = "http://www.w3.org/2000/svg";
const hotspotIconShapes = {
  "3d": [{ tag: "path", d: "m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" }],
  tour: [
    { tag: "circle", cx: "12", cy: "12", r: "8.5" },
    { tag: "path", d: "M3.8 12h16.4M12 3.5a13.2 13.2 0 0 1 0 17M12 3.5a13.2 13.2 0 0 0 0 17" }
  ],
  entry: [{ tag: "path", d: "M5 20V4h10v16M15 12h5m-2-2 2 2-2 2" }]
};

function createHotspotIcon(action) {
  const icon = document.createElementNS(svgNamespace, "svg");
  icon.classList.add("building-hotspot__icon");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");

  for (const shape of hotspotIconShapes[action]) {
    const element = document.createElementNS(svgNamespace, shape.tag);
    for (const [attribute, value] of Object.entries(shape)) {
      if (attribute !== "tag") {
        element.setAttribute(attribute, value);
      }
    }
    icon.append(element);
  }

  return icon;
}

export class HotspotController {
  constructor({ container, highlight, onLevelSelect, onSpecialSelect }) {
    this.container = container;
    this.highlight = highlight;
    this.onLevelSelect = onLevelSelect;
    this.onSpecialSelect = onSpecialSelect;
    this.selectedLevelId = null;
    this.render();
  }

  render() {
    const fragment = document.createDocumentFragment();

    for (const floor of BLISS_ASSETS.floors) {
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "floor-marker";
      marker.style.left = `${floor.marker.left}%`;
      marker.style.top = `${floor.marker.y - floor.marker.bandHeight / 2}%`;
      marker.style.width = `${floor.marker.width}%`;
      marker.style.height = `${floor.marker.bandHeight}%`;
      marker.dataset.levelId = floor.id;
      marker.dataset.tooltip = floor.name;
      marker.setAttribute("aria-label", `View ${floor.name} floor plan`);
      marker.setAttribute("aria-pressed", "false");

      marker.addEventListener("click", () => this.onLevelSelect(floor.id));
      fragment.append(marker);
    }

    for (const hotspot of BLISS_ASSETS.hotspots.special) {
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = `building-hotspot building-hotspot--${hotspot.id}`;
      marker.style.left = `${hotspot.x}%`;
      marker.style.top = `${hotspot.y}%`;
      marker.dataset.action = hotspot.id;
      marker.setAttribute("aria-label", hotspot.label);
      marker.append(createHotspotIcon(hotspot.id));

      marker.addEventListener("click", () => this.onSpecialSelect(hotspot.id));
      fragment.append(marker);
    }

    this.container.replaceChildren(fragment);
  }

  selectLevel(levelId) {
    this.selectedLevelId = levelId;
    const selectedFloor = getFloorById(levelId);

    this.container.querySelectorAll(".floor-marker").forEach((marker) => {
      const isSelected = marker.dataset.levelId === levelId;
      marker.classList.toggle("is-selected", isSelected);
      marker.setAttribute("aria-pressed", String(isSelected));
    });

    if (!selectedFloor) {
      this.highlight.classList.remove("is-visible");
      return;
    }

    const { y, bandHeight } = selectedFloor.marker;
    this.highlight.style.top = `${y - bandHeight / 2}%`;
    this.highlight.style.height = `${bandHeight}%`;
    this.highlight.classList.add("is-visible");
  }
}
