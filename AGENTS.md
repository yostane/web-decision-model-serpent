# Agents instructions

This game is a clone of the classic Snake game.
In the following, the snake will be called serpent.
Its particularity is that is showcases the use of Web Decision Models to control the snake's movements.

## Game rules

- The game area is played on a grid.
- There is one piece of food on the grid at a time.
- The serpent moves around the grid to collect food.
- The serpent can move by 1 cell at a time in four directions: up, down, left, and right.
- The serpent moves automatically in the current facing direction at a constant speed.
- The serpent grows in length each time it eats food.
- The game ends if the serpent collides with itself or the grid boundaries.

## Running the game

- Open the app from it's url
- The game starts immediately and the serpent movement is controlled by the Web Decision Model.

## Technical aspects

- Phaser 4 game framework is used for rendering and game logic.
- Bun is used to handle packages.
- The Web Decision Model is used to control the serpent's movements.
- The Prompt API is being explored as an alternative way to control the serpent, to compare it with the Web Decision Model (see [Prompt API](#prompt-api)).
- The user can choose different styles of prompts for the Web Decision Model in [the prompt types documentation](./docs/prompt-types.md). Use query param: decisionInput. The different values can be found in the documentation.

The project was created using `bun create @phaserjs/game@latest` with the following options:

- Enter Project Name: ... Decision API Serpent Demo
- Select Option: » Web Bundler (Vite, Bun, Webpack, Remix, ESBuild, Parcel, Rollup or ImportMap)
- Select Template: » vite
- Minimal or Complete Project: » Minimal (Single Phaser Scene)
- Select Development Language: » TypeScript

## Web Decision models

The Web Decision Model runs in the browser. It is experimental and, as of December 2026, works in Chrome and Opera.

See [docs/web-decision-model.md](docs/web-decision-model.md) for an API example adapted from [explainers-by-googlers/decisions-api](https://github.com/explainers-by-googlers/decisions-api).

## Prompt API

The project also experiments with Chrome's Prompt API (`LanguageModel`) to compare it with the Web Decision Model. The Prompt API sends natural language prompts to Gemini Nano, which runs locally in Chrome (web since Chrome 148). Unlike the Web Decision Model, it returns free text or a JSON string constrained by a JSON Schema (`responseConstraint`), without confidence scores, and its sessions keep conversation history.

See [docs/prompt-api.md](docs/prompt-api.md) for the API reference extracted from [the Chrome documentation](https://developer.chrome.com/docs/ai/prompt-api), including a comparison table with the Web Decision Model. Rely on this document when writing Prompt API code.

## Hosting

GitHub CI is used to automatically build and deploy the project in GitHub Pages.
