import { useEffect, useState } from 'react';
import { CharacterId } from '../types/game';

export type AssetSlot = 'portrait' | 'mask';

interface ResolvedAsset {
  url: string;
  img: HTMLImageElement;
}

const ALL_CHARACTER_IDS: CharacterId[] = [
  'peppa',
  'george',
  'mummy',
  'daddy',
  'suzy',
  'pedro',
  'rebecca',
  'danny',
  'candy',
  'emily',
  'zoe',
  'grandpa',
  'ai_teddy',
  'ai_dino',
];

function getCandidateUrls(charId: CharacterId, slot: AssetSlot): string[] {
  const base = `/assets/characters/char_${charId}`;
  if (slot === 'mask') {
    return [`${base}_mask.png`, `${base}_mask.webp`];
  }
  return [`${base}.png`, `${base}_idle.png`, `${base}.webp`, `${base}_idle.webp`];
}

class CustomCharacterAssetRegistry {
  private portraits = new Map<CharacterId, ResolvedAsset>();
  private masks = new Map<CharacterId, ResolvedAsset>();
  private initialized = false;
  private listeners = new Set<() => void>();

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    ALL_CHARACTER_IDS.forEach((charId) => {
      void this.probeAndLoad(charId, 'portrait');
      void this.probeAndLoad(charId, 'mask');
    });
  }

  private async probeAndLoad(charId: CharacterId, slot: AssetSlot): Promise<void> {
    const candidates = getCandidateUrls(charId, slot);
    for (const url of candidates) {
      try {
        const res = await fetch(url, { method: 'HEAD' });
        const ct = res.headers.get('content-type') || '';
        // Reject SPA index.html fallback responses cleanly
        if (!res.ok || !ct.startsWith('image/')) continue;

        const img = new Image();
        img.decoding = 'async';
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image load failed'));
          img.src = url;
        });

        if (img.naturalWidth > 0) {
          const targetMap = slot === 'mask' ? this.masks : this.portraits;
          targetMap.set(charId, { url, img });
          this.notify();
          return;
        }
      } catch {
        // Silently fall through to next candidate or built-in vector art
      }
    }
  }

  getImage(charId: CharacterId, slot: AssetSlot): HTMLImageElement | null {
    this.init();
    const map = slot === 'mask' ? this.masks : this.portraits;
    return map.get(charId)?.img ?? null;
  }

  getUrl(charId: CharacterId, slot: AssetSlot): string | null {
    this.init();
    const map = slot === 'mask' ? this.masks : this.portraits;
    return map.get(charId)?.url ?? null;
  }

  subscribe(listener: () => void): () => void {
    this.init();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }
}

export const customCharacterAssets = new CustomCharacterAssetRegistry();

export function useCustomCharacterUrl(charId: CharacterId, slot: AssetSlot = 'portrait'): string | null {
  const [url, setUrl] = useState<string | null>(() => customCharacterAssets.getUrl(charId, slot));

  useEffect(() => {
    setUrl(customCharacterAssets.getUrl(charId, slot));
    return customCharacterAssets.subscribe(() => {
      setUrl(customCharacterAssets.getUrl(charId, slot));
    });
  }, [charId, slot]);

  return url;
}
