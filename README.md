# Project Infinity — Rice Lab

**Version: 2.0.0**

A minimal rice-grain physics sandbox with 2D and 3D modes.

## Features
- Switch between 2D and 3D simulation.
- Throw individual rice grains into the scene.
- Watch grains fall, rotate, collide and settle.
- Clear the scene and start again.
- Drag inside the 3D viewport to orbit the camera.

## Physics
2D uses a fixed-step Canvas approximation with gravity, rotation, spatial-grid collision checks, restitution and damping.

3D uses Three.js ellipsoid meshes with volume appearance, gravity, angular motion, floor and boundary contacts, and approximate pairwise collision impulses. The 3D solver is a lightweight approximation rather than a full industrial granular-material solver.

## Version
The current site version is **2.0.0**.

## Run
Open index.html in a modern browser or publish with GitHub Pages. The 3D mode loads Three.js from jsDelivr.
