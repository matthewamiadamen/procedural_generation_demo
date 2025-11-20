# School of Computing
# CSC1049 Year 3 Project Proposal Form

**SECTION A**

**Project Title:** Procedurally Generated 3D Game World in Ancient Brain

| Student | ID Number |
| - | - |
| Matthew Amiadamen | 22505553 |
| Jonathan Groult | 23411326 |

**Staff Member Consulted:** Mark Humphrys

# Project Description

We propose, for our project, to create a fully 3D, procedurally generated game world running directly in the browser using JavaScript, on the Ancient Brain platform. The core idea of this is to create a dynamic world that, with every load of it, changes and offers unique terrain, regions, and gameplay interactions at every run.

The world will be constructed from a set of publicly available 3D assets, including environment objects, props, and character models. These will be combined and placed algorithmically to generate different region types such as forests, plains, mountains, or other themed biomes. We want to show the key concepts of procedural generation-terrain variation, structure placement rules, and randomization-while keeping everything lightweight and compatible with Ancient Brain's 3D engine.

The player will control a customized 3D character in first or third-person perspective. Basic physics systems will be implemented, enabling the player to jump, pick up and drop objects, throw a physics-enabled ball, and interact with the environment.

We'd like to develop the project in iterative steps, building out features in stages. Planned iterations include:
- Core world generation mechanics
- Character controller (1st/3rd person switching)
- Interaction with physics: grabbing, throwing, dropping objects
- Additional region types and asset sets
- Player customisation options
- Expanded procedural rules, dynamic environmental events

This will allow the project to run completely on Ancient Brain and be directly accessible in the browser, with no external installations.

# Division of Work

**Matthew:**
- Implement main game logic in JavaScript on Ancient Brain
- Develop the procedural generation system including terrain and region placement.
- Character controller implementation: movement, jumping, camera switching
- Add physics interactions: pick up, drop, throw objects
- Integrate 3D assets into the game world

**Jonathan:**
- Develop generation rules for region types and variation logic.
- Assist with asset integration and environmental design
- Implement character customization system
- Add iterative gameplay features: UI elements, interaction prompts, etc.
- Optimize performance on Ancient Brain and handle testing/debugging

Both of us will collaborate on testing, debugging, and documentation to ensure seamless integration of all the features.

# Programming languages

- JavaScript - core Ancient Brain scripting
- HTML/CSS - for surrounding interface elements

# Programming tools

* Ancient Brain platform
* Browser-based JavaScript development tools
* 3D asset libraries: public domain / Creative Commons
* Git / GitLab (version control)
* Blender for light adjustments of 3D assets if needed

# Learning Challenges

* Understanding how 3D rendering and physics work in Ancient Brain
* Implementing procedural generation algorithms in JavaScript
* Managing 3D assets and optimizing for browser performance
* Creating a solid character controller with camera switching
* Physics interactions handling in a lightweight environment
* Iterative feature integration and testing inside Ancient Brain sandbox

# Hardware / software platform

**Hardware:** Standard PCs or laptops.

**Software Platform:** Ancient Brain, JavaScript, HTML, CSS. Development on Windows/Linux: project runs completely in the browser.

# Special hardware / software requirements

N/A
