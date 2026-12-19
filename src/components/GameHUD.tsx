import React from 'react';
import { Clock } from 'lucide-react';
import { CHARACTERS, LANE_THEMES, MINIGAME_META } from '../constants/characters';
import { CharacterAvatarSVG } from '../graphics/CharacterAvatarSVG';
import { useGameStore } from '../store/useGameStore';
import { computeDuplicateBowFlags } from '../engine/PhotoBoothExporter';

export const GameHUD: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const timerSec = useGameStore((s) => s.timerSec);
  const currentMinigame = useGameStore((s) => s.currentMinigame);

  const duplicateBows = computeDuplicateBowFlags(players);
  const meta = MINIGAME_META[currentMinigame];
  const displaySec = Math.ceil(timerSec);
  const isUrgent = displaySec <= 5;

  const renderPlayerScore = (idx: number) => {
    const p = players[idx];
    const theme = LANE_THEMES[idx];
    const def = CHARACTERS[p.characterId];
    return (
      <div
        key={idx}
        className="flex items-center gap-2 rounded-2xl bg-[#FFFDF6]/95 border-3 px-3 py-1 shadow-md min-w-0"
        style={{ borderColor: theme.color }}
      >
        <CharacterAvatarSVG
          characterId={p.characterId}
          size={40}
          hasDuplicateBow={duplicateBows[idx]}
          bowColor={theme.color}
          className="shrink-0"
        />
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1 text-xs font-extrabold text-slate-500">
            <span style={{ color: theme.badgeText }}>{theme.label}</span>
            <span className="truncate">{def.shortName}</span>
          </div>
          <div className="font-display text-xl font-bold text-slate-900 tabular-nums">
            {p.roundScore} <span className="text-xs font-bold text-slate-500">分</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="absolute top-2.5 inset-x-0 z-20 pointer-events-none px-4 pl-64">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2.5">
        <div className="grid grid-cols-2 gap-2.5 flex-1">
          {renderPlayerScore(0)}
          {renderPlayerScore(1)}
        </div>

        {/* Center Timer & Game Title */}
        <div
          className={`flex flex-col items-center justify-center rounded-2xl px-5 py-1.5 shadow-lg border-4 shrink-0 ${
            isUrgent
              ? 'bg-rose-500 border-white text-white'
              : 'bg-[#FFFDF6] border-[#FACC15] text-slate-900'
          }`}
        >
          <span
            className={`text-[11px] font-extrabold leading-none ${
              isUrgent ? 'text-rose-100' : 'text-slate-500'
            }`}
          >
            {meta.shortTitle}
          </span>
          <div className="flex items-center gap-1 font-display text-2xl font-bold tabular-nums leading-tight mt-0.5">
            <Clock className="w-4 h-4" />
            <span>{displaySec}s</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 flex-1">
          {renderPlayerScore(2)}
          {renderPlayerScore(3)}
        </div>
      </div>
    </div>
  );
};
