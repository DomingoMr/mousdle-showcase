/**
 * Creates the showcase's fictional dataset, abstract vector graphics and tone cues.
 * This generator has no network operations or third-party inputs.
 * Run from any directory: node scripts/generate-fixtures.mjs
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const generatedFiles = [];
const sampleRate = 11_025;
const duration = 6;
const snake = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

const worlds = [
  { title: 'Copper Bay', year: 2007, color: '#f5ad75', accent: '#a15a42', names: ['Aster Coil', 'Brio Prism', 'Coda Arc'],
    emojis: [['⚙️', '🟠', '🌀', '🌊', '🔧'], ['🔶', '✨', '🟧', '🌊', '🔍'], ['🌙', '🧲', '🟠', '🌊', '🧰']] },
  { title: 'Glass Orchard', year: 2013, color: '#97dfbc', accent: '#3e8068', names: ['Daro Kite', 'Eri Loop', 'Faro Grid'],
    emojis: [['🪁', '🌿', '🔷', '🍃', '💨'], ['⭕', '🌱', '💧', '🌿', '🔄'], ['🟩', '📐', '🌳', '🧩', '🔲']] },
  { title: 'Cloud Foundry', year: 2021, color: '#adc9ff', accent: '#5877b5', names: ['Gala Pin', 'Holo Fern', 'Iva Coil'],
    emojis: [['📍', '☁️', '🌟', '🔵', '🔩'], ['🌿', '☁️', '💠', '🪞', '💨'], ['🌀', '☁️', '🧵', '🔷', '⚙️']] },
  { title: 'Quiet Circuit', year: 2026, color: '#d8b5f8', accent: '#8763a8', names: ['Juno Beam', 'Kori Hex', 'Lio Axis'],
    emojis: [['🔦', '〰️', '🟣', '📡', '✨'], ['⬡', '🟪', '🔌', '🧩', '📐'], ['➕', '🧭', '🟣', '🔋', '🔀']] },
];

async function save(path, content, kind) {
  const absolute = join(root, path);
  const bytes = typeof content === 'string' ? Buffer.from(content) : content;
  await mkdir(dirname(absolute), { recursive: true });
  await writeFile(absolute, bytes);
  generatedFiles.push({ path, kind, bytes: bytes.length, sha256: hash(bytes) });
}

const polygon = (sides, radius, rotation = 0) => Array.from({ length: sides }, (_, i) => {
  const angle = rotation + i * Math.PI * 2 / sides;
  return `${(128 + radius * Math.cos(angle)).toFixed(3)},${(128 + radius * Math.sin(angle)).toFixed(3)}`;
}).join(' ');

function glyph(index, color, accent) {
  const variants = [
    `<circle cx="128" cy="128" r="64" fill="${color}"/><circle cx="128" cy="128" r="35" fill="#132333"/><path d="M128 46v42m0 80v42M46 128h42m80 0h42" stroke="${color}" stroke-width="12" stroke-linecap="round"/>`,
    `<polygon points="${polygon(4, 88, Math.PI / 4)}" fill="${color}"/><polygon points="${polygon(3, 54, -Math.PI / 2)}" fill="${accent}"/><circle cx="128" cy="128" r="16" fill="#f2f7ff"/>`,
    `<path d="M182 65A88 88 0 1 0 182 191L159 166A53 53 0 1 1 159 90Z" fill="${color}"/><circle cx="185" cy="128" r="17" fill="${accent}"/>`,
    `<polygon points="128,36 200,116 128,211 56,116" fill="${color}"/><path d="M128 52v142M70 116h116" stroke="${accent}" stroke-width="12"/><circle cx="128" cy="116" r="16" fill="#f2f7ff"/>`,
    `<ellipse cx="128" cy="128" rx="88" ry="51" fill="none" stroke="${color}" stroke-width="20" transform="rotate(-35 128 128)"/><ellipse cx="128" cy="128" rx="88" ry="51" fill="none" stroke="${accent}" stroke-width="12" transform="rotate(55 128 128)"/><circle cx="128" cy="128" r="18" fill="#f2f7ff"/>`,
    `<rect x="55" y="55" width="146" height="146" rx="20" fill="${color}"/><path d="M104 60v136m48-136v136M60 104h136M60 152h136" stroke="${accent}" stroke-width="12"/><rect x="113" y="113" width="30" height="30" rx="4" fill="#f2f7ff"/>`,
    `<path d="M128 220L68 116A69 69 0 1 1 188 116Z" fill="${color}"/><circle cx="128" cy="91" r="32" fill="${accent}"/><circle cx="128" cy="91" r="12" fill="#f2f7ff"/>`,
    `<path d="M128 213V43M128 87l-47-28m47 65l64-42m-64 87l-71-41m71 74l62-34" fill="none" stroke="${color}" stroke-width="19" stroke-linecap="round"/><circle cx="128" cy="43" r="15" fill="${accent}"/>`,
    `<path d="M190 67H97a43 43 0 0 0 0 86h61a22 22 0 0 1 0 44H66" fill="none" stroke="${color}" stroke-width="26" stroke-linecap="round"/><circle cx="190" cy="67" r="13" fill="${accent}"/>`,
    `<path d="M54 128l136-73v146Z" fill="${color}"/><path d="M70 128h143" stroke="${accent}" stroke-width="16" stroke-linecap="round"/><circle cx="215" cy="128" r="15" fill="#f2f7ff"/>`,
    `<polygon points="${polygon(6, 90, Math.PI / 6)}" fill="${color}"/><polygon points="${polygon(6, 53, Math.PI / 6)}" fill="#132333"/><circle cx="128" cy="128" r="21" fill="${accent}"/>`,
    `<path d="M108 39h40v69h69v40h-69v69h-40v-69H39v-40h69Z" fill="${color}"/><circle cx="128" cy="128" r="28" fill="${accent}"/><circle cx="128" cy="128" r="10" fill="#f2f7ff"/>`,
  ];
  return variants[index];
}

function portrait(index, color, accent, silhouette = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="32" fill="${silhouette ? '#152c3b' : '#0c1a28'}"/>${glyph(index, color, accent)}</svg>\n`;
}

function card(index, color, accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 420"><rect x="1" y="1" width="358" height="418" rx="32" fill="#0c1a28" stroke="${color}" stroke-width="2"/><path d="M35 48h108M35 61h66M35 359h290M35 375h146" stroke="${accent}" stroke-width="8" stroke-linecap="round"/><g transform="translate(52 78)">${glyph(index, color, accent)}</g><circle cx="308" cy="51" r="10" fill="${color}"/><rect x="291" y="370" width="34" height="18" rx="5" fill="${color}"/></svg>\n`;
}

function wave(frequencies) {
  const samples = sampleRate * duration;
  const bytes = Buffer.alloc(44 + samples * 2);
  bytes.write('RIFF', 0); bytes.writeUInt32LE(bytes.length - 8, 4); bytes.write('WAVE', 8);
  bytes.write('fmt ', 12); bytes.writeUInt32LE(16, 16); bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22); bytes.writeUInt32LE(sampleRate, 24);
  bytes.writeUInt32LE(sampleRate * 2, 28); bytes.writeUInt16LE(2, 32); bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36); bytes.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const segment = Math.min(7, Math.floor(i * 8 / samples));
    const segmentProgress = i / sampleRate - segment * 0.75;
    const envelope = Math.max(0, Math.min(1, segmentProgress / 0.04, (0.75 - segmentProgress) / 0.07));
    const phase = ((i * frequencies[segment]) % sampleRate) / sampleRate;
    const triangle = 1 - 4 * Math.abs(phase - 0.5);
    bytes.writeInt16LE(Math.round(triangle * envelope * 8_000), 44 + i * 2);
  }
  return bytes;
}

const characters = [];
const cardPool = {};
for (const [worldIndex, world] of worlds.entries()) {
  const members = [];
  for (const [localIndex, name] of world.names.entries()) {
    const index = worldIndex * 3 + localIndex;
    const imagePath = `${snake(world.title)}/${snake(name)}.svg`;
    const character = {
      nombre: name, pelicula: world.title,
      rol: ['Protagonista', 'Secundario', 'Villano'][localIndex],
      especie: ['Robot', 'Ser Elemental', 'Objeto Animado'][localIndex],
      poderes: index % 2 === 0 ? 'Sí' : 'No', año: world.year,
      género: ['Neutro', 'Femenino', 'Masculino'][localIndex], emojis: world.emojis[localIndex],
    };
    members.push(character);
    await save(`public/characters/${imagePath}`, portrait(index, world.color, world.accent), 'original-abstract-vector');
    await save(`public/silhouette/${imagePath}`, portrait(index, world.color, world.accent, true), 'original-abstract-vector');
    await save(`public/cards/${snake(name)}.svg`, card(index, world.color, world.accent), 'original-abstract-vector');
    cardPool[name] = [{ id: `${snake(name)}_panel`, url_imagen: `/cards/${snake(name)}.svg` }];
  }
  characters.push({ title: world.title, year: world.year, characters: members });
}

const melodyDefinitions = [
  { id: 'copper-pulse', title: 'Copper Pulse', frequencies: [212, 317, 239, 401, 277, 353, 223, 389] },
  { id: 'orchard-signal', title: 'Orchard Signal', frequencies: [427, 263, 397, 281, 449, 307, 373, 251] },
  { id: 'cloud-steps', title: 'Cloud Steps', frequencies: [191, 367, 227, 431, 293, 409, 211, 337] },
  { id: 'circuit-echo', title: 'Circuit Echo', frequencies: [463, 331, 487, 349, 419, 271, 457, 313] },
];

const melodies = [];
for (const [index, melody] of melodyDefinitions.entries()) {
  const url = `/audio/melodies/${melody.id}.wav`;
  await save(`public${url}`, wave(melody.frequencies), 'original-procedural-tone-cue');
  melodies.push({
    id: melody.id, day_number: index + 1,
    metadata: { titles: { en_US: melody.title }, movies: { en_US: worlds[index].title }, release_year: worlds[index].year },
    search_aliases: [melody.title.toLowerCase()],
    gameplay: {
      text_clues: [`An original synthetic tone cue from the fictional world ${worlds[index].title}.`],
      audio_source: { url, is_local: true, clues: [
        { attempt: 1, start_time: 0, end_time: 3 },
        { attempt: 2, start_time: 0, end_time: 4.5 },
        { attempt: 3, start_time: 0, end_time: 6 },
      ] },
    },
  });
}

await save('public/icon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0c1a28"/><path d="M15 45V19l17 16 17-16v26" stroke="#97dfbc" stroke-width="7" fill="none" stroke-linejoin="round"/></svg>\n', 'original-abstract-vector');
await save('public/brand.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 150"><path d="M23 104V35l44 43 44-43v69" stroke="#97dfbc" stroke-width="13" fill="none" stroke-linejoin="round"/><text x="142" y="85" fill="#f2f7ff" font-family="system-ui,sans-serif" font-size="63" font-weight="650">Mousdle</text><text x="146" y="126" fill="#97dfbc" font-family="system-ui,sans-serif" font-size="20" letter-spacing="7">SHOWCASE</text></svg>\n', 'original-vector-wordmark');

const json = (value) => JSON.stringify(value, null, 2) + '\n';
await save('src/data/characters.json', json({ scope: 'Fictional characters and worlds created for Mousdle Showcase; not a third-party franchise dataset.', movies: characters }), 'original-fictional-dataset');
await save('src/data/melodies.json', json(melodies), 'original-fictional-dataset');
await save('src/data/card-pool.json', json(cardPool), 'original-fictional-dataset');

const generatorPath = fileURLToPath(import.meta.url);
const manifest = {
  schemaVersion: 1,
  purpose: 'Original fictional fixtures for the independent Mousdle Showcase.',
  provenance: 'Created specifically for this sample from geometric SVG instructions, fictional data and algorithmic triangle-wave tone cues. No source artwork, audio or dataset was copied from the original application or downloaded.',
  generator: { path: relative(root, generatorPath), sha256: hash(await readFile(generatorPath)), command: 'node scripts/generate-fixtures.mjs', networkRequired: false },
  audio: { format: 'PCM WAV', channels: 1, bitsPerSample: 16, sampleRate, durationSeconds: duration, construction: 'Eight 0.75-second triangle-wave pulses, integer frequencies and amplitude envelopes; no sampled recordings.' },
  assets: generatedFiles.sort((a, b) => a.path.localeCompare(b.path, 'en')),
};
await mkdir(join(root, 'src/data'), { recursive: true });
await writeFile(join(root, 'src/data/asset-manifest.json'), json(manifest));
console.log(`Generated ${generatedFiles.length} original fixture files (12 characters, 12 cards, 4 tone cues).`);
