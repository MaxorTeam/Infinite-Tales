import { json, type RequestHandler } from '@sveltejs/kit';
import { generateScene } from '$lib/story/engine';
import { GENRES, type ChoiceKind, type Genre } from '$lib/story/types';

interface StoryRequest {
	hero?: string;
	genre?: Genre;
	seed?: number;
	choices?: ChoiceKind[];
}

/**
 * Advance an Infinite Tales story. The engine is pure, so the client sends the
 * full setup plus the ordered list of choices made so far and receives the
 * resulting scene. No server-side session state is required.
 */
export const POST: RequestHandler = async ({ request }) => {
	let body: StoryRequest;
	try {
		body = (await request.json()) as StoryRequest;
	} catch {
		return json({ message: 'Invalid JSON body.' }, { status: 400 });
	}

	const genre = body.genre;
	if (!genre || !(GENRES as readonly string[]).includes(genre)) {
		return json({ message: `genre must be one of: ${GENRES.join(', ')}` }, { status: 400 });
	}

	try {
		const scene = generateScene(
			{ hero: body.hero ?? '', genre, seed: body.seed },
			body.choices ?? []
		);
		return json(scene);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Failed to generate scene.';
		return json({ message }, { status: 400 });
	}
};
