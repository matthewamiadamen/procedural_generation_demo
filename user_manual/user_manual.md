| | |
| - | - |
| 1.1 | Overview |
| 1.2 | System Requirements |
| 1.3 | Glossary |
| 2. | Main Menu |
| 3. | Exploring the World |
| 4. | Player Controls and Movement |

# 1. Introduction

## 1.1 Overview

This application is a browser-based 3D explorable environment that procedurally generates an infinite world in real-time. Users can explore diverse terrain and biomes using a controllable third-person character.

As the player moves, new areas of the world are generated seamlessly, allowing continuous exploration. The environment includes varying terrain, including oceans, plains, mountains and forests. The third-person camera system follows the player character, giving the player a clear view of the surrounding environment.

You the user are in control of a third-person character who is able to:
* Move as they would like to across the terrain
* Swim in the Ocean biome
* Interact with non playable characters which spawn in city biomes
* Change the seed that generates the world also

The essence of the game is to casually explore and to discover new biomes

## 1.2 System Requirements

To use this application, you will need:
* A Laptop/PC
* Modern web browser (e.g. Google Chrome, Firefox)
* A keyboard & mouse
* Internet

For the best performance possible we would also recommend a device that has 8gb of ram or ideally more as well as a dedicated graphics card

## 1.3 Glossary

* Biome: A particular type of environment in the world, determined by factors such as elevation, temperature and moisture. Each biome has a unique texture.
* Procedural Generation: Process of automatically generating terrain through mathematical algorithms.
* Chunk: A small part of the world map. The world is divided into chunks.
* Seed: The unique value used in the world generation algorithm. When a different seed is used a new world layout is generated.

# 2. Main Menu

To Launch the application the process is to:
Open your web browser
Ensure the application is running locally
Wait for the world to load
Then the main menu will appear 

This is how screen should look whilst loading, moves from world camera to player camera and block represents user before the model loads

![](./menu1.jpg)

The main menu explains all the player controls, and gives you an option to change the world seed. Enter

![](./menu2.jpg)

# 3. Exploring the World

## 3.1 Infinite Procedural Terrain

The world in this application is generated as you move around. There’s no loading screens, just keep walking and the terrain will load in around you. There are no map limits and no borders

![](./exploring.jpg)

## 3.2 Biomes

The world is filled with a variety of different biomes. Pictured below you can see the player standing on a hill, facing an ocean next to the beach with an island in the distance.

![](./biomes.jpg)

## 3.3 What to do while Exploring

Players can:
* Travel Between biomes
* Discover coastlines and islands
* Swim to new areas
* Find Cities
* Interact with npcs

# 4. Player Controls and Movement

## 4.1 Player Controls

| | |
| - | - |
| Action | Key |
| Move Forward | W |
| Move Backward | S |
| Move Left | A |
| Move Right | D |
| Jump | Space |
| Rotate Camera | Mouse Movement |

## 4.2 Player Interactions

The player can interact with NPCs in the city regions. Just press ‘T’ in a city and a nearby NPC will walk towards you.

![](./npc.jpg)

The player can also interact when located within the water biome. In this case the user enters a swimming animation and can swim through the water to a new biome

![](./swimming.jpg)

## 4.3 Camera System

Third Person camera in use in the game

To adjust your view you can;
* Move mouse to rotate camera
* Camera follows back of characters head automatically
* Position is behind for better visibility

90 Degree View:
![](./90deg.png)
