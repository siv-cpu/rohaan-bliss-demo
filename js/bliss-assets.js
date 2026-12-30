const floorPlans = {
  basement: {
    label: "Basement plan",
    path: "./assets/floor-plans/basement-floor-plan.png",
    alt: "Rohaan Bliss basement floor plan",
    sourceNote: "User-supplied Bliss plan."
  },
  clubhouse: {
    label: "Clubhouse plan",
    path: "./assets/floor-plans/clubhouse-plan.png",
    alt: "Rohaan Bliss clubhouse plan",
    sourceNote: "User-supplied Bliss plan. The original page's linked clubhouse plan was unavailable."
  },
  first: {
    label: "First floor plan",
    path: "./assets/floor-plans/first-floor-plan.png",
    alt: "Rohaan Bliss first floor plan",
    sourceNote: "User-supplied Bliss plan."
  },
  typical235: {
    label: "Typical plan | Floors 2, 3 and 5",
    path: "./assets/floor-plans/typical-floor-2-3-5.png",
    alt: "Rohaan Bliss typical floor plan for floors 2, 3 and 5",
    sourceNote: "User-supplied Bliss plan; exact floor group."
  },
  typical4710: {
    label: "Typical plan | Floors 4, 7 and 10",
    path: "./assets/floor-plans/typical-floor-4-7-10.png",
    alt: "Rohaan Bliss typical floor plan for floors 4, 7 and 10",
    sourceNote: "User-supplied Bliss plan; exact floor group."
  },
  typical413: {
    label: "Typical plan | Floors 4-13",
    path: "./assets/floor-plans/typical-floor-4-13.jpg",
    alt: "Rohaan Bliss typical floor-plan reference for floors 4 through 13",
    sourceNote: "Typical floor-plan image referenced by the existing Bliss page."
  },
  typical214: {
    label: "Typical plan | Floors 2-14",
    path: "./assets/floor-plans/typical-floor-2-14.jpg",
    alt: "Rohaan Bliss typical floor-plan reference for floors 2 through 14",
    sourceNote: "Typical floor-plan image referenced by the existing Bliss page."
  },
  thirteenth: {
    label: "13th floor plan",
    path: "./assets/floor-plans/thirteenth-floor-plan.png",
    alt: "Rohaan Bliss 13th floor plan",
    sourceNote: "User-supplied dedicated 13th-floor plan."
  },
  stilt: {
    label: "Site cum stilt plan",
    path: "./assets/floor-plans/site-cum-stilt-plan.png",
    alt: "Rohaan Bliss site cum stilt floor plan",
    sourceNote: "User-supplied Bliss plan."
  }
};

const floorRecords = Array.from({ length: 14 }, (_, index) => {
  const number = index + 1;
  let planId = "typical214";

  if (number === 1) {
    planId = "first";
  } else if ([2, 3, 5].includes(number)) {
    planId = "typical235";
  } else if ([4, 7, 10].includes(number)) {
    planId = "typical4710";
  } else if (number === 13) {
    planId = "thirteenth";
  } else if (number < 13) {
    planId = "typical413";
  }

  return {
    id: `floor-${number}`,
    number,
    name: number === 1 ? "First floor" : `Floor ${number}`,
    planId,
    modelNode: `floor-${number}`,
    marker: {
      left: 27,
      width: 53,
      y: 85 - (index * 4.65),
      bandHeight: 4.4
    }
  };
});

export const BLISS_ASSETS = {
  project: {
    name: "Rohaan Bliss",
    developer: "Rohaan Constructions",
    tagline: "Luxury Living With Like-Minded People.",
    configuration: "3 & 4 BHK",
    floorCount: 14,
    unitCount: 42,
    startingPrice: "₹1.95 Cr*",
    knownFeatures: ["Clubhouse", "3-side main-road connectivity", "Premium lifestyle features"]
  },
  images: {
    elevation: {
      path: "./assets/images/bliss-elevation.png",
      alt: "Rohaan Bliss residential building elevation",
      source: "Existing Rohaan Bliss page elevation image."
    },
    environment: {
      path: "./assets/images/rohaan-bliss-hero.jpg",
      alt: "Rohaan Bliss residential project"
    }
  },
  model: {
    path: null,
    floorNodePrefix: "floor-"
  },
  floorPlans,
  floors: floorRecords,
  levels: [
    { id: "basement", name: "Basement", planId: "basement", kind: "plan" },
    ...floorRecords,
    { id: "clubhouse", name: "Clubhouse", planId: "clubhouse", kind: "plan" },
    { id: "stilt", name: "Site cum stilt", planId: "stilt", kind: "plan" }
  ],
  hotspots: {
    special: [
      { id: "3d", label: "Interactive 3D view", x: 34, y: 49 },
      { id: "tour", label: "360 virtual tour", x: 56, y: 34 },
      { id: "entry", label: "Building entry view", x: 54, y: 83 }
    ]
  },
  tour: {
    firstScene: "commonRoom",
    scenes: {
      commonRoom: {
        id: "commonRoom",
        label: "Common room",
        panorama: "./assets/panoramas/common-room-360.jpg",
        hotspots: [{ target: "kitchen", label: "Explore kitchen", yaw: 28, pitch: -3 }]
      },
      kitchen: {
        id: "kitchen",
        label: "Kitchen",
        panorama: "./assets/panoramas/kitchen-360.jpg",
        hotspots: [{ target: "commonRoom", label: "Back to common room", yaw: -35, pitch: -2 }]
      }
    }
  }
};

export function getFloorById(id) {
  return BLISS_ASSETS.floors.find((floor) => floor.id === id) || null;
}

export function getLevelById(id) {
  return BLISS_ASSETS.levels.find((level) => level.id === id) || null;
}
