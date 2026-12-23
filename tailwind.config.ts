
import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
		fontFamily: {
			sans: ['"SF Pro Display"', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'system-ui', 'sans-serif'],
			condor: ['"SF Pro Display"', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'system-ui', 'sans-serif'],
			muli: ['"SF Pro Display"', '-apple-system', 'BlinkMacSystemFont', 'Inter', 'system-ui', 'sans-serif'],
		},
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
					hover: 'hsl(var(--primary-hover))',
					bg: 'hsl(var(--primary-bg))',
					'bg-strong': 'hsl(var(--primary-bg-strong))',
					border: 'hsl(var(--primary-border))',
				},
				surface: {
					'1': 'hsl(var(--surface-1))',
					'2': 'hsl(var(--surface-2))',
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				'off-white': 'hsl(var(--off-white))',
				soft: 'hsl(var(--soft))',
				track: 'hsl(var(--track))',
				ok: { DEFAULT: 'hsl(var(--ok))', bg: 'hsl(var(--ok-bg))' },
				bad: { DEFAULT: 'hsl(var(--bad))', bg: 'hsl(var(--bad-bg))' },
				warn: { DEFAULT: 'hsl(var(--warn))', bg: 'hsl(var(--warn-bg))' },
				'tone-2': 'hsl(var(--tone-2))',
				'tone-3': 'hsl(var(--tone-3))',
				'public-bg': 'hsl(var(--public-bg))',
			sidebar: {
				DEFAULT: 'hsl(var(--sidebar-background))',
				foreground: 'hsl(var(--sidebar-foreground))',
				primary: 'hsl(var(--sidebar-primary))',
				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
				accent: 'hsl(var(--sidebar-accent))',
				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
				border: 'hsl(var(--sidebar-border))',
			ring: 'hsl(var(--sidebar-ring))'
			},
			'floral-white': 'hsl(var(--floral-white))',
			'prussian-blue': 'hsl(var(--prussian-blue))',
			success: {
				DEFAULT: 'hsl(var(--success))',
				foreground: 'hsl(var(--success-foreground))'
			},
			pf: {
				DEFAULT: 'hsl(var(--pf-primary))',
				bg: 'hsl(var(--pf-bg))',
				'bg-hover': 'hsl(var(--pf-bg-hover))',
				border: 'hsl(var(--pf-border))',
				foreground: 'hsl(var(--pf-foreground))',
			},
			pj: {
				DEFAULT: 'hsl(var(--pj-primary))',
				bg: 'hsl(var(--pj-bg))',
				'bg-hover': 'hsl(var(--pj-bg-hover))',
				border: 'hsl(var(--pj-border))',
				foreground: 'hsl(var(--pj-foreground))',
			},
			'accent-icon': {
				DEFAULT: 'hsl(var(--accent-icon))',
				bg: 'hsl(var(--accent-icon-bg))',
			}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'sc-up': { from: { transform: 'translateY(14px)' }, to: { transform: 'translateY(0)' } },
				'sc-pop': { from: { opacity: '0', transform: 'scale(.6)' }, to: { opacity: '1', transform: 'scale(1)' } },
				'sc-grow': { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
				'sc-rise': { from: { transform: 'scaleY(0)' }, to: { transform: 'scaleY(1)' } }
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out',
				'sc-up': 'sc-up .55s cubic-bezier(.2,.8,.2,1) backwards',
				'sc-pop': 'sc-pop .45s cubic-bezier(.2,.8,.2,1) backwards',
				'sc-grow': 'sc-grow .9s cubic-bezier(.2,.8,.2,1)',
				'sc-rise': 'sc-rise .9s cubic-bezier(.2,.8,.2,1) backwards'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
