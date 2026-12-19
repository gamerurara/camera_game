import React from 'react';
import { Camera, Download, RotateCcw, Trophy } from 'lucide-react';
import { CHARACTERS, LANE_THEMES } from '../constants/characters';
import { CharacterAvatarSVG } from '../graphics/CharacterAvatarSVG';
import { useGameStore } from '../store/useGameStore';
import { computeDuplicateBowFlags } from '../engine/PhotoBoothExporter';
import { soundEngine } from '../audio/SoundEngine';

export const PhotoBoothCountdownOverlay: React.FC = () => {
  const timerSec = useGameStore((s) => s.timerSec);
  const count = Math.ceil(timerSec);
  const isCheese = timerSec <= 0.85;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none flex flex-col items-center justify-between py-12">
      <div className="rounded-2xl bg-[#FFFDF6]/95 border-4 border-[#FF6B9D] px-7 py-2.5 shadow-xl text-center">
        <div className="flex items-center justify-center gap-2 font-display text-3xl font-bold text-[#BE185D]">
          <Camera className="w-7 h-7" />
          <span>全员 AR 大合影！摆好最可爱姿势吧！</span>
        </div>
      </div>

      <div className="flex flex-col items-center mb-16">
        <div
          className={`rounded-full flex items-center justify-center font-display font-bold shadow-2xl border-[6px] border-white tabular-nums ${
            isCheese
              ? 'px-10 py-5 text-6xl bg-[#FACC15] text-[#BE185D]'
              : 'w-32 h-32 text-7xl bg-[#FF6B9D] text-white'
          }`}
        >
          {isCheese ? '茄子！📸' : count}
        </div>
      </div>
    </div>
  );
};

export const FinalVictoryOverlay: React.FC = () => {
  const players = useGameStore((s) => s.players);
  const capturedPhotoUrl = useGameStore((s) => s.capturedPhotoUrl);
  const photoFlashTrigger = useGameStore((s) => s.photoFlashTrigger);
  const resetGameToLobby = useGameStore((s) => s.resetGameToLobby);

  const duplicateBows = computeDuplicateBowFlags(players);
  const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const champion = sorted[0];
  const champDef = CHARACTERS[champion.characterId];

  const handleDownload = () => {
    if (!capturedPhotoUrl) return;
    const link = document.createElement('a');
    link.href = capturedPhotoUrl;
    link.download = `peppa-party-photo-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-gradient-to-b from-[#72C8FA]/95 via-[#FFFDF6]/95 to-[#7CD66B]/95 p-5">
      {/* Camera White Flash */}
      <div
        key={photoFlashTrigger}
        className="pointer-events-none fixed inset-0 bg-white z-50 animate-camera-flash"
      />

      <div className="w-full max-w-6xl rounded-[36px] bg-[#FFFDF6] border-[6px] border-[#FACC15] shadow-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center animate-pop-in">
        {/* Left: Captured 1920x1080 Composite Photo Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full aspect-video rounded-2xl overflow-hidden border-4 border-[#FF6B9D] shadow-xl bg-slate-900">
            {capturedPhotoUrl ? (
              <img
                src={capturedPhotoUrl}
                alt="小猪佩奇欢乐大聚餐终局合影"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white font-display text-2xl">
                正在冲洗高清大合影...
              </div>
            )}
          </div>
          <p className="mt-2.5 text-sm font-bold text-slate-500">
            超清 AR 聚餐合影（自动适配 1080P / 4K 导出）· 永久留存快乐时光
          </p>
        </div>

        {/* Right: Champion Trophy, Final Standings & Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-2 text-amber-600 font-extrabold text-sm">
              <Trophy className="w-5 h-5" />
              <span>欢乐大聚餐总冠军诞生！</span>
            </div>
            <h2 className="font-display text-4xl font-bold text-[#BE185D] mt-1">
              🏆 {LANE_THEMES[champion.laneId].label} {champDef.name}
            </h2>

            <div className="mt-4 space-y-2.5">
              {sorted.map((p, idx) => {
                const theme = LANE_THEMES[p.laneId];
                const def = CHARACTERS[p.characterId];
                return (
                  <div
                    key={p.laneId}
                    className={`flex items-center justify-between rounded-2xl px-3.5 py-2 border-2 ${
                      idx === 0
                        ? 'bg-amber-50 border-amber-400'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-xl font-bold w-6 text-center text-slate-700">
                        {idx === 0 ? '👑' : `${idx + 1}`}
                      </span>
                      <CharacterAvatarSVG
                        characterId={p.characterId}
                        size={42}
                        hasDuplicateBow={duplicateBows[p.laneId]}
                        bowColor={theme.color}
                      />
                      <div>
                        <div className="font-display text-lg font-bold text-slate-900">
                          {theme.label} · {def.name}
                        </div>
                        <div className="text-xs font-bold text-slate-500">
                          {p.isAI ? '热情 AI 伙伴' : '超级派对玩家'}
                        </div>
                      </div>
                    </div>
                    <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                      {p.totalScore} <span className="text-xs font-bold text-slate-500">分</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={!capturedPhotoUrl}
              onClick={handleDownload}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-white font-display text-2xl font-bold py-3.5 shadow-lg border-b-4 border-[#047857] active:translate-y-0.5 transition-all cursor-pointer"
            >
              <Download className="w-6 h-6" />
              <span>一键下载高清合影 (PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playOinkConfirm();
                resetGameToLobby();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#FF6B9D] hover:bg-[#F43F5E] text-white font-display text-2xl font-bold py-3.5 shadow-lg border-b-4 border-[#BE185D] active:translate-y-0.5 transition-all cursor-pointer"
            >
              <RotateCcw className="w-6 h-6" />
              <span>再来一局！</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
