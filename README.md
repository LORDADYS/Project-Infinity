# Project Infinity — Rice Lab

A minimal rice-grain physics sandbox.

## What it does
- Throw one rice grain into the scene.
- Watch grains fall, rotate, collide, and settle into a pile.
- Clear the scene and start again.

## Physics model
A lightweight 2D rigid-body approximation implemented with Canvas:
- gravity and fixed-step integration;
- grain-shaped rendering and individual rotation;
- local spatial-grid collision checks;
- approximate grain-to-grain and grain-to-floor contact;
- restitution and friction-like damping.

This is an interactive approximation, not a full granular-material solver. The model is intentionally dependency-free and runs in a modern browser.

## Run
Open index.html in a browser or publish the repository with GitHub Pages.
