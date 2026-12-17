export const WINDOW_WIDTH = 960;
export const WINDOW_HEIGHT = 720;
export const COLUMNS = 10;
export const ROWS = 10;
export const CELL_SIZE = 40;
export const BOARD_WIDTH = COLUMNS * CELL_SIZE;
export const BOARD_HEIGHT = ROWS * CELL_SIZE;
export const BOARD_LEFT = (WINDOW_WIDTH - BOARD_WIDTH) / 2;
export const BOARD_TOP = 148;
export const MOVE_INTERVAL = 190;

export const MODEL_SCHEMAS = {
	text: {
		expectedInputs: [{ type: "text", languages: ["en"] }],
		questions: [
			{
				id: "direction",
				type: "choice",
				prompt: `
            The input describes which way the serpent is facing, where the food is relative to its head, and which next moves are safe. Choose a safe direction that moves the serpent toward the food while avoiding walls and itself.`,
				options: [
					{
						label: "up",
						description: "Move toward the top of the board",
					},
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
	},
	coordinates: {
		expectedInputs: [{ type: "text", languages: ["en"] }],
		questions: [
			{
				id: "direction",
				type: "choice",
				prompt: `
            The input describes the game board using x and y coordinates. Choose the safest legal direction for the serpent's next move toward the food while avoiding walls and itself.`,
				options: [
					{
						label: "up",
						description: "Move one cell up (y decreases)",
					},
					{
						label: "down",
						description: "Move one cell down (y increases)",
					},
					{
						label: "left",
						description: "Move one cell left (x decreases)",
					},
					{
						label: "right",
						description: "Move one cell right (x increases)",
					},
				],
			},
		],
	},
};