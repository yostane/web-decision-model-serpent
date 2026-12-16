import { AUTO, Game, Scale, type Types } from "phaser";
import { Game as MainGame } from "./scenes/Game";

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config: Types.Core.GameConfig = {
	type: AUTO,
	width: 960,
	height: 720,
	parent: "game-container",
	backgroundColor: "#071411",
	scale: {
		mode: Scale.FIT,
		autoCenter: Scale.CENTER_BOTH,
	},
	scene: [MainGame],
};

const StartGame = (parent: string) => {
	return new Game({ ...config, parent });
};

export default StartGame;