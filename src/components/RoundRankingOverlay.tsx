import React from 'react';
import { Trophy } from 'lucide-react';
import {
  CHARACTERS,
  LANE_THEMES,
  MINIGAME_META,
  MINIGAME_SEQUENCE,
} from '../constants/characters';
import { CharacterAvatarSVG } from '../graphics/CharacterAvatarSVG';
import { useGameStore } from '../store/useGameStore';
import { computeDuplicateBowFlags } from '../engine/PhotoBoothExporter';

export const RoundRankingOverlay: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const currentMinigame = useGameStore((s) => s.currentMinigame);
  const minigameIndex = useGameStore((s) => s.minigameIndex);
  const timerSec = useGameStore((s) => s.timerSec);

  const meta = MINIGAME_META[currentMinigame];
  const duplicateBows = computeDuplicateBowFlags(players);

  // Sort by round score descending, keep stable by laneId
  const ranked = [...players].sort((a, b) => {
    if (b.roundScore !== a.roundScore) return b.roundScore - a.roundScore;
    return a.laneId - b.laneId;
  });

  const podiumHeights = ['h-40', 'h-32', 'h-28', 'h-24'];
  const podiumColors = [
    'from-amber-300 to-yellow-400 border-amber-500',
    'from-sky-200 to-sky-300 border-sky-400',
    'from-pink-200 to-rose-300 border-pink-400',
    'from-emerald-200 to-emerald-300 border-emerald-400',
  ];

  const isLastRound = minigameIndex >= MINIGAME_SEQUENCE.length - 1;

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#72C8FA]/95 via-[#B6E6FF]/95 to-[#7CD66B]/95 p-6">
      <div className="w-full max-w-5xl rounded-[36px] bg-[#FFFDF6]/96 border-[6px] border-[#FACC15] shadow-2xl px-8 py-7 text-center animate-pop-in">
        <div className="flex items-center justify-center gap-2 text-amber-600 font-extrabold text-sm">
          <Trophy className="w-4 h-4" />
          <span>{meta.shortTitle} · 全员欢呼颁奖台</span>
        </div>
        <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#BE185D] mt-1">
          本轮大比拼结束！太棒啦！
        </h2>

        {/* 4-Player Encouraging Podium (Spec 4.5 — zero failure visuals) */}
        <div className="mt-8 grid grid-cols-4 gap-4 items-end">
          {ranked.map((p, rankIdx) => {
            const theme = LANE_THEMES[p.laneId];
            const charDef = CHARACTERS[p.characterId];
            const title = meta.titlesByRank[rankIdx];

            return (
              <div key={p.laneId} className="flex flex-col items-center">
                <div
                  className="animate-gentle-hop flex flex-col items-center"
                  style={{ animationDelay: `${rankIdx * 0.16}s` }}
                >
                  <span className="text-2xl mb-1">
                    {rankIdx === 0 ? '👑' : rankIdx === 1 ? '🌟' : rankIdx === 2 ? '🎀' : '🎈'}
                  </span>
                  <CharacterAvatarSVG
                    characterId={p.characterId}
                    size={92}
                    hasDuplicateBow={duplicateBows[p.laneId]}
                    bowColor={theme.color}
                  />
                  <div className="mt-1 font-display text-xl font-bold text-slate-900">
                    {theme.label} · {charDef.name}
                  </div>
                </div>

                {/* Podium Block */}
                <div
                  className={`mt-3 w-full ${podiumHeights[rankIdx]} rounded-t-2xl bg-gradient-to-b ${podiumColors[rankIdx]} border-4 border-b-0 flex flex-col items-center justify-center px-2 shadow-inner`}
                >
                  <div className="font-display text-2xl font-bold text-slate-900">
                    第 {rankIdx + 1} 名
                  </div>
                  <div className="font-display text-3xl font-bold text-slate-900 tabular-nums mt-0.5">
                    +{p.roundScore} <span className="text-sm">分</span>
                  </div>
                  <div className="text-xs font-extrabold text-slate-700 tabular-nums mt-0.5">
                    总分 {p.totalScore}
                  </div>
                </div>

                {/* Positive Fun Title */}
                <div
                  className="w-full rounded-b-2xl py-2 px-2 text-sm font-extrabold text-white shadow-sm"
                  style={{ backgroundColor: theme.color }}
                >
                  {title}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 text-base font-extrabold text-slate-600 tabular-nums">
          {isLastRound
            ? `终局 AR 大合影即将开始：${Math.ceil(timerSec)}s...`
            : `下一关即将开始：${Math.ceil(timerSec)}s...`}
        </div>
      </div>
    </div>
  );
};
