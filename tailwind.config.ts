import type { Config } from 'tailwindcss';
import daisyui from 'daisyui';

export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			fontFamily: {
				serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif']
			}
		}
	},
	plugins: [daisyui],
	daisyui: {
		themes: ['night', 'fantasy']
	}
} satisfies Config;
