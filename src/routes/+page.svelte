<script lang="ts">
	import { GENRES, type ChoiceKind, type Genre, type Scene } from '$lib/story/types';

	const GENRE_LABELS: Record<Genre, string> = {
		fantasy: 'Fantasy',
		'sci-fi': 'Sci-Fi',
		mystery: 'Mystery',
		horror: 'Horror'
	};

	let hero = $state('');
	let genre = $state<Genre>('fantasy');
	let choices = $state<ChoiceKind[]>([]);
	let scene = $state<Scene | null>(null);
	let loading = $state(false);
	let error = $state<string | null>(null);

	let started = $derived(scene !== null);

	async function advance(nextChoices: ChoiceKind[]) {
		loading = true;
		error = null;
		try {
			const res = await fetch('/api/story', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ hero, genre, choices: nextChoices })
			});
			if (!res.ok) {
				const detail = (await res.json().catch(() => null)) as { message?: string } | null;
				throw new Error(detail?.message ?? `Request failed (${res.status})`);
			}
			scene = (await res.json()) as Scene;
			choices = nextChoices;
		} catch (e) {
			error = e instanceof Error ? e.message : 'Something went wrong.';
		} finally {
			loading = false;
		}
	}

	function startTale(event: SubmitEvent) {
		event.preventDefault();
		advance([]);
	}

	function chooseAction(kind: ChoiceKind) {
		advance([...choices, kind]);
	}

	function resetTale() {
		scene = null;
		choices = [];
		error = null;
	}
</script>

<svelte:head>
	<title>Infinite Tales</title>
</svelte:head>

<main class="min-h-screen bg-gradient-to-b from-base-300 to-base-100 px-4 py-10">
	<div class="mx-auto flex max-w-2xl flex-col gap-6">
		<header class="text-center">
			<h1
				class="bg-gradient-to-r from-primary to-secondary bg-clip-text text-5xl font-bold text-transparent"
			>
				Infinite Tales
			</h1>
			<p class="mt-2 text-base-content/70">
				A Choose Your Own Adventure text RPG, dynamically narrated for you.
			</p>
		</header>

		{#if error}
			<div role="alert" class="alert alert-error">
				<span>{error}</span>
			</div>
		{/if}

		{#if !started}
			<form class="card bg-base-100 shadow-xl" onsubmit={startTale}>
				<div class="card-body gap-4">
					<h2 class="card-title">Shape your tale</h2>

					<label class="form-control">
						<span class="label-text mb-1">Your hero's name</span>
						<input
							class="input input-bordered"
							type="text"
							name="hero"
							placeholder="e.g. Mira the Bold"
							bind:value={hero}
							maxlength="40"
						/>
					</label>

					<label class="form-control">
						<span class="label-text mb-1">Choose a world</span>
						<select class="select select-bordered" name="genre" bind:value={genre}>
							{#each GENRES as g (g)}
								<option value={g}>{GENRE_LABELS[g]}</option>
							{/each}
						</select>
					</label>

					<button class="btn btn-primary mt-2" type="submit" disabled={loading}>
						{#if loading}
							<span class="loading loading-spinner"></span>
							Weaving your tale…
						{:else}
							Begin your tale
						{/if}
					</button>
				</div>
			</form>
		{:else if scene}
			<section class="card bg-base-100 shadow-xl" data-testid="scene">
				<div class="card-body gap-4">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h2 class="card-title">{scene.title}</h2>
						<span class="badge badge-outline" data-testid="turn">Turn {scene.turn}</span>
					</div>

					<div class="flex flex-wrap gap-2 text-sm">
						<span class="badge badge-lg gap-1" data-testid="health"
							>❤ Health {scene.status.health}</span
						>
						<span class="badge badge-lg gap-1" data-testid="gold">◆ Gold {scene.status.gold}</span>
						<span class="badge badge-ghost badge-lg gap-1">📍 {scene.status.location}</span>
					</div>

					<p class="font-serif text-lg leading-relaxed" data-testid="narration">
						{scene.narration}
					</p>

					{#if scene.ended}
						<div
							class="alert {scene.outcome === 'triumph' ? 'alert-success' : 'alert-warning'}"
							data-testid="ending"
						>
							<span class="font-semibold">
								{scene.outcome === 'triumph'
									? 'Your tale ends in triumph.'
									: 'Your tale ends in defeat.'}
							</span>
						</div>
						<button class="btn btn-primary" onclick={resetTale}>Begin a new tale</button>
					{:else}
						<div class="flex flex-col gap-2">
							{#each scene.choices as choice (choice.id)}
								<button
									class="btn btn-outline justify-start text-left normal-case"
									data-testid={`choice-${choice.id}`}
									disabled={loading}
									onclick={() => chooseAction(choice.id)}
								>
									{choice.label}
								</button>
							{/each}
							{#if loading}
								<div class="flex items-center gap-2 text-base-content/70">
									<span class="loading loading-dots"></span>
									Narrating what happens next…
								</div>
							{/if}
						</div>
					{/if}
				</div>
			</section>

			<button class="btn btn-ghost btn-sm self-center" onclick={resetTale}>Abandon this tale</button
			>
		{/if}

		<footer class="text-center text-xs text-base-content/50">
			Infinite Tales · built with SvelteKit · stories generated locally
		</footer>
	</div>
</main>
