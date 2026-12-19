import React from 'react';
import { CHARACTERS } from '../constants/characters';
import { CharacterId } from '../types/game';

interface CharacterAvatarSVGProps {
  characterId: CharacterId;
  size?: number;
  hasDuplicateBow?: boolean;
  bowColor?: string;
  className?: string;
}

export const CharacterAvatarSVG: React.FC<CharacterAvatarSVGProps> = ({
  characterId,
  size = 84,
  hasDuplicateBow = false,
  bowColor = '#FACC15',
  className = '',
}) => {
  const def = CHARACTERS[characterId];
  const isPig =
    characterId === 'peppa' ||
    characterId === 'george' ||
    characterId === 'mummy' ||
    characterId === 'daddy';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      aria-label={def.name}
    >
      {/* Background circle */}
      <circle cx="60" cy="64" r="50" fill="#FFFDF6" stroke={def.outlineColor} strokeWidth="4" />

      {/* Body dress/shirt */}
      <path
        d="M28 112 C32 88, 44 82, 60 82 C76 82, 88 88, 92 112 Z"
        fill={def.outfitColor}
        stroke={def.outlineColor}
        strokeWidth="3.5"
      />

      {/* Ears / Top Features */}
      {isPig && (
        <>
          <ellipse
            cx="40"
            cy="24"
            rx="8.5"
            ry="15"
            transform="rotate(-14 40 24)"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="3.5"
          />
          <ellipse
            cx="80"
            cy="24"
            rx="8.5"
            ry="15"
            transform="rotate(14 80 24)"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="3.5"
          />
        </>
      )}

      {characterId === 'suzy' && (
        <>
          <ellipse
            cx="24"
            cy="56"
            rx="8"
            ry="15"
            transform="rotate(24 24 56)"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="3.5"
          />
          <ellipse
            cx="96"
            cy="56"
            rx="8"
            ry="15"
            transform="rotate(-24 96 56)"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="3.5"
          />
        </>
      )}

      {characterId === 'pedro' && (
        <>
          <polygon
            points="34,34 40,12 49,30"
            fill="#E8C59E"
            stroke="#92400E"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <polygon
            points="86,34 80,12 71,30"
            fill="#E8C59E"
            stroke="#92400E"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
        </>
      )}

      {characterId === 'ai_teddy' && (
        <>
          <circle cx="34" cy="30" r="13" fill="#D99B66" stroke="#854D0E" strokeWidth="3.5" />
          <circle cx="34" cy="30" r="6" fill="#FDE68A" />
          <circle cx="86" cy="30" r="13" fill="#D99B66" stroke="#854D0E" strokeWidth="3.5" />
          <circle cx="86" cy="30" r="6" fill="#FDE68A" />
        </>
      )}

      {characterId === 'ai_dino' && (
        <>
          <polygon points="36,34 44,14 52,32" fill="#FACC15" stroke="#047857" strokeWidth="3" />
          <polygon points="52,30 60,10 68,30" fill="#FACC15" stroke="#047857" strokeWidth="3" />
          <polygon points="68,32 76,14 84,34" fill="#FACC15" stroke="#047857" strokeWidth="3" />
        </>
      )}

      {/* Main Head */}
      <circle
        cx="60"
        cy="56"
        r="31"
        fill={def.skinColor}
        stroke={def.outlineColor}
        strokeWidth="3.5"
      />

      {/* Fluffy wool on Suzy's head */}
      {characterId === 'suzy' && (
        <g fill="#FFFBEB" stroke="#D97706" strokeWidth="3">
          <circle cx="42" cy="29" r="10" />
          <circle cx="54" cy="25" r="11" />
          <circle cx="67" cy="25" r="11" />
          <circle cx="78" cy="29" r="10" />
        </g>
      )}

      {/* George mini dino cap */}
      {characterId === 'george' && (
        <g>
          <path d="M46 28 A14 14 0 0 1 74 28 Z" fill="#22C55E" stroke="#15803D" strokeWidth="3" />
          <polygon points="56,16 60,8 64,16" fill="#FACC15" />
        </g>
      )}

      {/* Mummy bow */}
      {characterId === 'mummy' && (
        <g transform="translate(60, 24)">
          <ellipse cx="-11" cy="0" rx="10" ry="6.5" fill="#FB923C" stroke="#C2410C" strokeWidth="2.5" />
          <ellipse cx="11" cy="0" rx="10" ry="6.5" fill="#FB923C" stroke="#C2410C" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="4.5" fill="#FDE047" stroke="#C2410C" strokeWidth="2.5" />
        </g>
      )}

      {/* Eyes */}
      <circle cx="49" cy="49" r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="50" cy="49" r="2.5" fill="#0F172A" />
      <circle cx="71" cy="49" r="5.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="72" cy="49" r="2.5" fill="#0F172A" />

      {/* Daddy & Pedro glasses */}
      {(characterId === 'daddy' || characterId === 'pedro') && (
        <g
          fill="none"
          stroke={characterId === 'daddy' ? '#1E293B' : '#1D4ED8'}
          strokeWidth="3"
        >
          <circle cx="49" cy="49" r="9.5" />
          <circle cx="71" cy="49" r="9.5" />
          <line x1="58.5" y1="49" x2="61.5" y2="49" />
        </g>
      )}

      {/* Rosy Cheeks */}
      <circle cx="38" cy="60" r="6" fill={def.cheekColor} opacity="0.7" />
      <circle cx="82" cy="60" r="6" fill={def.cheekColor} opacity="0.7" />

      {/* Snout for pigs */}
      {isPig && (
        <g>
          <ellipse
            cx="60"
            cy="59"
            rx="12"
            ry="8.5"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="3"
          />
          <circle cx="56" cy="59" r="2.2" fill={def.outlineColor} />
          <circle cx="64" cy="59" r="2.2" fill={def.outlineColor} />
        </g>
      )}

      {/* Smile */}
      <path
        d="M50 72 Q60 80 70 72"
        fill="none"
        stroke={def.outlineColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Duplicate character ribbon bow */}
      {hasDuplicateBow && (
        <g transform="translate(86, 22) rotate(18)">
          <ellipse cx="-8" cy="0" rx="8" ry="5" fill={bowColor} stroke="#1E293B" strokeWidth="2.2" />
          <ellipse cx="8" cy="0" rx="8" ry="5" fill={bowColor} stroke="#1E293B" strokeWidth="2.2" />
          <circle cx="0" cy="0" r="3.8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
};
