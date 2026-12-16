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

## Web Decision models

The web decision model runs withing the browser environment.
It is still experimental but works on Chrome and Opera browsers as of December 2026.

This sample code serves as a document for the decision model API. It is taken from [explainers-by-googlers/decisions-api](https://github.com/explainers-by-googlers/decisions-api).

```javascript
// 1. Define the filter schema for a hotel search UI
const schema = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  questions: [
    {
      id: "pet_friendly",
      type: "boolean",
      prompt: "Does the traveler require pet-friendly accommodations?",
    },
    {
      id: "property_type",
      type: "choice",
      prompt: "Which property type best matches the traveler's request?",
      options: [
        {
          label: "hotel",
          description: "Standard hotel, resort, or boutique inn",
        },
        {
          label: "rental",
          description: "Entire apartment, house, or cabin rental",
        },
        { label: "hostel", description: "Shared dormitory or budget hostel" },
        { label: "any", description: "No specific property type mentioned" },
      ],
    },
    {
      id: "price_tier",
      type: "score",
      prompt: "Rate the target price tier from 0 (budget) to 3 (luxury).",
      options: [
        { label: "0", description: "Budget or inexpensive stay" },
        { label: "1", description: "Moderate or mid-range price" },
        { label: "2", description: "Upscale or premium property" },
        { label: "3", description: "Luxury or five-star resort" },
      ],
    },
  ],
};

const status = await DecisionModel.availability(schema);

if (status === "available" || status === "downloadable") {
  const model = await DecisionModel.create(schema);

  // 2. Evaluate the user's natural-language query in a single local pass
  const query = document.querySelector("#search-input").value;
  // e.g., "dog-friendly hotel downtown that won't break the bank"
  const result = await model.decide(query);

  // 3. Inspect the result object (keyed by question id)
  // {
  //   pet_friendly: {
  //     id: "pet_friendly", label: "true", confidence: 0.96,
  //     probabilities: { true: 0.98, false: 0.02 }
  //   },
  //   property_type: {
  //     id: "property_type", label: "hotel", confidence: 0.92,
  //     probabilities: {
  //       hotel: 0.94,
  //       rental: 0.03,
  //       hostel: 0.01,
  //       any: 0.02
  //     }
  //   },
  //   price_tier: {
  //     id: "price_tier", label: "0", score: 0.24, confidence: 0.76,
  //     probabilities: { "0": 0.88, "1": 0.04, "2": 0.04, "3": 0.04 }
  //   }
  // }

  // Apply confident filter selections; show suggested filter chips when ambiguous
  if (result.pet_friendly.confidence > 0.85) {
    setPetFilter(result.pet_friendly.label === "true");
  }
  if (result.property_type.confidence > 0.85) {
    setPropertyFilter(result.property_type.label, result.price_tier.score);
  } else {
    showSuggestedFilterChips(result.property_type.probabilities);
  }

  model.destroy();
}
```
