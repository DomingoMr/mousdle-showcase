import type { Character, Gender, RawDataset, Role } from '../types';

const roleMap: Record<string, Role> = {
  Protagonista: 'Hero',
  Secundario: 'Ally',
  Villano: 'Villain',
};

const genderMap: Record<string, Gender> = {
  Femenino: 'Female',
  Masculino: 'Male',
  Neutro: 'Neutral',
};

const speciesMap: Record<string, string> = {
  Humano: 'Human', Robot: 'Robot', Criatura: 'Creature',
  'Ser Elemental': 'Elemental Being', 'Objeto Animado': 'Animated Object',
};

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
function toFileName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function normalizeCharacters(dataset: RawDataset): Character[] {
  return dataset.movies.flatMap((movie) =>
    movie.characters.map((character) => {
      const imgPath = `${toFileName(character.pelicula)}/${toFileName(character.nombre)}.svg`;


      return {
        id: `${slugify(character.nombre)}-${character.año}-${slugify(character.pelicula)}`,
        name: character.nombre,
        movie: character.pelicula,
        role: roleMap[character.rol] ?? 'Ally',
        species: speciesMap[character.especie] ?? character.especie,
        powers: character.poderes === 'Sí',
        year: character.año,
        gender: genderMap[character['género']] ?? 'Neutral',
        imageFile: imgPath,
        emojis: character.emojis ?? [],
        silhouettePath: imgPath,
      };
    }),
  );
}
