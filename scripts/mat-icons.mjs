// Copies the Lucide icon shapes used on the beermats (ISC licence, https://lucide.dev) into lib/mat-icons.json,
// so components/Mat.tsx can draw them inside the shared SVG sprite. Usage: node scripts/mat-icons.mjs
import fs from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as L from 'lucide-react';

const NAMES = 'Anchor Bell Bird Castle Cat Crown Dog Fish Flag Flower2 Hammer Hand Hop Martini Mountain Music Rabbit Snowflake Star Sun Swords TrainFront Trees Waves Wheat'.split(' ');
const out = Object.fromEntries(NAMES.map((n) => [n, renderToStaticMarkup(createElement(L[n])).replace(/^<svg[^>]*>|<\/svg>$/g, '')]));
fs.writeFileSync('lib/mat-icons.json', JSON.stringify(out, null, 1) + '\n');
