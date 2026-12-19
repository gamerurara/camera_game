import React from 'react';
import { Eye, EyeOff, FastForward, MousePointerClick, Video, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { soundEngine } from '../audio/SoundEngine';

interface DebugToolbarProps {
  onRequestCamera: () => void;
}

export const DebugToolbar: React.FC<DebugToolbarProps> = ({ onRequestCamera }) => {
  const phase = useGameStore((s) => s.phase);
  const showSkeletonDebug = useGameStore((s) => s.showSkeletonDebug);
  const mouseSimMode = useGameStore((s) => s.mouseSimMode);
  const isMuted = useGameStore((s) => s.isMuted);
  const cameraStatus = useGameStore((s) => s.cameraStatus);

  const toggleSkeletonDebug = useGameStore((s) => s.toggleSkeletonDebug);
  const toggleMouseSimMode = useGameStore((s) => s.toggleMouseSimMode);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const skipCurrentPhase = useGameStore((s) => s.skipCurrentPhase);

  const handleToggleMouse = () => {
    soundEngine.unlock();
    if (mouseSimMode && cameraStatus !== 'ready') {
      toggleMouseSimMode();
      onRequestCamera();
    } else {
      toggleMouseSimMode();
    }
  };

  const handleToggleMute = () => {
    soundEngine.unlock();
    const nextMuted = !isMuted;
    toggleMuted();
    soundEngine.setMuted(nextMuted);
  };

  return (
    <div className="absolute top-3 left-3 z-40 flex items-center gap-1.5 rounded-xl bg-slate-900/80 backdrop-blur-md p-1.5 text-xs font-semibold text-white shadow-lg border border-white/15">
      <button
        type="button"
        onClick={toggleSkeletonDebug}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          showSkeletonDebug
            ? 'bg-amber-400 text-slate-950'
            : 'bg-white/10 text-slate-100 hover:bg-white/20'
        }`}
        title="切换 MoveNet 骨架与脸部触发框调试线"
      >
        {showSkeletonDebug ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
        <span>骨架调试线</span>
      </button>

      <button
        type="button"
        onClick={handleToggleMouse}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          mouseSimMode
            ? 'bg-sky-400 text-slate-950'
            : 'bg-white/10 text-slate-100 hover:bg-white/20'
        }`}
        title="无摄像头时开启模拟鼠标测试模式"
      >
        {mouseSimMode ? (
          <MousePointerClick className="w-3.5 h-3.5" />
        ) : (
          <Video className="w-3.5 h-3.5" />
        )}
        <span>{mouseSimMode ? '模拟鼠标中' : '模拟鼠标测试'}</span>
      </button>

      {phase !== 'BOOT_CAMERA' && phase !== 'FINAL_VICTORY' && (
        <button
          type="button"
          onClick={() => {
            soundEngine.unlock();
            skipCurrentPhase();
          }}
          className="flex items-center gap-1 rounded-lg bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 px-2.5 py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="快速跳过当前阶段方便调试闭环"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>跳过本阶段</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleToggleMute}
        className="flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white transition-colors shrink-0 cursor-pointer"
        aria-label={isMuted ? '取消静音' : '静音'}
        title={isMuted ? '开启声音' : '静音'}
      >
        {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-300" /> : <Volume2 className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
};
