# Project Infinity — Rice Lab

**Version: 2.1.0**

A rice-grain physics sandbox with 2D and 3D modes.

## Improvements in 2.1.0
- Increased the 2D grain limit to 2,000.
- Rebuilt the 2D spatial hash during each of three position-solver passes.
- Reduced collision-cell size and softened contact impulses to reduce jitter and overlap.
- Pointer-created grains now respect the same limit as button-created grains.

## Features
- Switch between 2D and 3D.
- Throw individual rice grains; clear the scene.
- 3D camera orbit by dragging.

## Physics notes
Both modes are real-time approximations. 2D uses fixed-step integration and a spatial hash with iterative positional correction. 3D uses Three.js ellipsoid meshes and simplified collision impulses. These are not full rigid-body granular-material solvers.

## Run
Open index.html in a modern browser or publish with GitHub Pages. 3D loads Three.js from jsDelivr.
