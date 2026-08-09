import {
	GENRES,
	type Choice,
	type ChoiceKind,
	type Genre,
	type PlayerStatus,
	type Scene,
	type StorySetup
} from './types';

/**
 * The Infinite Tales story engine.
 *
 * The engine is intentionally pure and deterministic: a tale is fully described
 * by its {@link StorySetup} plus the ordered list of choices the player has made.
 * This makes the whole experience reproducible, trivially testable, and safe to
 * run on the server without any per-session state.
 *
 * Narration is composed locally from seeded templates so the app is fully
 * playable with no external LLM/API key. A provider that swaps in a real model
 * (e.g. Google Gemini) can be layered on top without changing this contract.
 */

export const MAX_TURNS = 6;
const STARTING_HEALTH = 100;
const STARTING_GOLD = 20;

/** Deterministic PRNG (mulberry32) so a given seed always yields the same tale. */
function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return function () {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function hashString(input: string): number {
	let h = 2166136261;
	for (let i = 0; i < input.length; i++) {
		h ^= input.charCodeAt(i);
		h = Math.imul(h, 16777619);
	}
	return h >>> 0;
}

function pick<T>(rng: () => number, items: readonly T[]): T {
	return items[Math.floor(rng() * items.length)];
}

function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}

interface GenreFlavor {
	title: string;
	locations: string[];
	openings: string[];
	beats: string[];
}

const FLAVORS: Record<Genre, GenreFlavor> = {
	fantasy: {
		title: 'The Ember Crown',
		locations: [
			'the Whispering Woods',
			'the ruined keep of Aldmoor',
			'a moonlit mountain pass',
			'the Sunken Market'
		],
		openings: [
			'awakens beneath a sky streaked with dragonfire, an old map clutched tight',
			'is summoned by the last ember-priest to recover a stolen crown',
			'stumbles from a collapsing portal into a realm that remembers magic'
		],
		beats: [
			'A cloaked stranger offers a bargain that smells of sulfur and secrets.',
			'The road forks beside a shrine where stone knights weep rust-red tears.',
			'A wounded griffin blocks the path, its golden eyes fixed on {hero}.',
			'Torchlight reveals a vault door sealed by a riddle in a dead tongue.'
		]
	},
	'sci-fi': {
		title: 'Signal from Kepler Deep',
		locations: [
			'the derelict station Kepler Deep',
			'a flooded reactor corridor',
			'the cold silence of the bridge',
			'an overgrown hydroponics bay'
		],
		openings: [
			'drifts awake in a cryopod as red alarms paint the walls',
			'intercepts a distress signal no living crew could have sent',
			'is the sole waking mind aboard a ship that has quietly rewritten its mission'
		],
		beats: [
			'The ship AI speaks in {hero}\u2019s own voice, offering an impossible trade.',
			'A sealed airlock hisses; something on the far side is knocking politely.',
			'Gravity fails, and the corridor becomes a river of drifting tools and bone.',
			'A terminal reveals coordinates that should not exist this far from home.'
		]
	},
	mystery: {
		title: 'The Case of the Ninth Guest',
		locations: [
			'the fog-bound Hollowmere Manor',
			'a locked study lined with clocks',
			'the servants\u2019 rain-slick passage',
			'a greenhouse gone to seed'
		],
		openings: [
			'arrives at a dinner party where the host is already, impossibly, dead',
			'is handed a letter that predicts a murder yet to happen',
			'notices that every guest is lying about the very same missing hour'
		],
		beats: [
			'A guest presses a torn photograph into {hero}\u2019s hand and vanishes.',
			'The grandfather clock strikes thirteen, and a door appears where none was.',
			'A confession is overheard \u2014 but the voice belongs to the wrong person.',
			'Muddy footprints lead to a window that has been painted shut for years.'
		]
	},
	horror: {
		title: 'What the Lighthouse Keeps',
		locations: [
			'the salt-worn Gallows Point lighthouse',
			'a spiral stair that descends too far',
			'a keeper\u2019s log room',
			'the tide-black shore at midnight'
		],
		openings: [
			'takes the keeper\u2019s post the night after the last keeper walked into the sea',
			'follows a light that answers questions no one asked aloud',
			'reads a logbook whose final entries are written in {hero}\u2019s own hand'
		],
		beats: [
			'The lamp gutters, and in the dark the stairs breathe like a sleeping thing.',
			'A knock sounds from inside the sealed cellar, patient and wet.',
			'Every mirror shows the room a heartbeat before {hero} moves.',
			'The fog spells a name on the glass, and it is not a stranger\u2019s.'
		]
	}
};

const CHOICE_TEMPLATES: Record<
	ChoiceKind,
	{ label: string; health: number; gold: number; text: string }
> = {
	brave: {
		label: 'Charge forward with steel and nerve',
		health: -18,
		gold: 15,
		text: '{hero} meets the moment head-on. It costs blood, but fortune favors the bold.'
	},
	cautious: {
		label: 'Hold back, watch, and protect yourself',
		health: 8,
		gold: -2,
		text: '{hero} waits in the shadows, mending wounds and reading the danger before it strikes.'
	},
	cunning: {
		label: 'Talk, trick, and turn the odds',
		health: -4,
		gold: 12,
		text: '{hero} spins a clever gambit \u2014 a bargain here, a misdirection there \u2014 and slips ahead.'
	}
};

const CHOICE_ORDER: ChoiceKind[] = ['brave', 'cautious', 'cunning'];

function isGenre(value: unknown): value is Genre {
	return typeof value === 'string' && (GENRES as readonly string[]).includes(value);
}

function normalizeSetup(setup: StorySetup): Required<StorySetup> {
	const hero = (setup.hero ?? '').trim() || 'the Wanderer';
	if (!isGenre(setup.genre)) {
		throw new Error(`Unknown genre: ${String(setup.genre)}`);
	}
	const seed = setup.seed ?? hashString(`${hero}:${setup.genre}`);
	return { hero, genre: setup.genre, seed };
}

function fill(template: string, hero: string): string {
	return template.replaceAll('{hero}', hero);
}

function buildChoices(): Choice[] {
	return CHOICE_ORDER.map((id) => ({ id, label: CHOICE_TEMPLATES[id].label }));
}

/**
 * Generate the scene that results from a setup and an ordered list of choices.
 *
 * Passing an empty `choices` array yields the opening scene. Each subsequent
 * choice id advances the tale by one turn. The result is a pure function of the
 * inputs, so the same setup + choices always produce the same scene.
 */
export function generateScene(setup: StorySetup, choices: ChoiceKind[] = []): Scene {
	const { hero, genre, seed } = normalizeSetup(setup);
	const flavor = FLAVORS[genre];

	let status: PlayerStatus = {
		health: STARTING_HEALTH,
		gold: STARTING_GOLD,
		location: flavor.locations[0]
	};

	for (const choice of choices) {
		if (!CHOICE_TEMPLATES[choice]) {
			throw new Error(`Unknown choice: ${String(choice)}`);
		}
	}

	const turn = choices.length;
	const rng = mulberry32(seed + turn * 2654435761);

	// Fold the chosen actions into the player's status.
	choices.forEach((choice, index) => {
		const effect = CHOICE_TEMPLATES[choice];
		const stepRng = mulberry32(seed + (index + 1) * 40503);
		status = {
			health: clamp(status.health + effect.health, 0, STARTING_HEALTH),
			gold: Math.max(0, status.gold + effect.gold),
			location: pick(stepRng, flavor.locations)
		};
	});

	const defeated = status.health <= 0;
	const finished = defeated || turn >= MAX_TURNS;

	if (turn === 0) {
		const opening = pick(rng, flavor.openings);
		return {
			turn,
			title: flavor.title,
			narration: `In ${status.location}, ${hero} ${fill(opening, hero)}. The tale begins, and every choice will carve its own path.`,
			choices: buildChoices(),
			status,
			ended: false
		};
	}

	const lastChoice = choices[choices.length - 1];
	const consequence = fill(CHOICE_TEMPLATES[lastChoice].text, hero);

	if (finished) {
		const outcome: NonNullable<Scene['outcome']> = defeated ? 'defeat' : 'triumph';
		const ending = defeated
			? `${hero} falls in ${status.location}. The tale ends here \u2014 but every ending is only the start of another.`
			: `Against the odds, ${hero} emerges from ${status.location} with ${status.gold} gold and a story worth telling. The tale is won.`;
		return {
			turn,
			title: flavor.title,
			narration: `${consequence} ${ending}`,
			choices: [],
			status,
			ended: true,
			outcome
		};
	}

	const beat = fill(pick(rng, flavor.beats), hero);
	return {
		turn,
		title: flavor.title,
		narration: `${consequence} Now, in ${status.location}: ${beat}`,
		choices: buildChoices(),
		status,
		ended: false
	};
}
