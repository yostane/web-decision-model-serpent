# Experiment with different prompt types

The current prompt type is shown above the game board.

## Text based decisions

- Query parameter: `decisionInput=text` (default when omitted)
- Description: The model receives a textual description of the board and decides the next move based on it.

```typescript
const MODEL_SCHEMA = {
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
};
```

Decide input:

```typescript
function describeBoard(legalDirections: Direction[]) {
    const head = this.snake[0];
    const vertical =
        this.food.y < head.y ? "above" : this.food.y > head.y ? "below" : "";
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
```

## Coordinate based decisions

- Query parameter: `decisionInput=coordinates`
- Description: The model receives board dimensions and the serpent and food positions as coordinates.

```typescript
export const MODEL_SCHEMA = {
    expectedInputs: [{ type: "text", languages: ["en"] }],
    questions: [
        {
            id: "direction",
            type: "choice",
            prompt: `
            The grid is ${COLUMNS} columns wide and ${ROWS} rows tall.
            The field is a grid representing the game board with x and y coordinates. Choose the safest legal direction for the serpent's next move toward the food while avoiding walls and itself.`,
            options: [
                { label: "up", description: "Move one cell up (y decreases)" },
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
};
```

```typescript
private describeBoard(legalDirections: Direction[]) {
    const body = this.snake.map(({ x, y }) => `(${x}, ${y})`).join(" ");
    return [
        `The serpent is moving ${this.direction}.`,
        `Its head is at (${this.snake[0].x}, ${this.snake[0].y}).`,
        `The food is at (${this.food.x}, ${this.food.y}).`,
        `Legal next moves that avoid the walls and the serpent are: ${legalDirections.join(", ") || "none"}.`,
        "Choose one of the legal directions that moves toward the food without trapping the serpent.",
    ].join(" ");
}
```
