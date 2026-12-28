# Arbaj Shaikh

Portfolio of an embedded software engineer working in automotive ECU validation, cybersecurity and test automation.

Built with Astro, TypeScript and GSAP. The scroll animation transforms a silver GT into a diagnostic waveform and respects reduced-motion preferences.

## Local development

Install Node.js 22.12 or newer in the 22.x series and run the following commands.

```sh
npm ci
npm run dev
```

## Build and verify

- `npm run build` generates the static website in `dist/`.
- `npm run preview` serves the production build locally.
- `npm test` builds the site and runs responsive browser checks using an installed copy of Google Chrome.

## Updating the portfolio

- Edit the introduction and links in `src/pages/index.astro`.
- Update roles and skills in `src/content/data.ts`.
- Replace `public/Arbaj_Resume.pdf` to update the downloadable résumé.
- Find the original profile in `docs/Arbaj-Shaikh.md`.
