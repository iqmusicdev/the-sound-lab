# THE SOUND LAB / ANDRÉS RESTREPO

A personal creative space exploring the relationship between music, sound, technology and visual design.

Built with React, Vite, Three.js and React Three Fiber.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

```bash
npm run build
npm run preview
```

## Current experience

- **Hero:** interactive cymatic sculpture rendered with React Three Fiber and custom shaders, frequency controls and optional sound interaction.
- **Music:** listening-room layout with a 3D animated ring visualization and an embedded Spotify artist preview.
- **Store:** conceptual sound-product cards for sample collections, synth presets and production tools.
- **Lab:** interactive visual and sound-experiment prototypes.
- **About:** introduction to the creative practice and contact link.

The site uses Space Grotesk for display/interface typography and DM Mono for technical labels.

## Before publishing

- Replace the placeholder contact address `hello@thesoundlab.example` in `src/sections/About.jsx` and `src/components/Footer.jsx`.
- Replace the temporary Spotify artist preview in `src/sections/Music.jsx` with the intended artist/profile when ready.
- Review the experience on mobile and desktop, including reduced-motion behavior.
