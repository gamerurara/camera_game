import React from 'react';
import { CHARACTERS } from '../constants/characters';
import { CharacterId } from '../types/game';
import { useCustomCharacterUrl } from './CustomCharacterAssets';

interface CharacterAvatarSVGProps {
  characterId: CharacterId;
  size?: number;
  hasDuplicateBow?: boolean;
  bowColor?: string;
  className?: string;
}

/**
 * Classic British 2D flat picture-book side-profile character illustrations.
 * Automatically swaps to user drop-in images placed in public/assets/characters/ when present.
 * Vector SVG scales with infinite crispness at 1080p, 4K, and 8K.
 */
export const CharacterAvatarSVG: React.FC<CharacterAvatarSVGProps> = ({
  characterId,
  size = 84,
  hasDuplicateBow = false,
  bowColor = '#FACC15',
  className = '',
}) => {
  const def = CHARACTERS[characterId];
  const customUrl = useCustomCharacterUrl(characterId, 'portrait');
  const isPig =
    characterId === 'peppa' ||
    characterId === 'george' ||
    characterId === 'mummy' ||
    characterId === 'daddy' ||
    characterId === 'grandpa';

  if (customUrl) {
    return (
      <div
        style={{ width: size, height: size, borderColor: def.outlineColor }}
        className={`relative rounded-full overflow-hidden bg-[#E0F4FF] border-4 flex items-center justify-center shrink-0 ${className}`}
      >
        <img
          src={customUrl}
          alt={def.name}
          referrerPolicy="no-referrer"
          className="w-[88%] h-[88%] object-contain"
        />
        {hasDuplicateBow && (
          <span
            style={{ backgroundColor: bowColor }}
            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full border-2 border-slate-900 flex items-center justify-center text-[10px]"
            aria-hidden="true"
          >
            🎀
          </span>
        )}
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className={className}
      aria-label={def.name}
    >
      {/* Sunny storybook frame circle */}
      <circle
        cx="70"
        cy="70"
        r="64"
        fill="#E0F4FF"
        stroke={def.outlineColor}
        strokeWidth="5"
      />
      {/* Soft green meadow arc inside badge */}
      <path
        d="M14 98 Q70 84 126 98 A62 62 0 0 1 14 98 Z"
        fill="#8EE06E"
      />

      {/* Classic Picture-Book Pig Characters (Peppa, George, Mummy, Daddy) */}
      {isPig && (
        <g>
          {/* Classic flat trapezoid dress / shirt */}
          <path
            d="M44 128 L52 84 Q70 80 88 84 L96 128 Z"
            fill={def.outfitColor}
            stroke={def.outlineColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Two cute stick arms */}
          <path
            d="M50 96 L32 88 M90 96 L108 88"
            stroke={def.skinColor}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M50 96 L32 88 M90 96 L108 88"
            stroke={def.outlineColor}
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Twin upright rounded pink ears on top-left of side-profile head */}
          <ellipse
            cx="65"
            cy="24"
            rx="7"
            ry="13"
            transform="rotate(-12 65 24)"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="3.8"
          />
          <ellipse
            cx="81"
            cy="25"
            rx="7"
            ry="13"
            transform="rotate(8 81 25)"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="3.8"
          />

          {/* Iconic Side-Profile Curved Snout + Round Head ("hairdryer" silhouette) */}
          <path
            d="M42 44 C30 43, 24 50, 26 60 C28 68, 36 69, 46 69 C50 83, 62 91, 77 90 C94 89, 106 76, 105 58 C104 41, 90 30, 73 31 C62 32, 54 38, 48 44 Z"
            fill={def.skinColor}
            stroke={def.outlineColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />

          {/* Flat oval snout tip with two crisp nostrils */}
          <ellipse
            cx="32"
            cy="55"
            rx="7.5"
            ry="12.5"
            transform="rotate(-8 32 55)"
            fill="#FF9EB8"
            stroke={def.outlineColor}
            strokeWidth="3.6"
          />
          <circle cx="30" cy="52" r="2.3" fill={def.outlineColor} />
          <circle cx="35" cy="57" r="2.3" fill={def.outlineColor} />

          {/* Iconic Twin Side-by-Side Eyes */}
          <circle cx="57" cy="49" r="6.5" fill="#FFFFFF" stroke={def.outlineColor} strokeWidth="2.8" />
          <circle cx="55.5" cy="49" r="3" fill="#0F172A" />
          <circle cx="74" cy="48" r="6.5" fill="#FFFFFF" stroke={def.outlineColor} strokeWidth="2.8" />
          <circle cx="72.5" cy="48" r="3" fill="#0F172A" />

          {/* Signature large single rosy circle cheek */}
          <circle cx="85" cy="65" r="10.5" fill={def.cheekColor} opacity="0.82" />

          {/* Bright cheerful side smile */}
          <path
            d="M52 71 Q63 82 75 74"
            fill="none"
            stroke="#D92D6B"
            strokeWidth="3.8"
            strokeLinecap="round"
          />

          {/* Mummy Pig signature eyelashes & sweet ribbon */}
          {characterId === 'mummy' && (
            <g stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round">
              <line x1="53" y1="42" x2="50" y2="38" />
              <line x1="57" y1="41" x2="57" y2="37" />
              <line x1="71" y1="41" x2="69" y2="37" />
              <line x1="76" y1="41" x2="77" y2="37" />
            </g>
          )}

          {/* Daddy Pig signature thin round black glasses & cute chin stubble */}
          {characterId === 'daddy' && (
            <g>
              <g fill="none" stroke="#1E293B" strokeWidth="3">
                <circle cx="57" cy="49" r="9.5" />
                <circle cx="74" cy="48" r="9.5" />
                <line x1="66.5" y1="48.5" x2="64.5" y2="48.5" />
                <line x1="83.5" y1="48" x2="100" y2="46" />
              </g>
              <path
                d="M66 84 Q78 88 92 80"
                fill="none"
                stroke="#B45309"
                strokeWidth="2.6"
                strokeDasharray="3 4"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* George's tiny cute green Mr. Dinosaur badge */}
          {characterId === 'george' && (
            <g transform="translate(96, 86)">
              <circle cx="0" cy="0" r="11" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
              <polygon points="-5,-9 0,-15 5,-9" fill="#FACC15" />
              <circle cx="-3" cy="-2" r="2" fill="#FFFFFF" />
              <circle cx="-3.5" cy="-2" r="1" fill="#0F172A" />
            </g>
          )}

          {/* Grandpa Pig captain hat + fluffy white beard */}
          {characterId === 'grandpa' && (
            <g>
              {/* Fluffy white beard */}
              <path
                d="M52 78 Q62 96 76 96 Q94 94 102 74 Q92 80 80 79 Q66 80 52 78 Z"
                fill="#FFFFFF"
                stroke="#94A3B8"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Sailor captain hat */}
              <path
                d="M46 31 Q74 14 100 32 L96 40 L48 39 Z"
                fill="#FFFFFF"
                stroke="#1E3A8A"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <rect x="48" y="34" width="48" height="6" rx="2" fill="#1E3A8A" />
              <circle cx="72" cy="28" r="4.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
            </g>
          )}
        </g>
      )}

      {/* Suzy Sheep — Classic side-profile storybook sheep */}
      {characterId === 'suzy' && (
        <g>
          <path
            d="M44 128 L52 84 Q70 80 88 84 L96 128 Z"
            fill={def.outfitColor}
            stroke={def.outlineColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Droopy sheep ears */}
          <ellipse cx="96" cy="48" rx="7" ry="15" transform="rotate(-28 96 48)" fill="#FFFBEB" stroke="#92400E" strokeWidth="3.5" />
          {/* Side-profile sheep head */}
          <path
            d="M36 52 C28 53, 27 66, 36 72 C46 78, 56 88, 74 88 C92 88, 102 74, 100 56 C98 40, 86 30, 68 32 C54 33, 44 43, 36 52 Z"
            fill="#FFFDF6"
            stroke="#B45309"
            strokeWidth="3.8"
          />
          {/* Fluffy wool crown */}
          <g fill="#FFFFFF" stroke="#B45309" strokeWidth="3.2">
            <circle cx="58" cy="29" r="10" />
            <circle cx="72" cy="26" r="11" />
            <circle cx="86" cy="30" r="10" />
            <circle cx="96" cy="40" r="9" />
          </g>
          {/* Eyes & pink nose */}
          <circle cx="55" cy="50" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="53.5" cy="50" r="2.8" fill="#0F172A" />
          <circle cx="71" cy="49" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="69.5" cy="49" r="2.8" fill="#0F172A" />
          <circle cx="82" cy="64" r="9.5" fill="#FDA4AF" opacity="0.85" />
          <path d="M46 70 Q58 80 70 73" fill="none" stroke="#E11D48" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {/* Pedro Pony — Classic side-profile storybook pony with glasses */}
      {characterId === 'pedro' && (
        <g>
          <path
            d="M44 128 L52 84 Q70 80 88 84 L96 128 Z"
            fill={def.outfitColor}
            stroke={def.outlineColor}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Pony ears */}
          <polygon points="62,34 65,14 74,31" fill="#E8C59E" stroke="#78350F" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="78,34 85,15 90,34" fill="#E8C59E" stroke="#78350F" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Side pony head */}
          <path
            d="M34 50 C25 52, 24 66, 34 73 C44 80, 56 89, 74 88 C92 87, 103 74, 101 56 C99 40, 86 30, 68 32 C54 33, 44 43, 34 50 Z"
            fill="#E8C59E"
            stroke="#78350F"
            strokeWidth="3.8"
          />
          {/* Dark brown mane */}
          <path d="M74 28 Q94 32 104 52 Q98 64 96 78" fill="none" stroke="#451A03" strokeWidth="9" strokeLinecap="round" />
          {/* Big round glasses */}
          <circle cx="56" cy="50" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="54.5" cy="50" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="49" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="70.5" cy="49" r="2.8" fill="#0F172A" />
          <g fill="none" stroke="#1E3A8A" strokeWidth="3.2">
            <circle cx="56" cy="50" r="9.5" />
            <circle cx="72" cy="49" r="9.5" />
            <line x1="65.5" y1="49.5" x2="62.5" y2="49.5" />
          </g>
          <circle cx="34" cy="61" r="2.4" fill="#78350F" />
          <path d="M46 72 Q58 81 71 74" fill="none" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}

      {/* Rebecca Rabbit — Tall bunny ears + twitchy pink nose */}
      {characterId === 'rebecca' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" strokeLinejoin="round" />
          {/* Tall twin bunny ears */}
          <ellipse cx="64" cy="24" rx="8" ry="22" transform="rotate(-12 64 24)" fill="#E7D5C4" stroke="#9A7B63" strokeWidth="3.6" />
          <ellipse cx="64" cy="24" rx="3.8" ry="13" transform="rotate(-12 64 24)" fill="#FBCFE8" />
          <ellipse cx="82" cy="23" rx="8" ry="22" transform="rotate(14 82 23)" fill="#E7D5C4" stroke="#9A7B63" strokeWidth="3.6" />
          <ellipse cx="82" cy="23" rx="3.8" ry="13" transform="rotate(14 82 23)" fill="#FBCFE8" />
          {/* Bunny head */}
          <path
            d="M36 56 C27 57, 27 68, 37 74 C47 80, 56 89, 74 88 C92 87, 102 74, 100 57 C98 42, 85 33, 68 34 C54 35, 44 46, 36 56 Z"
            fill="#E7D5C4"
            stroke="#9A7B63"
            strokeWidth="3.8"
          />
          {/* Eyes, pink bunny nose & whiskers */}
          <circle cx="56" cy="52" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="54.5" cy="52" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="51" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="70.5" cy="51" r="2.8" fill="#0F172A" />
          <ellipse cx="32" cy="62" rx="4.5" ry="3.5" fill="#FB7185" stroke="#9A7B63" strokeWidth="2" />
          <g stroke="#78350F" strokeWidth="2" strokeLinecap="round">
            <line x1="22" y1="60" x2="31" y2="62" />
            <line x1="23" y1="67" x2="32" y2="65" />
          </g>
          <circle cx="83" cy="66" r="9.5" fill="#FDA4AF" opacity="0.82" />
          <path d="M48 73 Q60 82 72 75" fill="none" stroke="#E11D48" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}

      {/* Danny Dog — Warm brown floppy puppy ears + black dog nose */}
      {characterId === 'danny' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" strokeLinejoin="round" />
          {/* Floppy brown dog ears */}
          <ellipse cx="95" cy="54" rx="9" ry="18" transform="rotate(-18 95 54)" fill="#A16207" stroke="#713F12" strokeWidth="3.6" />
          <ellipse cx="64" cy="29" rx="7" ry="12" transform="rotate(-18 64 29)" fill="#A16207" stroke="#713F12" strokeWidth="3.4" />
          {/* Puppy head */}
          <path
            d="M32 52 C24 54, 24 68, 35 74 C46 80, 56 89, 74 88 C92 87, 102 74, 100 56 C98 40, 85 31, 68 32 C54 33, 44 44, 32 52 Z"
            fill="#C89B6E"
            stroke="#7C4A22"
            strokeWidth="3.8"
          />
          {/* Big shiny black dog nose */}
          <ellipse cx="30" cy="58" rx="6.5" ry="5.5" fill="#0F172A" />
          <circle cx="28.5" cy="56.5" r="1.8" fill="#FFFFFF" />
          <circle cx="56" cy="50" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="54.5" cy="50" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="49" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="70.5" cy="49" r="2.8" fill="#0F172A" />
          <circle cx="83" cy="65" r="9.5" fill="#FDBA74" opacity="0.82" />
          <path d="M46 72 Q58 82 71 75" fill="none" stroke="#7C2D12" strokeWidth="3.6" strokeLinecap="round" />
        </g>
      )}

      {/* Candy Cat — Pointy ginger kitty ears + whiskers */}
      {characterId === 'candy' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" strokeLinejoin="round" />
          {/* Pointy cat ears */}
          <polygon points="50,42 54,18 69,36" fill="#FDBA74" stroke="#C2410C" strokeWidth="3.6" strokeLinejoin="round" />
          <polygon points="55,36 57,24 64,34" fill="#FBCFE8" />
          <polygon points="75,36 88,18 93,42" fill="#FDBA74" stroke="#C2410C" strokeWidth="3.6" strokeLinejoin="round" />
          <polygon points="80,35 86,24 89,36" fill="#FBCFE8" />
          {/* Round kitty face */}
          <ellipse cx="70" cy="60" rx="31" ry="27" fill="#FDBA74" stroke="#C2410C" strokeWidth="3.8" />
          {/* Tiger forehead stripes */}
          <g stroke="#EA580C" strokeWidth="3" strokeLinecap="round">
            <line x1="64" y1="35" x2="64" y2="42" />
            <line x1="70" y1="34" x2="70" y2="43" />
            <line x1="76" y1="35" x2="76" y2="42" />
          </g>
          <circle cx="57" cy="54" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="56" cy="54" r="2.8" fill="#0F172A" />
          <circle cx="83" cy="54" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="82" cy="54" r="2.8" fill="#0F172A" />
          {/* Cute pink cat nose & whiskers */}
          <polygon points="66,62 74,62 70,67" fill="#FB7185" />
          <g stroke="#7C2D12" strokeWidth="2.2" strokeLinecap="round">
            <line x1="34" y1="60" x2="49" y2="63" />
            <line x1="35" y1="68" x2="49" y2="67" />
            <line x1="106" y1="60" x2="91" y2="63" />
            <line x1="105" y1="68" x2="91" y2="67" />
          </g>
          <path d="M62 73 Q70 80 78 73" fill="none" stroke="#C2410C" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}

      {/* Emily Elephant — Big fan ears + upward curving trunk */}
      {characterId === 'emily' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" strokeLinejoin="round" />
          {/* Big gentle elephant ear */}
          <ellipse cx="96" cy="57" rx="18" ry="22" fill="#CBD5E1" stroke="#475569" strokeWidth="3.8" />
          <ellipse cx="96" cy="57" rx="10" ry="13" fill="#FBCFE8" opacity="0.7" />
          {/* Elephant head + curving trunk */}
          <path
            d="M44 52 C28 52, 22 46, 22 36 C22 30, 30 30, 31 37 C32 43, 38 43, 46 42 C52 34, 62 30, 74 31 C90 32, 102 44, 101 60 C100 77, 88 89, 71 89 C54 89, 44 76, 44 62 Z"
            fill="#CBD5E1"
            stroke="#475569"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <circle cx="58" cy="50" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="56.5" cy="50" r="2.8" fill="#0F172A" />
          <circle cx="74" cy="49" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="72.5" cy="49" r="2.8" fill="#0F172A" />
          <circle cx="83" cy="65" r="9.5" fill="#F9A8D4" opacity="0.82" />
          <path d="M52 72 Q63 81 74 74" fill="none" stroke="#E11D48" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}

      {/* Zoe Zebra — Crisp black & white stripes + spiky mane */}
      {characterId === 'zoe' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" strokeLinejoin="round" />
          {/* Striped spiky mane */}
          <path d="M74 26 L88 24 L84 36 L98 38 L92 48 L104 54 L94 64" fill="#0F172A" stroke="#0F172A" strokeWidth="3" strokeLinejoin="round" />
          {/* Zebra ears */}
          <polygon points="58,34 62,15 71,32" fill="#FFFFFF" stroke="#334155" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="74,33 82,16 88,34" fill="#FFFFFF" stroke="#334155" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Side zebra head */}
          <path
            d="M34 50 C25 52, 24 66, 34 73 C44 80, 56 89, 74 88 C92 87, 102 74, 100 56 C98 40, 86 30, 68 32 C54 33, 44 43, 34 50 Z"
            fill="#F8FAFC"
            stroke="#334155"
            strokeWidth="3.8"
          />
          {/* Iconic zebra stripes */}
          <g stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round">
            <line x1="65" y1="33" x2="63" y2="41" />
            <line x1="77" y1="34" x2="75" y2="42" />
            <line x1="94" y1="54" x2="86" y2="56" />
            <line x1="93" y1="66" x2="85" y2="66" />
          </g>
          {/* Dark muzzle tip */}
          <ellipse cx="32" cy="61" rx="6" ry="9" fill="#334155" />
          <circle cx="56" cy="50" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="54.5" cy="50" r="2.8" fill="#0F172A" />
          <circle cx="72" cy="49" r="6" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.4" />
          <circle cx="70.5" cy="49" r="2.8" fill="#0F172A" />
          <circle cx="80" cy="65" r="8.5" fill="#F9A8D4" opacity="0.8" />
          <path d="M46 72 Q58 81 70 74" fill="none" stroke="#E11D48" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      )}

      {/* AI Teddy Bear */}
      {characterId === 'ai_teddy' && (
        <g>
          <path d="M44 128 L52 84 Q70 80 88 84 L96 128 Z" fill={def.outfitColor} stroke={def.outlineColor} strokeWidth="4" />
          <circle cx="44" cy="34" r="14" fill="#D99B66" stroke="#78350F" strokeWidth="3.8" />
          <circle cx="44" cy="34" r="7" fill="#FDE68A" />
          <circle cx="96" cy="34" r="14" fill="#D99B66" stroke="#78350F" strokeWidth="3.8" />
          <circle cx="96" cy="34" r="7" fill="#FDE68A" />
          <circle cx="70" cy="60" r="32" fill="#D99B66" stroke="#78350F" strokeWidth="4" />
          <ellipse cx="70" cy="68" rx="14" ry="11" fill="#FDE68A" />
          <circle cx="58" cy="53" r="4.5" fill="#0F172A" />
          <circle cx="82" cy="53" r="4.5" fill="#0F172A" />
          <ellipse cx="70" cy="64" rx="5.5" ry="4" fill="#451A03" />
          <path d="M62 73 Q70 80 78 73" fill="none" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* AI Mr. Dinosaur */}
      {characterId === 'ai_dino' && (
        <g>
          <path d="M46 128 L56 82 L88 82 L98 128 Z" fill="#22C55E" stroke="#065F46" strokeWidth="4" />
          {/* Spikes */}
          <polygon points="88,42 104,34 94,54" fill="#FACC15" stroke="#065F46" strokeWidth="3" />
          <polygon points="94,58 110,54 96,72" fill="#FACC15" stroke="#065F46" strokeWidth="3" />
          {/* Side dino head */}
          <path
            d="M28 52 C26 42, 42 36, 62 36 C82 36, 96 48, 94 64 C92 78, 76 86, 54 84 L32 76 L46 66 L28 62 Z"
            fill="#34D399"
            stroke="#065F46"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <circle cx="56" cy="50" r="6" fill="#FFFFFF" stroke="#065F46" strokeWidth="2.5" />
          <circle cx="54.5" cy="50" r="2.8" fill="#0F172A" />
          {/* Cute tiny white teeth */}
          <polygon points="36,64 40,71 44,65" fill="#FFFFFF" />
          <polygon points="44,66 48,72 52,66" fill="#FFFFFF" />
        </g>
      )}

      {/* Duplicate character ribbon bow */}
      {hasDuplicateBow && (
        <g transform="translate(102, 28) rotate(18)">
          <ellipse cx="-10" cy="0" rx="10" ry="6" fill={bowColor} stroke="#1E293B" strokeWidth="2.5" />
          <ellipse cx="10" cy="0" rx="10" ry="6" fill={bowColor} stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="0" cy="0" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
        </g>
      )}
    </svg>
  );
};
