export const GENRES = ['fantasy', 'sci-fi', 'mystery', 'horror'] as const;

export type Genre = (typeof GENRES)[number];

/** How a tale begins: the hero, the world it is set in, and a seed for reproducibility. */
export interface StorySetup {
	hero: string;
	genre: Genre;
	seed?: number;
}

/** A single action the player can take to advance the tale. */
export interface Choice {
	/** Stable identifier used to advance the story. */
	id: ChoiceKind;
	label: string;
}

export type ChoiceKind = 'brave' | 'cautious' | 'cunning';

export interface PlayerStatus {
	health: number;
	gold: number;
	location: string;
}

/** A rendered beat of the story: what happened, where things stand, and what to do next. */
export interface Scene {
	turn: number;
	title: string;
	narration: string;
	choices: Choice[];
	status: PlayerStatus;
	ended: boolean;
	outcome?: 'triumph' | 'defeat';
}
