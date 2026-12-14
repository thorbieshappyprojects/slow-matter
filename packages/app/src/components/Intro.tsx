import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/hooks';
import { claimOf } from '@slow-matter/core';
import { formatCoords, formatNumber } from '../format';
import { content, t } from '../i18n';
import { Icon } from './Icon';
import { storyImage } from './storyArt';
import { planetName } from './reportText';

/**
 * The briefing (docs/story wave 10): the claim you sign, the landing, the sector chart, then how
 * the game works. It can be skipped at any point and replayed from Settings. The game clock keeps
 * running underneath.
 */

type Scene = 'wake' | 'seam' | 'chairs' | 'dim' | 'home';

interface Slide {
  id: string;
  scene: Scene;
  /** Lines from the founder's instruments, shown first. */
  log: number;
  /** A note signed by someone in the story: the body reads as a letter, with `${key}.sign` below it. */
  signed?: boolean;
  /** Facts with icons, for the slides that explain mechanics. */
  facts?: { icon: string; key: string }[];
  /** A picture above the page (docs/story/VISUALS.md). */
  art?: string;
}

const SLIDES: Slide[] = [
  { id: 'sign', scene: 'seam', log: 3, art: 'claimListing' },
  { id: 'landing', scene: 'wake', log: 2, art: 'workshop' },
  { id: 'chart', scene: 'chairs', log: 1 },
  {
    id: 'begin',
    scene: 'home',
    log: 1,
    art: 'kitDispatch',
    facts: [
      { icon: 'nav/planet', key: 'build' },
      { icon: 'nav/trade', key: 'collect' },
      { icon: 'nav/fleet', key: 'reach' },
      { icon: 'ui/timer', key: 'time' },
    ],
  },
];

/** Slow on purpose: each line lands before the next one starts. */
const LINE_MS = 1300;
const STEP_MS = 900;

function SeamScene({ scene, home }: { scene: Scene; home: number }) {
  const { systems } = content.planets;
  return (
    <svg className={`intro-seam ${scene}`} viewBox="0 90 1000 130" aria-hidden>
      <defs>
        <radialGradient id="intro-glow">
          <stop offset="0%" stopColor="#ffecd9" />
          <stop offset="30%" stopColor="rgb(244 194 139 / 50%)" />
          <stop offset="100%" stopColor="rgb(244 194 139 / 0%)" />
        </radialGradient>
      </defs>
      {Array.from({ length: systems }, (_, i) => {
        const n = i + 1;
        const x = 40 + (i * 920) / (systems - 1);
        // A long, shallow curve: the Seam seen from above its plane.
        const y = 170 - Math.sin((i / (systems - 1)) * Math.PI) * 40 + Math.sin(i * 1.7) * 6;
        // The sector chart: recognized systems lit, disputed ones in their rival's colour.
        const claim = claimOf(n, content);
        const cls = [
          'seam-star',
          n === home ? 'home' : '',
          claim.recognized ? 'lambda' : claim.house,
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <g key={n} className={cls} style={{ animationDelay: `${String(i * 45)}ms` }}>
            {n === home && <circle cx={x} cy={y} r={34} fill="url(#intro-glow)" className="halo" />}
            <circle cx={x} cy={y} r={n === home ? 4.5 : 2.4} className="core" />
          </g>
        );
      })}
    </svg>
  );
}

export function Intro({ onDone }: { onDone: () => void }) {
  const { state, planet } = useGame();
  const [index, setIndex] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const slide = SLIDES[index] ?? SLIDES[0];
  const last = index === SLIDES.length - 1;
  const params = {
    coords: formatCoords(planet),
    planet: planetName(state, planet.id),
    system: planet.system,
    fields: planet.fields,
    region: t(`region.${String(Math.ceil(planet.system / content.planets.systemsPerRegion))}.name`),
    loan: formatNumber(content.charter.loanPrincipal),
    royalty: Math.round(
      (content.charter.royaltyShare.num * 100) / content.charter.royaltyShare.den,
    ),
    share: Math.round((content.charter.loanShare.num * 100) / content.charter.loanShare.den),
    days: content.charter.periodDays,
  };

  useEffect(() => {
    next.current?.focus();
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
      if (e.key === 'ArrowRight') {
        if (last) onDone();
        else setIndex((i) => i + 1);
      }
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [last, onDone]);

  if (!slide) return null;
  const key = `intro.${slide.id}`;
  const textAt = 400 + slide.log * LINE_MS;
  const doneAt = textAt + (2 + (slide.facts?.length ?? 0)) * STEP_MS;
  return (
    <div
      className={`intro ${last ? 'reveal' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={t('intro.label')}
    >
      <SeamScene scene={slide.scene} home={state.planets.p1?.system ?? planet.system} />
      <div className="intro-progress" aria-hidden>
        {SLIDES.map((s, i) => (
          <span key={s.id} className={i <= index ? 'done' : undefined} />
        ))}
      </div>
      <button type="button" className="quiet intro-skip" onClick={onDone}>
        {t('intro.skip')}
      </button>

      {/* Keyed by slide so each one plays its entrance. */}
      <article key={slide.id} className="intro-card">
        {slide.art && storyImage(slide.art) && (
          <img className="story-art intro-art" src={storyImage(slide.art) ?? ''} alt="" />
        )}
        <ol className="intro-log">
          {Array.from({ length: slide.log }, (_, i) => (
            <li key={i} style={{ animationDelay: `${String(400 + i * LINE_MS)}ms` }}>
              {t(`${key}.log${String(i + 1)}`, params)}
            </li>
          ))}
        </ol>
        <h2 style={{ animationDelay: `${String(textAt)}ms` }}>{t(`${key}.title`, params)}</h2>
        {/* Blank lines in the text start new paragraphs. */}
        <div
          className={`intro-body${slide.signed ? ' note' : ''}`}
          style={{ animationDelay: `${String(textAt + STEP_MS)}ms` }}
        >
          {t(`${key}.body`, params)
            .split('\n\n')
            .map((para) => (
              <p key={para}>{para}</p>
            ))}
          {slide.signed && <p className="intro-sign">{t(`${key}.sign`, params)}</p>}
        </div>
        {slide.facts && (
          <ul className="intro-facts">
            {slide.facts.map((f, i) => (
              <li
                key={f.key}
                style={{ animationDelay: `${String(textAt + 2 * STEP_MS + i * STEP_MS)}ms` }}
              >
                <Icon name={f.icon} />
                <span>{t(`${key}.${f.key}`, params)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="intro-actions" style={{ animationDelay: `${String(doneAt)}ms` }}>
          {index > 0 && (
            <button
              type="button"
              className="quiet"
              onClick={() => {
                setIndex(index - 1);
              }}
            >
              {t('intro.back')}
            </button>
          )}
          <button
            ref={next}
            type="button"
            className="primary"
            onClick={() => {
              if (last) onDone();
              else setIndex(index + 1);
            }}
          >
            {t(last ? 'intro.begin' : 'intro.next')}
          </button>
        </div>
      </article>
    </div>
  );
}
