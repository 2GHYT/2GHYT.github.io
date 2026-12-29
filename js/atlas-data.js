/* ==========================================================================
   The Moonlit Route — single source of truth
   Region order: Burundi → India → UAE → Ethiopia → UK. Country pages are the
   portfolio: Burundi is About & CV; India, UAE, Ethiopia and the UK hold the
   projects. UK is last because that is where Jose lives now.
   ========================================================================== */

window.ATLAS = {
  "name": "Jose Bapfinda Fleury",
  "shortName": "J.B. Fleury",
  "atlasName": "Interactive Engineering Atlas",
  "github": "https://github.com/2GHYT",
  "meta": {
    "title": "Jose Bapfinda Fleury — Interactive Engineering Atlas",
    "description": "The Moonlit Route: a cinematic, interactive portfolio by Jose Bapfinda Fleury — Burundi (about & CV), India, UAE, Ethiopia and the UK (projects; now based in London), with a live 3D globe, real photography and an always-on background score.",
    "locale": "en_GB",
    "defaultRegion": "burundi",
    "updated": "2026-12",
    "subtitle": "A line cast across the world."
  },
  "map": {
    "data": "assets/data/world-data.js",
    "initialBounds": {
      "west": -16,
      "east": 87,
      "south": -11,
      "north": 59
    },
    "worldBounds": {
      "west": -180,
      "east": 180,
      "south": -60,
      "north": 84
    },
    "initialLayers": {
      "routes": true,
      "labels": true
    }
  },
  "regionOrder": [
    "burundi",
    "india",
    "dubai",
    "ethiopia",
    "london"
  ],
  "regions": {
    "burundi": {
      "id": "burundi",
      "number": "01",
      "label": "Burundi",
      "shortLabel": "Burundi",
      "routeLabel": "Burundi",
      "mapLabel": "Burundi",
      "country": "Burundi",
      "iso": "BDI",
      "chapter": "worlds/burundi.html#about",
      "chapterType": "About & CV",
      "chapterCta": "Open About & CV",
      "projectId": null,
      "pin": {
        "lat": -4.3385,
        "lon": 29.6047
      },
      "focus": {
        "lat": -4.34,
        "lon": 29.6
      },
      "coordinates": "4.34° S · 29.60° E",
      "note": "Home on Lake Tanganyika — who I am, how I work and the CV behind the builds.",
      "accent": "#C65D3D",
      "accentDeep": "#8E3320",
      "glow": "#F0B18E",
      "soft": "#F4E6D7",
      "accent2": "#1B5E3F",
      "accent3": "#0E5A68",
      "world": "worlds/burundi.html",
      "placesLabel": "Nyanza-Lac · Bujumbura",
      "sound": "burundi",
      "mapAccent": "#F08F69",
      "labelOffset": {
        "align": "right",
        "dx": -14,
        "dy": 2
      },
      "labelOffsetSmall": {
        "align": "left",
        "dx": 14,
        "dy": -19
      }
    },
    "india": {
      "id": "india",
      "number": "02",
      "label": "India",
      "shortLabel": "India",
      "routeLabel": "India",
      "mapLabel": "India",
      "country": "India",
      "iso": "IND",
      "chapter": "worlds/india.html#work",
      "chapterType": "Embedded / Arduino / C++",
      "chapterCta": "Open the India project",
      "projectId": "india-embedded",
      "pin": {
        "lat": 28.6139,
        "lon": 77.209
      },
      "focus": {
        "lat": 22.9,
        "lon": 79.2
      },
      "coordinates": "28.61° N · 77.21° E",
      "note": "The first prototypes: an ultrasonic proximity signal and a four-build prototype shelf.",
      "accent": "#D96B08",
      "accentDeep": "#A94A06",
      "glow": "#FFC27A",
      "soft": "#F6E7CC",
      "accent2": "#182454",
      "accent3": "#0F6B6E",
      "world": "worlds/india.html",
      "placesLabel": "New Delhi · Jaipur",
      "sound": "india",
      "mapAccent": "#FFAD4D",
      "labelOffset": {
        "align": "left",
        "dx": 16,
        "dy": -19
      }
    },
    "dubai": {
      "id": "dubai",
      "number": "03",
      "label": "UAE",
      "shortLabel": "UAE",
      "routeLabel": "UAE",
      "mapLabel": "UAE",
      "country": "United Arab Emirates",
      "iso": "ARE",
      "chapter": "worlds/dubai.html#work",
      "chapterType": "Systems / CAD / Mechatronics",
      "chapterCta": "Open the UAE project",
      "projectId": "dubai-systems",
      "pin": {
        "lat": 25.2048,
        "lon": 55.2708
      },
      "focus": {
        "lat": 24.6,
        "lon": 54.3
      },
      "coordinates": "25.20° N · 55.27° E",
      "note": "A systems-led concept: a self-balancing cup-carrier, constraints before numbers.",
      "accent": "#B4833E",
      "accentDeep": "#8E6329",
      "glow": "#F3D69C",
      "soft": "#F1E8D7",
      "accent2": "#111B2E",
      "accent3": "#1F6E73",
      "world": "worlds/dubai.html",
      "placesLabel": "Dubai · Al Fahidi",
      "sound": "dubai",
      "mapAccent": "#F2D086",
      "labelOffset": {
        "align": "right",
        "dx": -14,
        "dy": -12
      }
    },
    "london": {
      "id": "london",
      "number": "05",
      "label": "UK",
      "shortLabel": "UK",
      "routeLabel": "UK / London",
      "mapLabel": "UK",
      "country": "United Kingdom",
      "iso": "GBR",
      "chapter": "worlds/london.html#work",
      "chapterType": "Flagship · Unit 4004",
      "chapterCta": "Open the UK flagship",
      "projectId": "unit-4004",
      "pin": {
        "lat": 51.5074,
        "lon": -0.1278
      },
      "focus": {
        "lat": 52.4,
        "lon": -1.6
      },
      "coordinates": "51.51° N · 0.13° W",
      "note": "Now based in London — the current flagship: Unit 4004, an AI-driven quality-control and sorting rig.",
      "accent": "#1E5A46",
      "accentDeep": "#143D30",
      "glow": "#8FD1BA",
      "soft": "#E9EEE7",
      "accent2": "#B92B27",
      "accent3": "#9C7B3E",
      "world": "worlds/london.html",
      "placesLabel": "London · Greenwich",
      "sound": "london",
      "mapAccent": "#6BC9A7",
      "labelOffset": {
        "align": "left",
        "dx": 16,
        "dy": -15
      }
    },
    "ethiopia": {
      "world": "worlds/ethiopia.html",
      "placesLabel": "Addis Ababa · Lalibela",
      "sound": "ethiopia",
      "mapAccent": "#FF8A63",
      "number": "04",
      "label": "Ethiopia",
      "shortLabel": "Ethiopia",
      "routeLabel": "Ethiopia",
      "mapLabel": "Ethiopia",
      "country": "Ethiopia",
      "iso": "ETH",
      "chapter": "worlds/ethiopia.html#work",
      "chapterType": "Software / Python / Godot",
      "chapterCta": "Open the Ethiopia project",
      "projectId": "software-study",
      "pin": {
        "lat": 9.145,
        "lon": 40.4897
      },
      "focus": {
        "lat": 9.2,
        "lon": 40.4
      },
      "coordinates": "9.15° N · 40.49° E",
      "note": "A software study in two tracks: OOP Python command-line tools and a compact Godot 2D platformer.",
      "accent": "#B5412D",
      "accentDeep": "#7F2A1E",
      "glow": "#F4B375",
      "soft": "#F5E7D2",
      "accent2": "#1F4B37",
      "accent3": "#D49A3D",
      "labelOffset": {
        "align": "left",
        "dx": 14,
        "dy": -14
      }
    }
  },
  "filters": [
    {
      "id": "all",
      "label": "All disciplines"
    },
    {
      "id": "mechatronics",
      "label": "Mechatronics"
    },
    {
      "id": "embedded",
      "label": "Embedded"
    },
    {
      "id": "systems",
      "label": "Systems"
    },
    {
      "id": "software",
      "label": "Software"
    }
  ],
  "projects": [
    {
      "id": "india-embedded",
      "number": "01",
      "title": "Ultrasonic Proximity Traffic Light",
      "shortTitle": "Proximity signal",
      "kicker": "India · Embedded prototypes",
      "blurb": "Distance sensing, signal logic and a tidy pinout structure for an Arduino / C++ prototype.",
      "filters": [
        "embedded",
        "mechatronics"
      ],
      "tags": [
        "Embedded",
        "C++",
        "Electronics"
      ],
      "stack": "Arduino · C++ · Sensors",
      "status": "Prototype template",
      "chapter": "worlds/india.html#work",
      "region": "india",
      "live": true,
      "plate": "assets/images/plate-india-signal.svg"
    },
    {
      "id": "dubai-systems",
      "number": "02",
      "title": "Self-Balancing Cup-Carrier — systems concept",
      "shortTitle": "Cup-carrier concept",
      "kicker": "UAE · Systems concept",
      "blurb": "A systems-led concept route: mechanical architecture, control constraints and a future FreeCAD → GLB viewer.",
      "filters": [
        "mechatronics",
        "systems"
      ],
      "tags": [
        "Systems",
        "CAD",
        "Mechatronics"
      ],
      "stack": "FreeCAD · Control · Mechatronics",
      "status": "Concept template",
      "chapter": "worlds/dubai.html#work",
      "region": "dubai",
      "live": true,
      "plate": "assets/images/plate-dubai-concept.svg"
    },
    {
      "id": "software-study",
      "number": "03",
      "title": "Python OOP CLI Tools & Godot 2D Platformer",
      "shortTitle": "Software study",
      "kicker": "Ethiopia · Software study",
      "blurb": "Two software tracks in one showcase: clean object-oriented command-line tools and a small 2D platformer.",
      "filters": [
        "software"
      ],
      "tags": [
        "Software",
        "Python",
        "Godot"
      ],
      "stack": "Python · Godot · Git",
      "status": "Study",
      "chapter": "worlds/ethiopia.html#work",
      "region": "ethiopia",
      "live": true,
      "plate": "assets/images/plate-software-cli.svg"
    },
    {
      "id": "unit-4004",
      "number": "04",
      "title": "Unit 4004 — AI-Driven Quality Control & Sorting System",
      "shortTitle": "Unit 4004",
      "kicker": "UK · London · Flagship build",
      "blurb": "Camera-guided capsule sorting rig on a 300 × 200 mm baseboard — SG90 gate, Elegoo UNO R3 and a Python vision loop.",
      "filters": [
        "mechatronics",
        "embedded",
        "software"
      ],
      "tags": [
        "Mechatronics",
        "Embedded",
        "Software"
      ],
      "stack": "Onshape · Arduino · Python",
      "status": "Flagship build",
      "chapter": "worlds/london.html#work",
      "region": "london",
      "live": true,
      "plate": "assets/images/plate-london-rig.svg"
    }
  ],
  "bom": [
    {
      "item": "Baseboard",
      "spec": "300 mm × 200 mm",
      "qty": "1",
      "role": "Rig platform and mounting datum."
    },
    {
      "item": "Test capsules",
      "spec": "Size 00, approx. 23 mm",
      "qty": "Batch TBD",
      "role": "Good and defective test pieces."
    },
    {
      "item": "Micro servo",
      "spec": "SG90",
      "qty": "1",
      "role": "Drives the sorting gate."
    },
    {
      "item": "Microcontroller",
      "spec": "Elegoo UNO R3",
      "qty": "1",
      "role": "Control board for sensing and gate actuation."
    },
    {
      "item": "Mirror",
      "spec": "45 deg mount",
      "qty": "1",
      "role": "Redirects the camera view onto the scan zone."
    },
    {
      "item": "Camera",
      "spec": "Samsung Galaxy A25",
      "qty": "1",
      "role": "Draft camera source for the vision loop."
    }
  ],
  "allLinks": [
    {
      "label": "GitHub",
      "href": "https://github.com/2GHYT",
      "live": true
    }
  ],
  "plannedLinksNote": "Planned external links stay as quiet slots until a real URL exists; the only live external link in this atlas is GitHub."
};
