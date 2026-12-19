import React from 'react';
import { MINIGAME_META, MINIGAME_SEQUENCE } from '../constants/characters';
import { useGameStore } from '../store/useGameStore';

export const TutorialOverlay: React.FC = () => {
  const currentMinigame = useGameStore((s) => s.currentMinigame);
  const timerSec = useGameStore((s) => s.timerSec);
  const meta = MINIGAME_META[currentMinigame];
  const countNum = Math.max(1, Math.ceil(timerSec));

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-6">
      <div className="w-full max-w-2xl rounded-[36px] bg-[#FFFDF6] border-[6px] border-[#FACC15] shadow-2xl px-10 py-8 text-center animate-pop-in">
        <div className="text-sm font-extrabold text-[#E15B88]">
          动作教学 · 第 {meta.roundNumber} / {MINIGAME_SEQUENCE.length} 关
        </div>
        <h2 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 mt-1">
          {meta.title}
        </h2>

        {/* Animated Storybook Motion Illustration */}
        <div className="my-6 mx-auto w-72 h-44 rounded-3xl bg-sky-50 border-4 border-sky-200 flex items-center justify-center relative overflow-hidden">
          {currentMinigame === 'MG1_WASH_DISHES' && (
            <>
              <div className="w-28 h-28 rounded-full bg-white border-6 border-pink-400 shadow-inner flex items-center justify-center">
                <div className="w-10 h-8 rounded-full bg-amber-800/70 -translate-x-2 -translate-y-1" />
                <div className="w-7 h-6 rounded-full bg-rose-700/70 translate-x-2 translate-y-2" />
              </div>
              <div className="absolute animate-wiggle-sponge text-5xl">🧽</div>
              <div className="absolute top-4 right-8 text-2xl">🫧</div>
              <div className="absolute bottom-5 left-8 text-2xl">✨</div>
            </>
          )}

          {currentMinigame === 'MG2_MAKE_PANCAKE' && (
            <div className="w-full h-full bg-amber-50 flex flex-col items-center justify-center relative">
              <div className="animate-pancake-flip text-5xl">🥞</div>
              <div className="mt-1 text-5xl">🍳</div>
              <div className="absolute top-3 left-4 text-xs font-extrabold text-amber-700">
                前15s 搅面糊
              </div>
              <div className="absolute top-3 right-4 text-xs font-extrabold text-rose-600">
                后15s 甩锅翻面
              </div>
              <div className="absolute bottom-2 inset-x-0 text-xs font-extrabold text-slate-600">
                用力向上一甩，小心粘在天花板！
              </div>
            </div>
          )}

          {currentMinigame === 'MG3_CUT_FRUIT' && (
            <>
              <div className="flex items-center gap-4 text-5xl">
                <span>🍉</span>
                <span>🍓</span>
                <span>🍌</span>
              </div>
              <div className="absolute animate-slash-arc w-44 h-3 rounded-full bg-gradient-to-r from-pink-500 via-yellow-400 to-sky-400 shadow-lg" />
              <div className="absolute bottom-2 right-4 text-xs font-extrabold text-rose-600">
                避开 🧦 臭袜子！
              </div>
            </>
          )}

          {currentMinigame === 'MG4_EAT_DINNER' && (
            <div className="w-full h-full bg-rose-50 flex flex-col items-center justify-between py-3 relative">
              <div className="text-4xl">😋</div>
              <div className="animate-fork-feed text-4xl">🍴🍝</div>
              <div className="w-full h-7 bg-rose-200/80 border-t-2 border-rose-300 flex items-center justify-center gap-4 text-lg">
                <span>🍝</span>
                <span>🍕</span>
                <span>🍰</span>
                <span>🥦</span>
              </div>
            </div>
          )}

          {currentMinigame === 'MG5_JUMP_MUD' && (
            <div className="w-full h-full bg-emerald-50 flex flex-col items-center justify-end pb-4 relative">
              <div className="animate-gentle-hop flex flex-col items-center mb-1">
                <span className="text-4xl">🐷</span>
                <span className="text-2xl -mt-1">🥾🥾</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24 h-7 rounded-full bg-[#7C4A27] border-2 border-[#4A2A12] shadow-inner" />
                <div className="w-16 h-6 rounded-full bg-[#F59E0B] border-2 border-[#92400E] shadow-inner flex items-center justify-center text-xs font-extrabold text-white">
                  +30
                </div>
              </div>
              <div className="absolute top-3 left-5 text-2xl">💦</div>
              <div className="absolute top-3 right-5 text-2xl">🌟</div>
            </div>
          )}

          {currentMinigame === 'MG6_FIREWORKS' && (
            <div className="w-full h-full bg-[#122147] flex flex-col items-center justify-between py-4 relative">
              <div className="text-3xl">🎆 ✨ 🐷</div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="animate-ignite-down text-4xl">✋⬇️</div>
              </div>
              <div className="w-10 h-14 rounded-lg bg-pink-500 border-2 border-white flex items-center justify-center text-lg">
                🧨
              </div>
            </div>
          )}
        </div>

        <p className="text-lg sm:text-xl font-extrabold text-slate-700 leading-relaxed">
          {meta.instruction}
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="text-base font-extrabold text-slate-500">准备开始</span>
          <div className="w-16 h-16 rounded-2xl bg-[#FF6B9D] text-white font-display text-4xl font-bold flex items-center justify-center shadow-lg tabular-nums">
            {countNum}
          </div>
        </div>
      </div>
    </div>
  );
};
