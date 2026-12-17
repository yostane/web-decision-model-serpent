# Prompt API

The Prompt API lets a web page send natural language requests to Gemini Nano, the foundation model built into Chrome. Like the Web Decision Model, it runs locally in the browser.

This document is extracted from the [Chrome for Developers Prompt API documentation](https://developer.chrome.com/docs/ai/prompt-api) (last updated October 21, 2026). Code samples are kept as published, except that multi-line strings were changed to template literals so they are valid JavaScript.

## Status

Explainer: [webmachinelearning/prompt-api](https://github.com/webmachinelearning/prompt-api).

| Feature             | Web                                                                                         | Extensions | Chrome Status                                             |
| ------------------- | ------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------- |
| Prompt API          | Chrome 148                                                                                  | Chrome 138 | [View](https://chromestatus.com/feature/5134603979063296) |
| Sampling parameters | [Origin trial](https://developer.chrome.com/origintrials/#/view_trial/4469259680211795969) | Chrome 148 | [View](https://chromestatus.com/feature/6325545693478912) |

> On the web, use the `samplingMode` parameter with preset enum values. Chrome Extensions still support the legacy sampling parameters (`topK`, `temperature`) and `LanguageModel.params()`.

> Use the [`@types/dom-chromium-ai`](https://www.npmjs.com/package/@types/dom-chromium-ai) npm package to get TypeScript typings for the Prompt API and the other built-in AI APIs.

## Hardware requirements

The Prompt API works in Chrome when the following conditions are met:

- Operating system: Windows 10 or 11; macOS 13+ (Ventura and later); Linux; or ChromeOS (Platform 16389.0.0 and later) on Chromebook Plus devices. Chrome for Android, iOS, and ChromeOS on non-Chromebook Plus devices are not yet supported.
- Storage: At least 22 GB of free space on the volume that contains the Chrome profile. If free space falls below 10 GB, the model is removed and downloaded again once the requirements are met. The current model size is shown at `chrome://on-device-internals`.
- GPU or CPU: the model can run on either.
  - GPU: strictly more than 4 GB of VRAM.
  - CPU: 16 GB of RAM or more and 4 CPU cores or more.
  - Audio input requires a GPU.
- Network: unlimited data or an unmetered connection, needed only for the initial model download. Later use works offline, and no data is sent to Google or any third party.

## Check availability and download the model

The API is built into Chrome, but the model is downloaded separately the first time an origin uses it. Call `LanguageModel.availability()` to know whether the model is ready.

```javascript
const availability = await LanguageModel.availability({
  // The same options in `prompt()` or `promptStreaming()`
});
```

> Always pass the same options to `availability()` that you use in `prompt()` or `promptStreaming()`. Some models may not support certain modalities or languages.

To trigger the download and create the model, check for [user activation](https://developer.chrome.com/docs/ai/get-started#user-activation), then call `create()`:

```javascript
const session = await LanguageModel.create({
  monitor(m) {
    m.addEventListener('downloadprogress', (e) => {
      console.log(`Downloaded ${e.loaded * 100}%`);
    });
  },
});
```

If `availability()` returned `downloading`, listen for download progress and [inform the user](https://developer.chrome.com/docs/ai/inform-users-of-model-download), because the download may take time.

## Create a session

```javascript
const session = await LanguageModel.create();
```

The options object of `create()` accepts a `signal` field. Aborting that `AbortSignal` destroys the session.

```javascript
const controller = new AbortController();
stopButton.onclick = () => controller.abort();

const session = await LanguageModel.create({
  signal: controller.signal,
});
```

## Sampling parameters

Sampling controls how predictable or creative the responses are.

- Web: use the `samplingMode` option, which takes descriptive enum values.
- Chrome Extensions: use the legacy numeric parameters (`topK`, `temperature`) and `LanguageModel.params()`.

### Web sampling mode

Pass `samplingMode` to `LanguageModel.create()` or `LanguageModel.availability()`. Supported values:

- `"most-predictable"`: highest determinism and predictability.
- `"predictable"`: predictable output with minimal variation.
- `"slightly-predictable"`: slightly predictable output.
- `"balanced"`: balance between predictability and creativity (typical default).
- `"slightly-creative"`: slightly varied output.
- `"creative"`: creative and varied output.
- `"most-creative"`: maximum variability.

```javascript
// Available on the web with the Sampling Parameters Origin Trial enabled
const session = await LanguageModel.create({
  samplingMode: 'creative',
});

// The configured sampling mode is exposed on the session instance
console.log(session.samplingMode);
// "creative"
```

### Sampling parameters for Chrome Extensions

`LanguageModel.params()` returns `defaultTopK`, `maxTopK`, `defaultTemperature`, and `maxTemperature`.

```javascript
// Only available in Chrome Extensions
const params = await LanguageModel.params();
// {defaultTopK: 3, maxTopK: 128, defaultTemperature: 1, maxTemperature: 2}

// Initializing a new session in extensions must either specify both `topK` and
// `temperature` or neither of them.
const slightlyHighTemperatureSession = await LanguageModel.create({
  temperature: Math.min(params.defaultTemperature * 1.2, params.maxTemperature),
  topK: params.defaultTopK,
});

console.log(slightlyHighTemperatureSession.temperature);
console.log(slightlyHighTemperatureSession.topK);
```

## Add context with initial prompts

`initialPrompts` gives the model context, such as a system prompt or previous turns of a conversation (for example to resume a stored session after a browser restart).

```javascript
const session = await LanguageModel.create({
  initialPrompts: [
    { role: 'system', content: 'You are a helpful and friendly assistant.' },
    { role: 'user', content: 'What is the capital of Italy?' },
    { role: 'assistant', content: 'The capital of Italy is Rome.' },
    { role: 'user', content: 'What language is spoken there?' },
    {
      role: 'assistant',
      content: 'The official language of Italy is Italian. [...]',
    },
  ],
});
```

### Constrain responses with a prefix

A prompt can include `"assistant"` messages to elaborate on the model's previous responses:

```javascript
const followup = await session.prompt([
  {
    role: "user",
    content: "I'm nervous about my presentation tomorrow"
  },
  {
    role: "assistant",
    content: "Presentations are tough!"
  }
]);
```

To prefill the start of the response and guide its format, add `prefix: true` to the trailing `"assistant"` message:

````javascript
const characterSheet = await session.prompt([
  {
    role: 'user',
    content: 'Create a TOML character sheet for a gnome barbarian',
  },
  {
    role: 'assistant',
    content: '```toml\n',
    prefix: true,
  },
]);
````

## Expected inputs and outputs

Set `expectedInputs` and `expectedOutputs` when creating the session.

- `type`: the modality.
  - `expectedInputs`: `text`, `image`, or `audio`.
  - `expectedOutputs`: `text` only.
- `languages`: the expected languages. Supported: `"en"`, `"ja"`, `"es"`, `"de"`, `"fr"`.
  - For `expectedInputs`, set the system prompt language and one or more user prompt languages.
  - Set one or more `expectedOutputs` languages.

```javascript
const session = await LanguageModel.create({
  expectedInputs: [
    { type: "text", languages: ["en" /* system prompt */, "ja" /* user prompt */] }
  ],
  expectedOutputs: [
    { type: "text", languages: ["ja"] }
  ]
});
```

An unsupported input or output can raise a `"NotSupportedError"` `DOMException`.

## Multimodal capabilities

Supported input types:

- Audio: `AudioBuffer`, `ArrayBufferView`, `ArrayBuffer`, `Blob`.
- Visual: `HTMLImageElement`, `SVGImageElement`, `HTMLVideoElement` (uses the frame at the current position), `HTMLCanvasElement`, `ImageBitmap`, `OffscreenCanvas`, `VideoFrame`, `Blob`, `ImageData`.

Demos: [Mediarecorder Audio Prompt](https://chrome.dev/web-ai-demos/mediarecorder-audio-prompt) and [Canvas Image Prompt](https://chrome.dev/web-ai-demos/canvas-image-prompt/).

This example compares two images (a `Blob` and an `HTMLCanvasElement`), then lets the user answer with an audio recording (`AudioBuffer`):

```javascript
const session = await LanguageModel.create({
  expectedInputs: [
    { type: "text", languages: ["en"] },
    { type: "audio" },
    { type: "image" },
  ],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
});

const referenceImage = await (await fetch("reference-image.jpeg")).blob();
const userDrawnImage = document.querySelector("canvas");

const response1 = await session.prompt([
  {
    role: "user",
    content: [
      {
        type: "text",
        value:
          "Give a helpful artistic critique of how well the second image matches the first:",
      },
      { type: "image", value: referenceImage },
      { type: "image", value: userDrawnImage },
    ],
  },
]);
console.log(response1);

const audioBuffer = await captureMicrophoneInput({ seconds: 10 });

const response2 = await session.prompt([
  {
    role: "user",
    content: [
      { type: "text", value: "My response to your critique:" },
      { type: "audio", value: audioBuffer },
    ],
  },
]);
console.log(response2);
```

## Append messages

`append()` adds context to the session after creation, so the model can start processing it before the actual `prompt()` call. Its promise fulfills once the prompt has been validated, processed, and appended, and rejects if it cannot be appended.

```javascript
const session = await LanguageModel.create({
  initialPrompts: [
    {
      role: 'system',
      content:
        'You are a skilled analyst who correlates patterns across multiple images.',
    },
  ],
  expectedInputs: [{ type: 'image' }],
});

fileUpload.onchange = async () => {
  await session.append([
    {
      role: 'user',
      content: [
        {
          type: 'text',
          value: `Here's one image. Notes: ${fileNotesInput.value}`,
        },
        { type: 'image', value: fileUpload.files[0] },
      ],
    },
  ]);
};

analyzeButton.onclick = async (e) => {
  analysisResult.textContent = await session.prompt(userQuestionInput.value);
};
```

## Structured output with a JSON Schema

Pass a JSON Schema in the `responseConstraint` option of `prompt()` or `promptStreaming()` to get [structured output](https://developer.chrome.com/docs/ai/structured-output-for-prompt-api). The response is a string to parse with `JSON.parse()`.

```javascript
const session = await LanguageModel.create();

const schema = {
  "type": "boolean"
};

const post = `Mugs and ramen bowls, both a bit smaller than intended, but that
happens with reclaim. Glaze crawled the first time around, but pretty happy
with it after refiring.`;

const result = await session.prompt(
  `Is this post about pottery?\n\n${post}`,
  {
    responseConstraint: schema,
  }
);
console.log(JSON.parse(result));
// true
```

The schema (or regular expression) is sent to the model as part of the message and uses some of the context window. Measure it by passing `responseConstraint` to `session.measureContextUsage()`. To avoid this, set `omitResponseConstraintInput: true` and describe the expected format in the prompt:

```javascript
const result = await session.prompt(`
  Summarize this feedback into a rating between 0-5. Only output a JSON
  object { rating }, with a single property whose value is a number:
  The food was delicious, service was excellent, will recommend.
`, { responseConstraint: schema, omitResponseConstraintInput: true });
```

## Prompt the model

### Request-based output

`prompt()` returns the full response once it is available. Use it for short results.

```javascript
// Start by checking if it's possible to create a session based on the
// availability of the model, and the characteristics of the device.
const available = await LanguageModel.availability({
  expectedInputs: [{type: 'text', languages: ['en']}],
  expectedOutputs: [{type: 'text', languages: ['en']}],
});

if (available !== 'unavailable') {
  const session = await LanguageModel.create();

  // Prompt the model and wait for the whole result to come back.
  const result = await session.prompt('Write me a poem!');
  console.log(result);
}
```

### Streamed output

`promptStreaming()` returns a `ReadableStream` of partial results. Use it for longer responses.

```javascript
const available = await LanguageModel.availability({
  expectedInputs: [{type: 'text', languages: ['en']}],
  expectedOutputs: [{type: 'text', languages: ['en']}],
});
if (available !== 'unavailable') {
  const session = await LanguageModel.create();

  // Prompt the model and stream the result:
  const stream = session.promptStreaming('Write me an extra-long poem!');
  for await (const chunk of stream) {
    console.log(chunk);
  }
}
```

### Stop prompting

Both `prompt()` and `promptStreaming()` accept a `signal` field in their second parameter.

```javascript
const controller = new AbortController();
stopButton.onclick = () => controller.abort();

const result = await session.prompt('Write me a poem!', {
  signal: controller.signal,
});
```

## Session management

A session keeps the conversation context: previous interactions are taken into account by later prompts until the context window is full.

```javascript
console.log(`${session.contextUsage}/${session.contextWindow}`);
```

When a prompt overflows the context window, the oldest prompt/response pairs are removed one at a time until the new prompt fits. The system prompt is never removed. Detect this with the `contextoverflow` event:

```javascript
session.addEventListener("contextoverflow", () => {
  console.log("We've gone past the context window, and some inputs will be dropped!");
});
```

If not enough tokens can be freed, `prompt()` or `promptStreaming()` fails with a `QuotaExceededError` and nothing is removed. The error has:

- `requested`: how many tokens the input consists of.
- `contextWindow`: how many tokens were available.

See also [session management best practices](https://developer.chrome.com/docs/ai/session-management).

### Clone a session

`clone()` forks the conversation, keeping its context and initial prompts. It accepts an optional `signal` to destroy the clone.

```javascript
const controller = new AbortController();
stopButton.onclick = () => controller.abort();

const clonedSession = await session.clone({
  signal: controller.signal,
});
```

### Terminate a session

`destroy()` frees resources. A destroyed session cannot be used and any ongoing execution is aborted. Creating a session can take time, so keep it if you prompt often.

```javascript
await session.prompt(
  "You are a friendly, helpful assistant specialized in clothing choices."
);

session.destroy();

// The promise is rejected with an error explaining that
// the session is destroyed.
await session.prompt(
  `What should I wear today? It is sunny, and I am choosing between a t-shirt
  and a polo.`
);
```

## Permissions policy, iframes, and Web Workers

By default, the Prompt API is available only to top-level windows and their same-origin iframes. Cross-origin iframes can be granted access with the `allow` attribute:

```html
<!--
  The hosting site at https://main.example.com can grant a cross-origin iframe
  at https://cross-origin.example.com/ access to the Prompt API by
  setting the `allow="language-model"` attribute.
-->
<iframe src="https://cross-origin.example.com/" allow="language-model"></iframe>
```

The Prompt API is not available in Web Workers.

## Demos and resources

- [Prompt API playground](https://chrome.dev/web-ai-demos/prompt-api-playground/)
- [Mediarecorder Audio Prompt](https://chrome.dev/web-ai-demos/mediarecorder-audio-prompt)
- [Canvas Image Prompt](https://chrome.dev/web-ai-demos/canvas-image-prompt/)
- [Chrome Extension sample](https://github.com/GoogleChrome/chrome-extensions-samples/tree/main/functional-samples/ai.gemini-on-device)
- [Explainer and issues](https://github.com/webmachinelearning/prompt-api)

## Differences with the Web Decision Model

This section is not part of the Chrome documentation. It summarizes how the two APIs differ for this project (see [web-decision-model.md](./web-decision-model.md)).

| Aspect          | Web Decision Model (`DecisionModel`)                              | Prompt API (`LanguageModel`)                                                  |
| --------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Setup           | Schema of `questions` passed to `availability()` and `create()`   | Options (`initialPrompts`, `expectedInputs`, `samplingMode`, ...) passed to `availability()` and `create()` |
| Call            | `model.decide(input)`                                             | `session.prompt(input, { responseConstraint })` or `promptStreaming()`        |
| Output          | Object keyed by question id, with `label`, `confidence`, `probabilities` (and `score` for score questions) | Free text, or a JSON string matching `responseConstraint` (parse with `JSON.parse()`) |
| Confidence      | Built in                                                          | Not provided                                                                  |
| Conversation    | Each `decide()` call is independent                               | The session keeps history; it uses the context window and old turns are dropped on overflow |
| Getting a move  | A `choice` question with `up`/`down`/`left`/`right` options       | A JSON Schema such as `{ "type": "string", "enum": ["up", "down", "left", "right"] }` |
