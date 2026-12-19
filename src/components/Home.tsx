import type { ReactNode } from 'react';

export type ModeButtonProps = {
  id: string;
  name: ReactNode;
  subtitle: ReactNode;
  icon: ReactNode;
  active?: boolean;
  onClick?: () => void;
};

export function ModeButton({ name, subtitle, icon, active, onClick }: ModeButtonProps) {
  return (
    <button type="button" className={`mode-btn ${active ? 'is-active' : 'is-locked'}`} onClick={onClick} disabled={!active}>
      <span className="mode-icon-wrap"><span className="mode-icon">{icon}</span></span>
      <span className="mode-content"><span className="mode-name">{name}</span><span className="mode-subtitle">{subtitle}</span></span>
    </button>
  );
}

type Mode = 'classic' | 'emoji' | 'silhouette' | 'song' | 'card';
type HomeProps = { onSelectMode: (mode: Mode) => void; onOpenRanking: () => void };
const MODES: { id: Mode; name: string; subtitle: string; icon: string }[] = [
  { id: 'classic', name: 'Classic', subtitle: 'Compare seven character attributes', icon: '◇' },
  { id: 'emoji', name: 'Emoji', subtitle: 'Interpret a sequence of symbols', icon: '☀' },
  { id: 'silhouette', name: 'Silhouette', subtitle: 'Reveal a geometric portrait', icon: '◐' },
  { id: 'song', name: 'Melody', subtitle: 'Recognise an original tone sequence', icon: '♫' },
  { id: 'card', name: 'Card', subtitle: 'Reveal an abstract character card', icon: '▧' },
];

export function Home({ onSelectMode, onOpenRanking }: HomeProps) {
  return (
    <main className="home-stage">
      <header className="home-header">
        <img src="/brand.svg" alt="Mousdle Showcase" className="home-logo" />
        <h1 className="home-subtitle">Five ways to discover a fictional world</h1>
        <p className="sample-intro">A playable code sample derived from Mousdle. Explore the roster below, then try the daily challenges. Progress stays in this browser.</p>
      </header>
      <div className="home-report-wrap">
        <button className="glow-icon-btn" type="button" onClick={onOpenRanking} aria-label="Local rankings" title="Local rankings"><span>🏆</span></button>
      </div>
      <section className="home-modes" aria-label="Game modes">
        {MODES.map(mode => <ModeButton key={mode.id} {...mode} active onClick={() => onSelectMode(mode.id)} />)}
      </section>
      <p className="sample-intro">All artwork, names and sounds in this sample are fictional resources created for it. No accounts, payments or production services are connected.</p>
    </main>
  );
}
