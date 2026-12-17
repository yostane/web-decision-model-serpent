import { Scene } from "phaser";
import {
	BOARD_HEIGHT,
	BOARD_LEFT,
	BOARD_TOP,
	BOARD_WIDTH,
	CELL_SIZE,
	COLUMNS,
	MODEL_SCHEMAS,
	MOVE_INTERVAL,
	ROWS,
} from "../constants";

type Direction = "up" | "down" | "left" | "right";
type DecisionInput = keyof typeof MODEL_SCHEMAS;

interface Cell {
	x: number;
	y: number;
}

interface DecisionResult {
	label: string;
}

interface DecisionModelInstance {
	decide(input: string): Promise<Record<string, DecisionResult>>;
	destroy(): void;
}

interface DecisionModelAPI {
	availability(schema: object): Promise<string>;
	create(schema: object): Promise<DecisionModelInstance>;
}

declare global {
	interface Window {
		DecisionModel?: DecisionModelAPI;
	}
}

const DIRECTIONS: Record<Direction, Cell> = {
	up: { x: 0, y: -1 },
	down: { x: 0, y: 1 },
	left: { x: -1, y: 0 },
	right: { x: 1, y: 0 },
};

const OPPOSITE: Record<Direction, Direction> = {
	up: "down",
	down: "up",
	left: "right",
	right: "left",
};

function isDirection(value: string | undefined): value is Direction {
	return (
		value === "up" ||
		value === "down" ||
		value === "left" ||
		value === "right"
	);
}

function getDecisionInput(): DecisionInput {
	const value = new URLSearchParams(window.location.search).get(
		"decisionInput",
	);
	if (value === null || value === "text") {
		return "text";
	}
	if (value === "coordinates") {
		return "coordinates";
	}

	console.warn(
		`Unsupported decisionInput "${value}". Using text-based decisions.`,
	);
	return "text";
}

export class Game extends Scene {
	private snake: Cell[] = [];
	private food: Cell = { x: 0, y: 0 };
	private decisionInput: DecisionInput = "text";
	private direction: Direction = "right";
	private queuedDirection: Direction | undefined;
	private score = 0;
	private bestScore = 0;
	private gameOver = false;
	private decisionPending = false;
	private model: DecisionModelInstance | undefined;
	private movementTimer: Phaser.Time.TimerEvent | undefined;
	private snakeGraphics!: Phaser.GameObjects.Graphics;
	private scoreText!: Phaser.GameObjects.Text;
	private statusText!: Phaser.GameObjects.Text;
	private overlay!: Phaser.GameObjects.Container;
	private runId = 0;

	constructor() {
		super("Game");
	}

	create() {
		this.decisionInput = getDecisionInput();
		this.cameras.main.setBackgroundColor("#071411");
		this.bestScore = Number(
			localStorage.getItem("serpent-best-score") ?? 0,
		);

		this.drawBoard();
		this.createHud();
		this.createOverlay();
		this.resetGame();

		this.input.keyboard?.on("keydown", this.handleKeyDown, this);
		this.events.once("shutdown", this.shutdown, this);
		void this.initializeDecisionModel();
	}

	private drawBoard() {
		const board = this.add.graphics();
		board.fillStyle(0x0d1f1a, 1);
		board.fillRoundedRect(
			BOARD_LEFT - 2,
			BOARD_TOP - 2,
			BOARD_WIDTH + 4,
			BOARD_HEIGHT + 4,
			12,
		);
		board.lineStyle(1, 0x19352b, 0.75);
		for (let column = 0; column <= COLUMNS; column += 1) {
			const x = BOARD_LEFT + column * CELL_SIZE;
			board.lineBetween(x, BOARD_TOP, x, BOARD_TOP + BOARD_HEIGHT);
		}
		for (let row = 0; row <= ROWS; row += 1) {
			const y = BOARD_TOP + row * CELL_SIZE;
			board.lineBetween(BOARD_LEFT, y, BOARD_LEFT + BOARD_WIDTH, y);
		}
		board.lineStyle(2, 0x315747, 1);
		board.strokeRoundedRect(
			BOARD_LEFT - 2,
			BOARD_TOP - 2,
			BOARD_WIDTH + 4,
			BOARD_HEIGHT + 4,
			12,
		);
	}

	private createHud() {
		const left = this.scale.width / 8;
		const right = this.scale.width - left;

		this.add
			.text(left, 35, "SERPENT", {
				fontFamily: "Arial, sans-serif",
				fontSize: "16px",
				fontStyle: "bold",
				color: "#91a99b",
				letterSpacing: 4,
			})
			.setOrigin(0, 0.5);

		this.add
			.text(left, 72, "DECISION MODEL", {
				fontFamily: "Arial, sans-serif",
				fontSize: "30px",
				fontStyle: "bold",
				color: "#f0f7f1",
			})
			.setOrigin(0, 0.5);

		this.scoreText = this.add
			.text(right, 62, "", {
				fontFamily: "Arial, sans-serif",
				fontSize: "18px",
				fontStyle: "bold",
				color: "#d9e7dd",
				align: "right",
			})
			.setOrigin(1, 0.5);

		this.statusText = this.add
			.text(left, 112, "Preparing decision model...", {
				fontFamily: "Arial, sans-serif",
				fontSize: "13px",
				color: "#9bb6a5",
			})
			.setOrigin(0, 0.5);

		this.add
			.text(left, 130, `Prompt type: ${this.decisionInput}`, {
				fontFamily: "Arial, sans-serif",
				fontSize: "11px",
				color: "#718b7b",
			})
			.setOrigin(0, 0.5);

		this.add
			.text(
				right,
				112,
				"ARROW KEYS / WASD TO STEER  ·  SPACE TO RESTART",
				{
					fontFamily: "Arial, sans-serif",
					fontSize: "11px",
					color: "#718b7b",
					align: "right",
				},
			)
			.setOrigin(1, 0.5);

		this.snakeGraphics = this.add.graphics();

		this.add
			.text(
				left,
				this.scale.height - 32,
				"EAT THE GLOWING FRUIT. DON'T HIT THE WALLS OR YOURSELF.",
				{
					fontFamily: "Arial, sans-serif",
					fontSize: "11px",
					color: "#718b7b",
					letterSpacing: 1,
				},
			)
			.setOrigin(0, 0.5);
	}

	private createOverlay() {
		const centerX = this.scale.width / 2;
		const centerY = this.scale.height / 2;
		const shade = this.add.rectangle(
			centerX,
			BOARD_TOP + BOARD_HEIGHT / 2,
			BOARD_WIDTH,
			BOARD_HEIGHT,
			0x06100d,
			0.82,
		);
		const title = this.add
			.text(centerX, centerY - 15, "GAME OVER", {
				fontFamily: "Arial, sans-serif",
				fontSize: "38px",
				fontStyle: "bold",
				color: "#f0f7f1",
			})
			.setOrigin(0.5);
		const detail = this.add
			.text(centerX, centerY + 30, "", {
				fontFamily: "Arial, sans-serif",
				fontSize: "15px",
				color: "#9bb6a5",
				align: "center",
			})
			.setOrigin(0.5);
		this.overlay = this.add.container(0, 0, [shade, title, detail]);
		this.overlay.setVisible(false);
		this.overlay.setDepth(10);
		this.overlay.setData("detail", detail);
	}

	private resetGame() {
		this.runId += 1;
		this.movementTimer?.remove(false);
		this.movementTimer = undefined;
		this.gameOver = false;
		this.score = 0;
		this.direction = "right";
		this.queuedDirection = undefined;
		const center = {
			x: Math.floor(COLUMNS / 2),
			y: Math.floor(ROWS / 2),
		};
		this.snake = [
			{ x: center.x, y: center.y },
			{ x: center.x - 1, y: center.y },
			{ x: center.x - 2, y: center.y },
		];
		this.placeFood();
		this.overlay.setVisible(false);
		this.updateScore();
		this.drawEntities();
	}

	private async initializeDecisionModel() {
		const decisionModel = window.DecisionModel;
		if (!decisionModel) {
			this.setManualMode(
				"Decision Model unavailable · press an arrow key to play",
			);
			return;
		}

		try {
			const schema = MODEL_SCHEMAS[this.decisionInput];
			const availability = await decisionModel.availability(schema);
			if (
				availability !== "available" &&
				availability !== "downloadable"
			) {
				this.setManualMode(
					"Decision Model unavailable · press an arrow key to play",
				);
				return;
			}

			this.model = await decisionModel.create(schema);
			this.statusText.setText("Decision Model active · choosing moves");
			this.startMovement();
			void this.requestDecision();
		} catch (error) {
			console.error(
				"Could not initialize the Web Decision Model.",
				error,
			);
			this.setManualMode(
				"Decision Model failed to start · press an arrow key to play",
			);
		}
	}

	private setManualMode(message: string) {
		this.statusText.setText(message);
	}

	private startMovement() {
		this.movementTimer?.remove(false);
		this.movementTimer = undefined;
		this.movementTimer = this.time.addEvent({
			delay: MOVE_INTERVAL,
			loop: true,
			callback: this.move,
			callbackScope: this,
		});
	}

	private async requestDecision() {
		if (!this.model || this.decisionPending || this.gameOver) {
			return;
		}

		const runId = this.runId;
		this.decisionPending = true;
		const legalDirections = this.getLegalDirections();
		const input = this.describeBoard(legalDirections);

		try {
			const result = await this.model.decide(input);
			console.log("Context", input, "result", result);

			if (runId !== this.runId || this.gameOver) {
				return;
			}

			const selected = result.direction?.label;
			if (isDirection(selected) && this.isLegal(selected)) {
				this.queuedDirection = selected;
			} else {
				const safeDirection = this.getSafeDirection();
				if (safeDirection) {
					this.queuedDirection = safeDirection;
					this.statusText.setText(
						"Adjusted an unsafe model move · model still active",
					);
				}
			}
		} catch (error) {
			console.error("Web Decision Model could not choose a move.", error);
			this.model?.destroy();
			this.model = undefined;
			this.setManualMode(
				"Decision Model stopped · use the arrow keys to steer",
			);
		} finally {
			this.decisionPending = false;
			if (runId !== this.runId && this.model && !this.gameOver) {
				void this.requestDecision();
			}
		}
	}

	private describeBoard(legalDirections: Direction[]) {
		if (this.decisionInput === "coordinates") {
			const body = this.snake.map(({ x, y }) => `(${x}, ${y})`).join(" ");
			return [
				`The grid is ${COLUMNS} columns wide and ${ROWS} rows tall.`,
				`The serpent is facing ${this.direction}.`,
				`Its head is at (${this.snake[0].x}, ${this.snake[0].y}); its body from head to tail is ${body}.`,
				`The food is at (${this.food.x}, ${this.food.y}).`,
				`Legal next moves that avoid the walls and the serpent are: ${legalDirections.join(", ") || "none"}.`,
				"Choose one of the legal directions that moves toward the food without trapping the serpent.",
			].join(" ");
		}

		const head = this.snake[0];
		const vertical =
			this.food.y < head.y
				? "above"
				: this.food.y > head.y
					? "below"
					: "";
		const horizontal =
			this.food.x < head.x
				? "to the left"
				: this.food.x > head.x
					? "to the right"
					: "";
		const relativePosition =
			[vertical, horizontal].filter(Boolean).join(" and ") ||
			"at the same position as";

		return [
			`The serpent is facing ${this.direction}.`,
			`The food is ${relativePosition} the serpent's head.`,
			`Safe next moves that avoid the walls and the serpent are: ${legalDirections.join(", ") || "none"}.`,
		].join(" ");
	}

	private getLegalDirections() {
		return (Object.keys(DIRECTIONS) as Direction[]).filter((direction) =>
			this.isLegal(direction),
		);
	}

	private isLegal(direction: Direction) {
		if (direction === OPPOSITE[this.direction]) {
			return false;
		}

		const vector = DIRECTIONS[direction];
		const next = {
			x: this.snake[0].x + vector.x,
			y: this.snake[0].y + vector.y,
		};
		if (next.x < 0 || next.x >= COLUMNS || next.y < 0 || next.y >= ROWS) {
			return false;
		}

		const eating = next.x === this.food.x && next.y === this.food.y;
		const occupied = eating ? this.snake : this.snake.slice(0, -1);
		return !occupied.some((cell) => cell.x === next.x && cell.y === next.y);
	}

	private getSafeDirection() {
		return this.getLegalDirections().sort((first, second) => {
			const distance = (direction: Direction) => {
				const vector = DIRECTIONS[direction];
				return (
					Math.abs(this.snake[0].x + vector.x - this.food.x) +
					Math.abs(this.snake[0].y + vector.y - this.food.y)
				);
			};
			return distance(first) - distance(second);
		})[0];
	}

	private move() {
		if (this.gameOver) {
			return;
		}

		if (this.queuedDirection && this.isLegal(this.queuedDirection)) {
			this.direction = this.queuedDirection;
		}
		this.queuedDirection = undefined;

		const vector = DIRECTIONS[this.direction];
		const head = {
			x: this.snake[0].x + vector.x,
			y: this.snake[0].y + vector.y,
		};

		if (!this.isLegal(this.direction)) {
			this.finishGame();
			return;
		}

		const eating = head.x === this.food.x && head.y === this.food.y;
		this.snake.unshift(head);
		if (eating) {
			this.score += 10;
			this.bestScore = Math.max(this.bestScore, this.score);
			localStorage.setItem("serpent-best-score", String(this.bestScore));
			this.placeFood();
			this.updateScore();
		} else {
			this.snake.pop();
		}

		this.drawEntities();
		if (this.model) {
			void this.requestDecision();
		}
	}

	private placeFood() {
		const emptyCells: Cell[] = [];
		for (let y = 0; y < ROWS; y += 1) {
			for (let x = 0; x < COLUMNS; x += 1) {
				if (!this.snake.some((cell) => cell.x === x && cell.y === y)) {
					emptyCells.push({ x, y });
				}
			}
		}
		this.food = emptyCells[Math.floor(Math.random() * emptyCells.length)];
	}

	private drawEntities() {
		this.snakeGraphics.clear();

		this.snakeGraphics.fillStyle(0xff6a4d, 1);
		this.snakeGraphics.fillCircle(
			BOARD_LEFT + (this.food.x + 0.5) * CELL_SIZE,
			BOARD_TOP + (this.food.y + 0.5) * CELL_SIZE,
			CELL_SIZE * 0.34,
		);
		this.snakeGraphics.fillStyle(0xffb06a, 0.2);
		this.snakeGraphics.fillCircle(
			BOARD_LEFT + (this.food.x + 0.5) * CELL_SIZE,
			BOARD_TOP + (this.food.y + 0.5) * CELL_SIZE,
			CELL_SIZE * 0.55,
		);

		this.snake.forEach((cell, index) => {
			const inset = index === 0 ? 2 : 3;
			this.snakeGraphics.fillStyle(index === 0 ? 0xb5f28c : 0x6da878, 1);
			this.snakeGraphics.fillRoundedRect(
				BOARD_LEFT + cell.x * CELL_SIZE + inset,
				BOARD_TOP + cell.y * CELL_SIZE + inset,
				CELL_SIZE - inset * 2,
				CELL_SIZE - inset * 2,
				6,
			);
		});

		const head = this.snake[0];
		const eyeOffset =
			this.direction === "left" || this.direction === "right" ? 4 : 0;
		this.snakeGraphics.fillStyle(0x102016, 1);
		for (const side of [-1, 1]) {
			const eyeX =
				BOARD_LEFT +
				(head.x + 0.5) * CELL_SIZE +
				(this.direction === "left" ? -eyeOffset : eyeOffset) +
				(this.direction === "up" || this.direction === "down"
					? side * 4
					: 0);
			const eyeY =
				BOARD_TOP +
				(head.y + 0.5) * CELL_SIZE +
				(this.direction === "up"
					? -4
					: this.direction === "down"
						? 4
						: side * 4);
			this.snakeGraphics.fillCircle(eyeX, eyeY, 1.7);
		}
	}

	private updateScore() {
		this.scoreText.setText(
			`SCORE  ${String(this.score).padStart(3, "0")}     BEST  ${String(this.bestScore).padStart(3, "0")}`,
		);
	}

	private finishGame() {
		this.gameOver = true;
		this.movementTimer?.remove(false);
		this.movementTimer = undefined;
		this.overlay
			.getData("detail")
			.setText(
				`Score ${this.score}     ·     Best ${this.bestScore}\nPress SPACE to play again`,
			);
		this.overlay.setVisible(true);
	}

	private handleKeyDown(event: KeyboardEvent) {
		if (event.code === "Space" && this.gameOver) {
			this.resetGame();
			if (this.model) {
				this.startMovement();
				void this.requestDecision();
			}
			return;
		}

		const keyDirections: Record<string, Direction> = {
			ArrowUp: "up",
			KeyW: "up",
			ArrowDown: "down",
			KeyS: "down",
			ArrowLeft: "left",
			KeyA: "left",
			ArrowRight: "right",
			KeyD: "right",
		};
		const selected = keyDirections[event.code];
		if (selected && this.isLegal(selected)) {
			this.queuedDirection = selected;
			if (!this.model) {
				this.statusText.setText(
					"Keyboard steering · Web Decision Model unavailable",
				);
				if (!this.movementTimer) {
					this.startMovement();
				}
			}
		}
	}

	private shutdown() {
		this.movementTimer?.remove(false);
		this.input.keyboard?.off("keydown", this.handleKeyDown, this);
		this.model?.destroy();
		this.model = undefined;
	}
}