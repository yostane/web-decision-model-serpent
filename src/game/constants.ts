export const COLUMNS = 30;
export const ROWS = 20;
export const CELL_SIZE = 24;
export const BOARD_WIDTH = COLUMNS * CELL_SIZE;
export const BOARD_HEIGHT = ROWS * CELL_SIZE;
export const BOARD_LEFT = (960 - BOARD_WIDTH) / 2;
export const BOARD_TOP = 148;
export const MOVE_INTERVAL = 190;

export const MODEL_SCHEMA = {
	expectedInputs: [{ type: "text", languages: ["en"] }],
	questions: [
		{
			id: "direction",
			type: "choice",
			prompt: `
            The input describes which way the serpent is facing, where the food is relative to its head, and which next moves are safe. Choose a safe direction that moves the serpent toward the food while avoiding walls and itself.`,
			options: [
            	{ label: "up", description: "Move toward the top of the board" },
				{
					label: "down",
            		description: "Move toward the bottom of the board",
				},
				{
					label: "left",
            		description: "Move toward the left side of the board",
				},
				{
					label: "right",
            		description: "Move toward the right side of the board",
				},
			],
		},
	],
};