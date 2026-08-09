# Infinite-Tales

A Choose Your Own Adventure text RPG, dynamically narrated for you. Build a hero,
pick a world, and let every choice carve out a tale that is uniquely your own.

Built with **SvelteKit + Svelte 5**, **TypeScript**, and **Tailwind CSS + DaisyUI**.

The story engine is fully self-contained and deterministic, so the app is playable
out of the box with **no API keys or external services required**.

## Requirements

- Node.js `>= 20` (developed on Node 22)
- npm (bundled with Node)

## Getting started

```bash
npm install        # install dependencies
npm run dev        # start the dev server at http://localhost:5173
```

Then open http://localhost:5173, name your hero, choose a world, and begin your tale.

## Scripts

| Command           | Description                                            |
| ----------------- | ------------------------------------------------------ |
| `npm run dev`     | Start the Vite dev server (http://localhost:5173)      |
| `npm run build`   | Build the production server (`@sveltejs/adapter-node`) |
| `npm run preview` | Preview the production build                           |
| `npm run start`   | Run the built production server (`node build`)         |
| `npm run check`   | Type-check with `svelte-check`                         |
| `npm run lint`    | Check formatting (Prettier) and lint (ESLint)          |
| `npm run format`  | Auto-format the codebase with Prettier                 |
| `npm run test`    | Run unit tests with Vitest                             |

## Project structure

```
src/
  lib/story/        # pure, deterministic story engine + unit tests
    engine.ts
    engine.test.ts
    types.ts
  routes/
    +page.svelte    # interactive game UI
    api/story/      # POST endpoint that advances a tale
static/             # static assets (favicon)
```

## How it works

A tale is fully described by its setup (hero, genre, seed) plus the ordered list of
choices made so far. The engine (`src/lib/story/engine.ts`) is a pure function of
those inputs, which keeps the server stateless and the whole experience reproducible
and easy to test. Narration is composed locally from seeded templates; a real LLM
provider (e.g. Google Gemini) can be layered on top without changing this contract.

## License

See the upstream project for licensing. This scaffold is provided for development.
