# Abdullah Alqurshi (Harty Prac): portfolio

**Live site:** https://harty-prac.github.io

Everything on the page is made from the same 24,000 shards of light. As you scroll, they rebuild themselves into each project: my company, an operating system, an eye, a sound wave, a car, a student pass.

Plain HTML, CSS and JavaScript. No framework, no build step, no CDN. The 3D engine is written from scratch in WebGL2.

## Things to try

- Press **Ctrl K** (or tap Search) to jump anywhere
- Drag the car, click any shape
- Scan the StudentPass twice
- Switch on **Ghost Mod** and watch the eye lose you
- Boot IllusionllI
- Play Boardzz with the number keys
- Draw walls and race four search algorithms
- Pull the plug on UPS Assistant
- Seal a PassForge pass, then change one letter
- Type `help` in the terminal

## Structure

```
index.html        page content
css/style.css     styles, brand colours at the top
js/stage.js       the WebGL2 particle engine and every shape
js/worlds.js      the live scenes on the world tiles
js/script.js      interactions: showroom, pass, boot, builder, soundboard, search, terminal
js/ai.js          search race (BFS, DFS, greedy, A*) and the Mercy AI rules
js/tastes.js      small demos of tasteEngine, UPS Assistant, Season Pass, PassForge and the recompiler
data/car.bin      point cloud of the Vroom car (24,000 points, 12 bytes each)
images/           screenshots, renders and certificates
fonts/            Chakra Petch and IBM Plex, self-hosted (SIL Open Font Licence)
```

## Run locally

```bash
python -m http.server 8000
```

Then open http://localhost:8000. Opening the file directly also works, but the car shape needs a server.

## Accessibility

The pause button in the top bar stops all motion, and the site respects the system's reduced motion setting. Without WebGL2 the page falls back to plain text and pictures.

## Credits

- Team members are credited on each project.
- The Vroom cars are fictional, and their pictures are AI-generated.
- The car point cloud is sampled from the project's 3D model, based on [CarConcept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) by Eric Chadwick, Darmstadt Graphics Group, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: converted to points, interior removed.
