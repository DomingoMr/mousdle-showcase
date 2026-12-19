import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import rawDataset from './data/characters.json';
import rawMelodies from './data/melodies.json';
import { GuessBoard } from './components/GuessBoard';
import { SearchCombobox } from './components/SearchCombobox';
import { Home, ModeButton } from './components/Home';
import { EmojiDisplay } from './components/EmojiDisplay';
import { SilhouetteDisplay } from './components/SilhouetteDisplay';
import { SongDisplay } from './components/SongDisplay';
import cardPool from './data/card-pool.json';
import { CardDisplay } from './components/CardDisplay';
import { getDailyCharacter, getDailyEmojiCharacter, getDailySilhouetteCharacter, getDailySong, getDailyCard, getGameDateString } from './lib/game';
import { calculateScore } from './lib/ranking';
import { RankingSection } from './components/RankingSection';
import { RankingModal } from './components/RankingModal';
import { normalizeCharacters } from './lib/normalize';
import type { Character, Melody, RawDataset } from './types';
import { FixtureCatalog } from './components/FixtureCatalog';

const CLASSIC_STORAGE_KEY = 'mousdle-showcase-daily-state-v4';
const EMOJI_STORAGE_KEY = 'mousdle-showcase-emoji-state-v1';
const SILHOUETTE_STORAGE_KEY = 'mousdle-showcase-silhouette-state-v1';
const SONG_STORAGE_KEY = 'mousdle-showcase-song-state-v1';
const CARD_STORAGE_KEY = 'mousdle-showcase-card-state-v1';
const USERNAME_STORAGE_KEY = 'mousdle-showcase-username-v1';
const SCORES_STORAGE_KEY = 'mousdle-showcase-scores-v1';
const PLAYERID_STORAGE_KEY = 'mousdle-showcase-player-id-v1';


function formatDate(): string {
  return new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

type DailyStoredState = {
  date: string;
  guessIds: string[];
};

type SongStoredState = {
  date: string;
  guessedSongIds: string[];
  hasWon: boolean;
};

function loadStoredGuesses(characters: Character[], storageKey: string): Character[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailyStoredState;
    if (parsed.date !== getGameDateString()) return [];
    return (parsed.guessIds ?? [])
      .map((id) => characters.find((c) => c.id === id))
      .filter(Boolean) as Character[];
  } catch {
    return [];
  }
}

function loadStoredSongState(): SongStoredState {
  if (typeof window === 'undefined') return { date: '', guessedSongIds: [], hasWon: false };
  try {
    const raw = localStorage.getItem(SONG_STORAGE_KEY);
    if (!raw) return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
    const parsed = JSON.parse(raw) as SongStoredState;
    if (parsed.date !== getGameDateString()) return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
    return parsed;
  } catch {
    return { date: getGameDateString(), guessedSongIds: [], hasWon: false };
  }
}

type ViewType = 'home' | 'classic' | 'emoji' | 'silhouette' | 'song' | 'card';
const VALID_VIEWS: ViewType[] = ['classic', 'emoji', 'silhouette', 'song', 'card'];

const MODE_SEQUENCE: { id: Exclude<ViewType, 'home'>; name: string; icon: string; subtitle: string }[] = [
  { id: 'classic', name: 'Classic', icon: '◇', subtitle: 'Compare attributes with each guess' },
  { id: 'emoji', name: 'Emoji', icon: '☀', subtitle: 'Identify a character from symbols' },
  { id: 'silhouette', name: 'Silhouette', icon: '◐', subtitle: 'Reveal an abstract portrait' },
  { id: 'song', name: 'Melody', icon: '♫', subtitle: 'Listen to an original tone sequence' },
  { id: 'card', name: 'Card', icon: '▧', subtitle: 'Reveal an illustrated character card' },
];

export default function App() {
  const [view, setView] = useState<ViewType>(() => {
    if (typeof window === 'undefined') return 'home';
    const hash = window.location.hash.replace('#', '') as ViewType;
    if (VALID_VIEWS.includes(hash)) return hash;
    return 'home';
  });

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ViewType;
      if (VALID_VIEWS.includes(hash)) {
        setView(hash);
      } else {
        setView('home');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (newView: ViewType) => {
    if (newView === 'home') {
      window.history.pushState(null, '', window.location.pathname);
    } else {
      window.location.hash = newView;
    }
    setView(newView);
  };

  const dataset = rawDataset as RawDataset;
  const characters = useMemo(() => normalizeCharacters(dataset), [dataset]);
  const melodies = rawMelodies as Melody[];

  const classicSecret = useMemo(() => getDailyCharacter(characters), [characters]);
  const emojiSecret = useMemo(() => getDailyEmojiCharacter(characters), [characters]);
  const silhouetteSecret = useMemo(() => getDailySilhouetteCharacter(characters), [characters]);
  const songSecret = useMemo(() => getDailySong(melodies), [melodies]);
  const cardSecretData = useMemo(() => getDailyCard(cardPool), [cardPool]);
  const cardSecret = useMemo(() => characters.find(c => c.name === cardSecretData.characterName) || characters[0], [characters, cardSecretData]);

  const [classicGuesses, setClassicGuesses] = useState<Character[]>(() => loadStoredGuesses(characters, CLASSIC_STORAGE_KEY));
  const [emojiGuesses, setEmojiGuesses] = useState<Character[]>(() => loadStoredGuesses(characters, EMOJI_STORAGE_KEY));
  const [silhouetteGuesses, setSilhouetteGuesses] = useState<Character[]>(() => loadStoredGuesses(characters, SILHOUETTE_STORAGE_KEY));
  const [cardGuesses, setCardGuesses] = useState<Character[]>(() => loadStoredGuesses(characters, CARD_STORAGE_KEY));

  const initSongState = loadStoredSongState();
  const [songGuessedIds, setSongGuessedIds] = useState<string[]>(initSongState.guessedSongIds);
  const [songHasWon, setSongHasWon] = useState<boolean>(initSongState.hasWon);
  const [songHintRevealed, setSongHintRevealed] = useState(false);

  // Derive full song objects from IDs
  const songGuessedSongs = useMemo(
    () => songGuessedIds.map((id) => melodies.find((m) => m.id === id)).filter(Boolean) as Melody[],
    [songGuessedIds, melodies],
  );

  const [userName, setUserName] = useState<string | null>(() => localStorage.getItem(USERNAME_STORAGE_KEY));
  const [playerId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'mock-id';
    let id = localStorage.getItem(PLAYERID_STORAGE_KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15);
      localStorage.setItem(PLAYERID_STORAGE_KEY, id);
    }
    return id;
  });
  const [dailyScores, setDailyScores] = useState<Record<string, number>>(() => {
    const raw = localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed.date !== getGameDateString()) return {};
      return parsed.scores || {};
    } catch { return {}; }
  });
  const [isRankingOpen, setIsRankingOpen] = useState(false);

  const isEmojiMode = view === 'emoji';
  const isSilhouetteMode = view === 'silhouette';
  const isCardMode = view === 'card';
  const isSongMode = view === 'song';

  const secret = isEmojiMode ? emojiSecret : (isSilhouetteMode ? silhouetteSecret : (isCardMode ? cardSecret : classicSecret));
  const guesses = isEmojiMode ? emojiGuesses : (isSilhouetteMode ? silhouetteGuesses : (isCardMode ? cardGuesses : classicGuesses));
  const setGuesses = isEmojiMode ? setEmojiGuesses : (isSilhouetteMode ? setSilhouetteGuesses : (isCardMode ? setCardGuesses : setClassicGuesses));

  const [status, setStatus] = useState('');
  const [hintRevealed, setHintRevealed] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const nextModeRef = useRef<HTMLDivElement>(null);

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.id)), [guesses]);
  const hasWon = guesses.some((g) => g.id === secret.id);

  // Sync Classic Guesses to Storage
  useEffect(() => {
    localStorage.setItem(CLASSIC_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      guessIds: classicGuesses.map((g) => g.id),
    }));
  }, [classicGuesses]);

  // Sync Emoji Guesses to Storage
  useEffect(() => {
    localStorage.setItem(EMOJI_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      guessIds: emojiGuesses.map((g) => g.id),
    }));
  }, [emojiGuesses]);

  // Sync Silhouette Guesses to Storage
  useEffect(() => {
    localStorage.setItem(SILHOUETTE_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      guessIds: silhouetteGuesses.map((g) => g.id),
    }));
  }, [silhouetteGuesses]);

  // Sync Card Guesses to Storage
  useEffect(() => {
    localStorage.setItem(CARD_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      guessIds: cardGuesses.map((g) => g.id),
    }));
  }, [cardGuesses]);

  // Sync Song state to Storage
  useEffect(() => {
    localStorage.setItem(SONG_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      guessedSongIds: songGuessedIds,
      hasWon: songHasWon,
    }));
  }, [songGuessedIds, songHasWon]);

  // Sync Scores to Storage
  useEffect(() => {
    localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify({
      date: getGameDateString(),
      scores: dailyScores,
    }));
  }, [dailyScores]);

  // Sync Username
  useEffect(() => {
    if (userName) localStorage.setItem(USERNAME_STORAGE_KEY, userName);
  }, [userName]);

  useEffect(() => {
    if (hasWon) {
      setStatus(`You found ${secret.name} in ${guesses.length} guess${guesses.length === 1 ? '' : 'es'}!`);
      // Auto-scroll to next mode button with more delay for smoothness
      setTimeout(() => {
        nextModeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 3000);
    } else {
      setStatus('');
    }
  }, [hasWon, secret.name, guesses.length, view]);

  useEffect(() => {
    if (songHasWon) {
      // Auto-scroll to next mode button for song mode with more delay
      setTimeout(() => {
        nextModeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 3000);
    }
  }, [songHasWon]);

  function handleSongGuess(song: Melody) {
    if (songHasWon || songGuessedIds.includes(song.id)) return;
    const nextIds = [...songGuessedIds, song.id];
    setSongGuessedIds(nextIds);
    if (song.id === songSecret.id) {
      setSongHasWon(true);
      if (!dailyScores['song']) {
        setDailyScores(prev => ({ ...prev, song: calculateScore(nextIds.length) }));
      }
    }
  }

  function handleGuess(character: Character) {
    if (hasWon || guessedIds.has(character.id)) return;
    const nextGuesses = [...guesses, character];
    setGuesses(nextGuesses);
    if (character.id === secret.id) {
      const modeKey = isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : (isCardMode ? 'card' : 'classic'));
      if (!dailyScores[modeKey]) {
        setDailyScores(prev => ({ ...prev, [modeKey]: calculateScore(nextGuesses.length) }));
      }
    }
  }

  const getModeLabel = () => {
    if (isEmojiMode) return 'Emoji';
    if (isSilhouetteMode) return 'Silhouette';
    if (isCardMode) return 'Card';
    if (isSongMode) return 'Melody';
    return 'Classic';
  };

  return (
    <div className="page-shell">
      <aside className="showcase-notice" aria-label="Showcase scope">
        <strong>Independent code sample</strong><span>Fictional characters · original graphics and tones · rankings stored only on this local server</span>
      </aside>
      <div className="page-overlay" aria-hidden="true" />

      {view === 'home' ? (
        <Home
          onSelectMode={(mode) => navigateTo(mode)}
          onOpenRanking={() => setIsRankingOpen(true)}
        />
      ) : (
        <main className="game-stage">
          <header className="game-topbar">
            <div className="game-back-wrap">
              <button className="new-game-button" type="button" onClick={() => navigateTo('home')}>
                &larr; Home
              </button>
            </div>
            <div className="game-title-wrap">
              <span className="game-mode">{getModeLabel()} · {formatDate()}</span>
              <div className="game-title">
                <img src="/brand.svg" alt="Mousdle Showcase" className="game-logo" />
              </div>
            </div>
            <div className="game-report-wrap">
              <button className="glow-icon-btn" type="button" onClick={() => setIsRankingOpen(true)} aria-label="Local rankings" title="Local rankings"><span>🏆</span></button>
            </div>
          </header>

          {isSongMode ? (
            <section className="game-panel">
              <SongDisplay
                secret={songSecret}
                guessedSongIds={songGuessedIds}
                guessedSongs={songGuessedSongs}
                onGuess={handleSongGuess}
                hasWon={songHasWon}
                hintRevealed={songHintRevealed}
                onHintReveal={() => setSongHintRevealed(true)}
              />


              {songHasWon && (
                <div className="next-mode-section" ref={nextModeRef} style={{ width: '100%', marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', paddingBottom: '40px' }}>
                  {songHasWon && (
                    <RankingSection
                      mode="song"
                      score={dailyScores['song'] || 0}
                      savedName={userName}
                      onSaveName={setUserName}
                      playerId={playerId}
                      allScores={dailyScores}
                    />
                  )}
                  <h3 style={{ color: 'var(--blue-200)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Next Challenge</h3>
                  {(() => {
                    const currentIndex = MODE_SEQUENCE.findIndex((m) => m.id === view);
                    const nextMode = MODE_SEQUENCE[currentIndex + 1];
                    if (!nextMode) return null;
                    return (
                      <div style={{ width: 'min(400px, 100%)' }}>
                        <ModeButton
                          id={nextMode.id}
                          name={nextMode.name}
                          subtitle={nextMode.subtitle}
                          icon={nextMode.icon}
                          active={true}
                          onClick={() => {
                            navigateTo(nextMode.id);
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>

          ) : (
            <section className="game-panel">
              {isEmojiMode && (
                <EmojiDisplay secret={secret} guesses={guesses} hasWon={hasWon} />
              )}
              {isSilhouetteMode && (
                <SilhouetteDisplay
                  secret={secret}
                  guesses={guesses}
                  hasWon={hasWon}
                />
              )}
              {isCardMode && (
                <CardDisplay
                  cardUrl={cardSecretData.card.url_imagen}
                  guesses={guesses.length}
                  hasWon={hasWon}
                />
              )}
              <SearchCombobox characters={characters} guessedIds={guessedIds} onGuess={handleGuess} onOpenChange={setIsSearchOpen} disabled={hasWon} />


              {guesses.length >= (isSilhouetteMode || isEmojiMode || isCardMode ? 5 : 4) && !hasWon && (
                <div className="hint-trigger-wrap" style={isSearchOpen ? { visibility: 'hidden' } : undefined}>
                  <button
                    className={`hint-trigger-btn${hintRevealed ? ' hint-trigger-btn--revealed' : ''}`}
                    onClick={() => setHintRevealed(true)}
                    type="button"
                    disabled={hintRevealed}
                  >
                    <span className="hint-trigger-sparkle">✨</span>
                    <span>{hintRevealed ? 'Hint revealed!' : 'Magical Hint'}</span>
                    <span className="hint-trigger-sparkle">✨</span>
                  </button>
                </div>
              )}

              {status ? <div className="win-banner">{status}</div> : null}
              <GuessBoard guesses={guesses} secret={secret} />

              {hasWon && (
                <div className="next-mode-section" ref={nextModeRef} style={{ width: '100%', marginTop: '40px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center' }}>
                  {hasWon && (
                    <RankingSection
                      mode={isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : (isCardMode ? 'card' : 'classic'))}
                      score={dailyScores[isEmojiMode ? 'emoji' : (isSilhouetteMode ? 'silhouette' : (isCardMode ? 'card' : 'classic'))] || 0}
                      savedName={userName}
                      onSaveName={setUserName}
                      playerId={playerId}
                      allScores={dailyScores}
                    />
                  )}
                  <h3 style={{ color: 'var(--blue-200)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Next Challenge</h3>
                  {(() => {
                    const currentIndex = MODE_SEQUENCE.findIndex((m) => m.id === view);
                    const nextMode = MODE_SEQUENCE[currentIndex + 1];
                    if (!nextMode) return null;
                    return (
                      <div style={{ width: 'min(400px, 100%)' }}>
                        <ModeButton
                          id={nextMode.id}
                          name={nextMode.name}
                          subtitle={nextMode.subtitle}
                          icon={nextMode.icon}
                          active={true}
                          onClick={() => {
                            navigateTo(nextMode.id);
                          }}
                        />
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>
          )}

          <AnimatePresence>
            {hintRevealed && !hasWon && !isSongMode && (
              <motion.div
                className="hint-modal-overlay"
                onClick={() => setHintRevealed(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="hint-modal-content"
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{ type: 'spring', bounce: 0.4 }}
                >
                  <button className="hint-modal-close" onClick={() => setHintRevealed(false)} aria-label="Close hint">&times;</button>
                  <h3 className="hint-modal-title">✨ Magical Hint ✨</h3>
                  <p className="hint-modal-subtitle">The character appears in:</p>
                  <div className="hint-modal-movie">{secret.movie}</div>
                </motion.div>
              </motion.div>
            )}
            {songHintRevealed && !songHasWon && isSongMode && (
              <motion.div
                className="hint-modal-overlay"
                onClick={() => setSongHintRevealed(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="hint-modal-content"
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{ type: 'spring', bounce: 0.4 }}
                >
                  <button className="hint-modal-close" onClick={() => setSongHintRevealed(false)} aria-label="Close hint">&times;</button>
                  <h3 className="hint-modal-title">✨ Magical Hint ✨</h3>
                  <p className="hint-modal-subtitle">This melody belongs to:</p>
                  <div className="hint-modal-movie">{songSecret.metadata.movies.en_US}</div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      )}
      <FixtureCatalog characters={characters} melodies={melodies} />
      <RankingModal
        isOpen={isRankingOpen}
        onClose={() => setIsRankingOpen(false)}
        userName={userName}
        playerId={playerId}
      />
    </div>
  );
}
