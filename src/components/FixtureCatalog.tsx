import type { Character, Melody } from '../types';
import { CharacterAvatar } from './CharacterAvatar';

type Props = { characters: Character[]; melodies: Melody[] };

/** A visible reference makes a guessing sample with unfamiliar fictional data usable. */
export function FixtureCatalog({ characters, melodies }: Props) {
  return (
    <details className="fixture-catalog">
      <summary>Explore the fictional roster and original melodies</summary>
      <p>These are the sample's complete clue sources. Years, worlds, roles and abilities are invented game attributes.</p>
      <div className="fixture-grid">
        {characters.map(character => (
          <article className="fixture-character" key={character.id}>
            <CharacterAvatar character={character} />
            <div><h2>{character.name}</h2><p>{character.movie} · {character.year}</p><p>{character.role} · {character.species} · {character.gender}</p><p>{character.powers ? 'With powers' : 'Without powers'} · {character.emojis.join(' ')}</p></div>
          </article>
        ))}
      </div>
      <div className="fixture-melodies">
        {melodies.map(melody => (
          <article key={melody.id}>
            <h2>{melody.metadata.titles.en_US}</h2>
            <p>{melody.metadata.movies.en_US} · {melody.metadata.release_year}</p>
            <audio controls preload="none" src={melody.gameplay.audio_source.url} aria-label={`Listen to ${melody.metadata.titles.en_US}`} />
          </article>
        ))}
      </div>
      <p className="catalog-limit">The client contains all answers and calculates its own score. The local leaderboard demonstrates the request flow; it does not provide verified identity or anti-cheat guarantees.</p>
    </details>
  );
}
