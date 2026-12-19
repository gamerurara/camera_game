import React from 'react';
import { CheckCircle2, RotateCcw, Clock } from 'lucide-react';
import {
  CHARACTERS,
  LANE_THEMES,
  SELECTABLE_CHARACTER_IDS,
} from '../constants/characters';
import { CharacterAvatarSVG } from '../graphics/CharacterAvatarSVG';
import { useGameStore } from '../store/useGameStore';
import { computeDuplicateBowFlags } from '../engine/PhotoBoothExporter';
import { soundEngine } from '../audio/SoundEngine';

export const LobbyHUD: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const timerSec = useGameStore((s) => s.timerSec);
  const mouseSimMode = useGameStore((s) => s.mouseSimMode);
  const unlockPlayer = useGameStore((s) => s.unlockPlayer);
  const cyclePlayerCharacter = useGameStore((s) => s.cyclePlayerCharacter);

  const duplicateBows = computeDuplicateBowFlags(players);
  const displaySec = Math.ceil(timerSec);
  const isUrgent = displaySec <= 5;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 pt-14">
      {/* Top Banner (Spec 4.2) */}
      <div className="flex flex-col gap-3">
        <div className="mx-auto w-full max-w-6xl rounded-2xl bg-[#FFFDF6]/95 border-4 border-[#FF6B9D] shadow-lg px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="font-display text-2xl font-bold text-[#BE185D] whitespace-nowrap shrink-0">
            小猪佩奇的周末大聚餐
          </div>

          <div className="hidden md:flex items-center gap-4 text-sm font-extrabold text-slate-700">
            <span>挥手扫脸“变身” 🎭</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>举物理右手 1.5 秒“确认” ✋</span>
            {mouseSimMode && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-sky-700">鼠标模式：划过脸部变脸，按住左键锁定</span>
              </>
            )}
          </div>

          <div
            className={`flex items-center gap-1.5 rounded-xl px-4 py-1.5 font-display text-2xl font-bold tabular-nums whitespace-nowrap shrink-0 ${
              isUrgent
                ? 'bg-rose-500 text-white'
                : 'bg-amber-300 text-slate-900'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span>{displaySec}s</span>
          </div>
        </div>

        {/* 4-Lane Top Character Cards */}
        <div className="grid grid-cols-4 gap-3 px-1">
          {players.map((p) => {
            const theme = LANE_THEMES[p.laneId];
            const charDef = CHARACTERS[p.characterId];
            const isStanding = p.isPresent || p.isLocked;

            return (
              <div
                key={p.laneId}
                className={`pointer-events-auto rounded-2xl px-3.5 py-2.5 transition-all duration-200 border-4 shadow-md ${
                  p.isLocked
                    ? 'bg-[#FFFBEB]/96 border-[#FACC15] shadow-amber-300/40'
                    : isStanding
                    ? 'bg-[#FFFDF6]/95'
                    : 'bg-white/75 border-dashed border-slate-300'
                }`}
                style={{
                  borderColor: p.isLocked
                    ? '#FACC15'
                    : isStanding
                    ? theme.color
                    : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-display text-lg font-bold whitespace-nowrap"
                    style={{ color: theme.badgeText }}
                  >
                    赛道 {theme.label}
                  </span>

                  {p.isLocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        unlockPlayer(p.laneId);
                      }}
                      className="flex items-center gap-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 px-2 py-0.5 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>重选</span>
                    </button>
                  ) : isStanding ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.unlock();
                        cyclePlayerCharacter(p.laneId);
                        soundEngine.playFaceChange();
                      }}
                      className="text-xs font-extrabold text-slate-500 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                      title="也可以直接点这里切换角色"
                    >
                      ({p.characterIndex + 1}/{SELECTABLE_CHARACTER_IDS.length}) 换一个
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-slate-400">空位</span>
                  )}
                </div>

                {isStanding ? (
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <CharacterAvatarSVG
                      characterId={p.characterId}
                      size={56}
                      hasDuplicateBow={duplicateBows[p.laneId]}
                      bowColor={theme.color}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-display text-xl font-bold text-slate-900 truncate">
                          {p.isLocked ? `${charDef.name}` : `< ${charDef.name} >`}
                        </span>
                        {p.isLocked && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        )}
                      </div>
                      {/* Confirm Hold Progress Bar */}
                      {!p.isLocked ? (
                        <div className="mt-1.5">
                          <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 transition-all duration-75"
                              style={{ width: `${Math.round(p.confirmProgress * 100)}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs font-extrabold text-emerald-700 mt-0.5">
                          已锁定 · 准备就绪！哼哼~
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-2 py-2 text-center">
                    <p className="font-display text-lg font-bold text-slate-600">
                      站进来玩呀！
                    </p>
                    <p className="text-xs font-bold text-slate-400">
                      倒计时结束后由 AI 伙伴补位
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom per-lane status instructions */}
      <div className="grid grid-cols-4 gap-3 px-1">
        {players.map((p) => {
          const theme = LANE_THEMES[p.laneId];
          let hintText = '站入赛道即可变脸选角';
          if (p.isLocked) {
            hintText = '已确认锁定！等待其他小伙伴';
          } else if (p.isPresent && p.confirmProgress > 0.05) {
            hintText = `保持举右手锁定中 ${Math.round(p.confirmProgress * 100)}%`;
          } else if (p.isPresent) {
            hintText = mouseSimMode
              ? '鼠标划脸换角 · 长按左键 1.5s 锁定'
              : '手晃过脸换角 · 举右手 1.5s 锁定';
          }

          return (
            <div
              key={p.laneId}
              className="rounded-xl bg-slate-900/72 backdrop-blur-sm px-3 py-2 text-center text-xs sm:text-sm font-bold text-white border-2"
              style={{ borderColor: p.isLocked ? '#FACC15' : theme.color }}
            >
              {hintText}
            </div>
          );
        })}
      </div>
    </div>
  );
};
