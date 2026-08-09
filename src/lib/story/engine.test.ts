import { describe, expect, it } from 'vitest';
import { MAX_TURNS, generateScene } from './engine';
import type { ChoiceKind, StorySetup } from './types';

const setup: StorySetup = { hero: 'Mira', genre: 'fantasy', seed: 42 };

describe('generateScene', () => {
	it('produces an opening scene at turn 0 with three choices and full health', () => {
		const scene = generateScene(setup, []);
		expect(scene.turn).toBe(0);
		expect(scene.ended).toBe(false);
		expect(scene.choices).toHaveLength(3);
		expect(scene.status.health).toBe(100);
		expect(scene.narration).toContain('Mira');
	});

	it('is deterministic: same inputs yield identical scenes', () => {
		const a = generateScene(setup, ['brave', 'cunning']);
		const b = generateScene(setup, ['brave', 'cunning']);
		expect(a).toEqual(b);
	});

	it('advances the turn counter with each choice', () => {
		expect(generateScene(setup, ['cautious']).turn).toBe(1);
		expect(generateScene(setup, ['cautious', 'brave']).turn).toBe(2);
	});

	it('applies choice effects to health and gold', () => {
		const opening = generateScene(setup, []);
		const afterBrave = generateScene(setup, ['brave']);
		// Brave costs health but earns gold.
		expect(afterBrave.status.health).toBeLessThan(opening.status.health);
		expect(afterBrave.status.gold).toBeGreaterThan(opening.status.gold);
	});

	it('ends the tale in triumph after reaching the turn limit', () => {
		const choices: ChoiceKind[] = Array.from({ length: MAX_TURNS }, () => 'cautious');
		const scene = generateScene(setup, choices);
		expect(scene.turn).toBe(MAX_TURNS);
		expect(scene.ended).toBe(true);
		expect(scene.outcome).toBe('triumph');
		expect(scene.choices).toHaveLength(0);
	});

	it('ends the tale in defeat when health is exhausted', () => {
		// Repeated brave choices drain 18 health each; enough of them kill the hero.
		const choices: ChoiceKind[] = Array.from({ length: 6 }, () => 'brave');
		const scene = generateScene({ hero: 'Doomed', genre: 'horror', seed: 1 }, choices);
		expect(scene.status.health).toBe(0);
		expect(scene.ended).toBe(true);
		expect(scene.outcome).toBe('defeat');
	});

	it('defaults an empty hero name and derives a stable seed', () => {
		const a = generateScene({ hero: '  ', genre: 'sci-fi' }, ['brave']);
		const b = generateScene({ hero: '', genre: 'sci-fi' }, ['brave']);
		expect(a.narration).toContain('the Wanderer');
		expect(a).toEqual(b);
	});

	it('throws on an unknown genre', () => {
		// @ts-expect-error deliberately invalid genre
		expect(() => generateScene({ hero: 'X', genre: 'western' }, [])).toThrow(/genre/i);
	});

	it('throws on an unknown choice', () => {
		// @ts-expect-error deliberately invalid choice
		expect(() => generateScene(setup, ['flee'])).toThrow(/choice/i);
	});
});
