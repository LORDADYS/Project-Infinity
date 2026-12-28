# Project Infinity — Rice Lab

**Version: 2.4.2**

A rice-grain physics sandbox with 2D and 3D modes.

## Improvements in 2.4.2
- Removed the effective visual ceiling: the 2D camera now automatically zooms out as the pile rises, keeping the floor anchored while showing grains above the original canvas viewport.
- The grain dispenser follows the pile and spawns above its current highest point, so new grains are not injected into the growing mound.
- Pointer placement is transformed back into world coordinates while zoomed.
- Changed the button's grain feed from a wide horizontal random spawn to a narrow central feed, allowing a visible mound to build instead of distributing grains evenly across the floor.
- Rebuilt 2D collision detection around a spatial hash, so each grain checks nearby candidates instead of every other grain.
- Rice grains use oriented capsule contacts with angular impulses, rotational inertia, restitution, and Coulomb-limited sliding friction.
- Six solver passes per fixed step; wall and floor contacts account for grain orientation.
- No artificial ceiling: grains can travel through the full canvas height and the pile can grow upward as grains accumulate.

## Improvements in 2.3.2
- Replaced the broken initialization path with a clean, syntax-checked app entry point; 2D controls work independently of the Three.js CDN, which is loaded only when 3D is selected.

## Improvements in 2.3.1
- Fixed a malformed wall-collision function that caused a JavaScript syntax error and prevented the simulation from starting.

## Improvements in 2.3.0
- Replaced approximate ellipse-radius overlap checks with capsule-vs-capsule contacts using closest points between oriented grain centerlines.
- Six solver passes per fixed step, smaller positional slop, and low-restitution contact impulses to reduce jitter.
- Floor and side-wall contacts now use orientation-aware capsule extents.

## Previous improvements in 2.2.0
- 2D grain contacts now use orientation-aware ellipse support radii instead of a circle-only distance threshold.
- Four positional solver passes per fixed simulation step, with a rebuilt spatial hash each pass.
- Spatial hash cell size adjusted to cover the largest grain contact distance.
- 2D grain artwork is cached as small sprites to reduce repeated gradient and shadow work while rendering dense piles.
- The grain limit remains 2,000.

## Features
- Switch between 2D and 3D.
- Throw individual rice grains; clear the scene.
- 3D camera orbit by dragging.

## Physics notes
The 2D model uses capsule-shaped rigid-body approximations for grains, spatial hashing, iterative contact correction, angular impulses, and friction. It is not a molecular simulation or a deformable-grain solver. The 3D mode remains a lightweight Three.js approximation.

## Run
Open index.html in a modern browser or publish with GitHub Pages. 3D loads Three.js from jsDelivr.
