import React from 'react';
import { Camera, MousePointerClick, AlertCircle } from 'lucide-react';
import { SELECTABLE_CHARACTER_IDS, CHARACTERS } from '../constants/characters';
import { CharacterAvatarSVG } from '../graphics/CharacterAvatarSVG';
import { useGameStore } from '../store/useGameStore';
import { soundEngine } from '../audio/SoundEngine';

interface BootScreenProps {
  onStartWithCamera: () => void;
  onStartWithMouseSim: () => void;
}

export const BootScreen: React.FC<BootScreenProps> = ({
  onStartWithCamera,
  onStartWithMouseSim,
}) => {
  const cameraStatus = useGameStore((s) => s.cameraStatus);
  const cameraError = useGameStore((s) => s.cameraError);
  const modelProgress = useGameStore((s) => s.modelProgress);

  const isLoading = cameraStatus === 'requesting' || cameraStatus === 'loading_model';

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-8 py-6">
      <div className="w-full max-w-4xl rounded-[36px] bg-[#FFFDF6]/96 border-[6px] border-[#FF6B9D] shadow-2xl px-10 py-8 text-center animate-pop-in">
        {/* Storybook title */}
        <p className="text-sm font-extrabold tracking-wide text-[#E15B88]">
          多人客厅体感派对 · MoveNet 四赛道实景互动
        </p>
        <h1 className="font-display text-5xl sm:text-6xl font-bold text-[#BE185D] mt-1 tracking-tight">
          小猪佩奇：欢乐大聚餐
        </h1>
        <p className="text-base sm:text-lg font-bold text-slate-600 mt-2 max-w-2xl mx-auto">
          最多 4 人同屏站位，挥手扫脸趣味变身，畅玩洗餐盘、摊煎饼、切水果、干饭、跳泥坑、放烟花 6 大派对关卡！
        </p>

        {/* Character Showcase Strip (12 Selectable Face-Change Characters) */}
        <div className="mt-5 grid grid-cols-6 gap-x-3 gap-y-3 max-w-3xl mx-auto">
          {SELECTABLE_CHARACTER_IDS.map((charId, idx) => (
            <div key={charId} className="flex flex-col items-center gap-1">
              <div
                className="animate-gentle-hop"
                style={{ animationDelay: `${(idx % 6) * 0.12}s` }}
              >
                <CharacterAvatarSVG characterId={charId} size={64} />
              </div>
              <span className="text-xs sm:text-sm font-extrabold text-slate-700 whitespace-nowrap">
                {CHARACTERS[charId].name}
              </span>
            </div>
          ))}
        </div>

        {/* Loading Progress or Error Notice */}
        {isLoading && (
          <div className="mt-6 max-w-md mx-auto">
            <div className="flex items-center justify-between text-sm font-bold text-slate-700 mb-1.5">
              <span>
                {cameraStatus === 'requesting'
                  ? '正在申请摄像头权限...'
                  : '正在加载 MoveNet WebGL 姿态引擎...'}
              </span>
              <span className="tabular-nums">{modelProgress}%</span>
            </div>
            <div className="h-4 w-full rounded-full bg-rose-100 overflow-hidden border-2 border-rose-200">
              <div
                className="h-full bg-gradient-to-r from-[#FF6B9D] to-[#FACC15] transition-all duration-200"
                style={{ width: `${Math.max(12, modelProgress)}%` }}
              />
            </div>
          </div>
        )}

        {cameraError && (
          <div className="mt-5 max-w-xl mx-auto flex items-center justify-center gap-2 rounded-2xl bg-amber-50 border-2 border-amber-300 px-4 py-2.5 text-sm font-bold text-amber-900">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>{cameraError}</span>
          </div>
        )}

        {/* Primary & Secondary Entry Actions */}
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              soundEngine.unlock();
              onStartWithCamera();
            }}
            className="flex items-center justify-center gap-2.5 rounded-2xl bg-[#FF6B9D] hover:bg-[#F43F5E] disabled:opacity-60 text-white font-display text-2xl font-bold px-8 py-4 shadow-lg border-b-4 border-[#BE185D] active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Camera className="w-6 h-6" />
            <span>开启摄像头开始聚餐</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              soundEngine.unlock();
              onStartWithMouseSim();
            }}
            className="flex items-center justify-center gap-2.5 rounded-2xl bg-[#38BDF8] hover:bg-[#0EA5E9] disabled:opacity-60 text-white font-display text-2xl font-bold px-7 py-4 shadow-lg border-b-4 border-[#0369A1] active:translate-y-0.5 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MousePointerClick className="w-6 h-6" />
            <span>模拟鼠标模式体验</span>
          </button>
        </div>

        {/* Clean unboxed footer guidance */}
        <div className="mt-5 flex items-center justify-center gap-3 text-xs sm:text-sm font-bold text-slate-500">
          <span>推荐全屏游玩 (F11)</span>
          <span aria-hidden="true">·</span>
          <span>1920×1080 自适应客厅大屏</span>
          <span aria-hidden="true">·</span>
          <span>无摄像头亦可随时在左上角切换模拟测试</span>
        </div>
      </div>
    </div>
  );
};
