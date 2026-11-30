// Genera artifact.html (página para publicar como artefacto) a partir del build de Vite.
import { readFileSync, writeFileSync } from 'node:fs';

const css = readFileSync('dist/assets/index.css', 'utf8');
const html = `<title>Minirack Lab</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&display=swap">
<style>${css}</style>
<div id="root"></div>
<script type="module" src="assets/app.js"></script>
`;
writeFileSync('dist/artifact.html', html);
console.log('dist/artifact.html', (html.length / 1024).toFixed(1), 'kB');
