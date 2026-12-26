/* ==========================================================================
   The Moonlit Route — single source of truth
   Regions ↔ project mapping, coordinates, notes, metrics and links.
   Everything else on the site reads from window.ATLAS (classic script; no
   modules, no fetch). Edit a country here, add a world, or extend a project.
   ========================================================================== */

window.ATLAS = {
  "name": "Jose Bapfinda Fleury",
  "shortName": "J.B. Fleury",
  "atlasName": "Interactive Engineering Atlas",
  "github": "https://github.com/2GHYT",
  "meta": {
    "title": "Jose Bapfinda Fleury — Interactive Engineering Atlas",
    "description": "The Moonlit Route: a cinematic, interactive portfolio by Jose Bapfinda Fleury — five lived-in worlds across Burundi, India, Dubai, London and Ethiopia, with engineering projects, field notes and a printable CV.",
    "locale": "en_GB",
    "defaultRegion": "burundi",
    "starter": "projects/starter-template.html",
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
    "london",
    "ethiopia"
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
      "chapter": "about-burundi.html",
      "chapterType": "Origin & About Me",
      "chapterCta": "Read the origin chapter",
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
      "note": "Where the route begins — and the lens for how I learn, adapt and build.",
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
      "chapter": "projects/india-chapter.html",
      "chapterType": "Embedded / Arduino / C++",
      "chapterCta": "Open the India chapter",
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
      "note": "Embedded systems, signal logic and the first hands-on prototypes on the route.",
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
      "label": "Dubai",
      "shortLabel": "Dubai",
      "routeLabel": "Dubai",
      "mapLabel": "Dubai / UAE",
      "country": "United Arab Emirates",
      "iso": "ARE",
      "chapter": "projects/dubai-chapter.html",
      "chapterType": "Systems / CAD / Mechatronics",
      "chapterCta": "Open the Dubai chapter",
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
      "note": "Systems thinking, CAD and mechatronics concepts, shaped around real constraints.",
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
      "number": "04",
      "label": "London",
      "shortLabel": "London",
      "routeLabel": "UK / London",
      "mapLabel": "United Kingdom",
      "country": "United Kingdom",
      "iso": "GBR",
      "chapter": "projects/london-chapter.html",
      "chapterType": "Unit 4004 flagship",
      "chapterCta": "Open the London chapter",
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
      "note": "The current flagship: Unit 4004, an AI-driven quality-control and sorting rig.",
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
      "number": "05",
      "label": "Ethiopia",
      "shortLabel": "Ethiopia",
      "routeLabel": "Ethiopia",
      "mapLabel": "Ethiopia",
      "country": "Ethiopia",
      "iso": "ETH",
      "chapter": "worlds/ethiopia.html",
      "chapterType": "Highland world · coffee, code & the road ahead",
      "chapterCta": "Enter the Ethiopia world",
      "projectId": null,
      "pin": {
        "lat": 9.145,
        "lon": 40.4897
      },
      "focus": {
        "lat": 9.2,
        "lon": 40.4
      },
      "coordinates": "9.15° N · 40.49° E",
      "note": "The newest shore on the line — highlands, coffee, thirteen months of light.",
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
      "id": "unit-4004",
      "number": "01",
      "title": "Unit 4004 — AI-Driven Quality Control & Sorting System",
      "shortTitle": "Unit 4004",
      "kicker": "London · Flagship build",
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
      "chapter": "projects/london-chapter.html",
      "region": "london",
      "live": true,
      "plate": "assets/images/plate-london-rig.svg"
    },
    {
      "id": "india-embedded",
      "number": "02",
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
      "chapter": "projects/india-chapter.html",
      "region": "india",
      "live": true,
      "plate": "assets/images/plate-india-signal.svg"
    },
    {
      "id": "dubai-systems",
      "number": "03",
      "title": "Self-Balancing Cup-Carrier — systems concept",
      "shortTitle": "Cup-carrier concept",
      "kicker": "Dubai · Systems concept",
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
      "chapter": "projects/dubai-chapter.html",
      "region": "dubai",
      "live": true,
      "plate": "assets/images/plate-dubai-concept.svg"
    },
    {
      "id": "software-study",
      "number": "04",
      "title": "Python OOP CLI Tools & Godot 2D Platformer",
      "shortTitle": "Software study",
      "kicker": "Software · Study",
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
      "chapter": "projects/software-study.html",
      "region": null,
      "live": true,
      "plate": "assets/images/plate-software-cli.svg"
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
