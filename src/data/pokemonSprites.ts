import { SPECIES_BY_ID } from './monsters';
import { getMonsterSpriteUrl } from '../phaser/pixelSprites';

const POKEAPI_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

export interface SpriteCandidate {
  url: string;
  flipX?: boolean;
  pixelated?: boolean;
  isLocalFallback?: boolean;
}

const failedSpriteUrls = new Set<string>();
const loadedSpriteUrls = new Set<string>();
const resolvedSpriteCache = new Map<string, SpriteCandidate>();
const inFlightSpriteProbes = new Map<string, Promise<SpriteCandidate>>();

const PROBE_HANG_TIMEOUT_MS = 10000;

export function getSpriteCacheKey(
  speciesId: number,
  variant: 'front' | 'back' | 'artwork' | 'icon' = 'front',
  shiny = false
): string {
  return `${speciesId}:${variant}:${shiny ? 1 : 0}`;
}

export function isSpriteUrlFailed(url: string): boolean {
  return failedSpriteUrls.has(url);
}

export function isSpriteUrlLoaded(url: string): boolean {
  return loadedSpriteUrls.has(url);
}

export function markSpriteUrlFailed(url: string): void {
  if (!url || url.startsWith('data:')) return;
  loadedSpriteUrls.delete(url);
  failedSpriteUrls.add(url);
}

export function markSpriteUrlLoaded(url: string): void {
  if (!url) return;
  failedSpriteUrls.delete(url);
  loadedSpriteUrls.add(url);
}

export function getResolvedSpriteCandidate(
  speciesId: number,
  variant: 'front' | 'back' | 'artwork' | 'icon' = 'front',
  shiny = false
): SpriteCandidate | null {
  const key = getSpriteCacheKey(speciesId, variant, shiny);
  const cached = resolvedSpriteCache.get(key);
  if (cached) return cached;

  // If the top-priority external candidate is already verified loaded, lock and return it immediately
  const candidates = getPokemonSpriteCandidates(speciesId, { variant, shiny });
  const top = candidates.find((c) => !c.isLocalFallback);
  if (top && loadedSpriteUrls.has(top.url)) {
    resolvedSpriteCache.set(key, top);
    return top;
  }

  return null;
}

export function lockResolvedSpriteCandidate(
  speciesId: number,
  variant: 'front' | 'back' | 'artwork' | 'icon',
  shiny: boolean,
  candidate: SpriteCandidate
): void {
  const key = getSpriteCacheKey(speciesId, variant, shiny);
  resolvedSpriteCache.set(key, candidate);
}

export function getFallbackSpriteUrl(speciesId: number, shiny = false): string {
  if (typeof document === 'undefined') return '';
  try {
    return getMonsterSpriteUrl(speciesId, shiny);
  } catch {
    return '';
  }
}

export function getNationalDexId(speciesId: number): number {
  const sp = SPECIES_BY_ID[speciesId];
  if (!sp) return Math.max(1, speciesId);
  if (sp.spriteDexId && sp.spriteDexId > 0) return sp.spriteDexId;
  const parsed = parseInt(sp.dexNumber, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : speciesId;
}

/**
 * Returns an ordered candidate list of authentic official Pokémon sprites
 * (animated Showdown sprites -> official pixel sprites -> Home/artwork -> local canvas fallback)
 * filtering out empty or genuinely failed external URLs while always preserving a guaranteed local fallback.
 */
export function getPokemonSpriteCandidates(
  speciesId: number,
  options: {
    variant?: 'front' | 'back' | 'artwork' | 'icon';
    shiny?: boolean;
  } = {}
): SpriteCandidate[] {
  const variant = options.variant ?? 'front';
  const shiny = Boolean(options.shiny);
  const natId = getNationalDexId(speciesId);
  const shinySeg = shiny ? 'shiny/' : '';
  const fallbackUrl = getFallbackSpriteUrl(speciesId, shiny);

  let raw: SpriteCandidate[];

  if (variant === 'artwork') {
    raw = [
      { url: `${POKEAPI_BASE}/other/official-artwork/${shinySeg}${natId}.png`, pixelated: false },
      { url: `${POKEAPI_BASE}/other/home/${shinySeg}${natId}.png`, pixelated: false },
      { url: `${POKEAPI_BASE}/${shinySeg}${natId}.png`, pixelated: true },
      { url: fallbackUrl, pixelated: true, isLocalFallback: true },
    ];
  } else if (variant === 'icon') {
    raw = [
      { url: `${POKEAPI_BASE}/${shinySeg}${natId}.png`, pixelated: true },
      { url: `${POKEAPI_BASE}/other/official-artwork/${shinySeg}${natId}.png`, pixelated: false },
      { url: `${POKEAPI_BASE}/other/home/${shinySeg}${natId}.png`, pixelated: false },
      { url: fallbackUrl, pixelated: true, isLocalFallback: true },
    ];
  } else if (variant === 'back') {
    raw = [
      { url: `${POKEAPI_BASE}/other/showdown/back/${shinySeg}${natId}.gif`, pixelated: true },
      { url: `${POKEAPI_BASE}/back/${shinySeg}${natId}.png`, pixelated: true },
      { url: `${POKEAPI_BASE}/other/showdown/${shinySeg}${natId}.gif`, flipX: true, pixelated: true },
      { url: `${POKEAPI_BASE}/${shinySeg}${natId}.png`, flipX: true, pixelated: true },
      { url: `${POKEAPI_BASE}/other/home/${shinySeg}${natId}.png`, flipX: true, pixelated: false },
      { url: `${POKEAPI_BASE}/other/official-artwork/${shinySeg}${natId}.png`, flipX: true, pixelated: false },
      { url: fallbackUrl, flipX: true, pixelated: true, isLocalFallback: true },
    ];
  } else {
    // 'front'
    raw = [
      { url: `${POKEAPI_BASE}/other/showdown/${shinySeg}${natId}.gif`, pixelated: true },
      { url: `${POKEAPI_BASE}/${shinySeg}${natId}.png`, pixelated: true },
      { url: `${POKEAPI_BASE}/other/home/${shinySeg}${natId}.png`, pixelated: false },
      { url: `${POKEAPI_BASE}/other/official-artwork/${shinySeg}${natId}.png`, pixelated: false },
      { url: fallbackUrl, pixelated: true, isLocalFallback: true },
    ];
  }

  return raw.filter((c) => Boolean(c.url) && (c.isLocalFallback || !failedSpriteUrls.has(c.url)));
}

function loadSingleImage(url: string): Promise<'ok' | 'error' | 'timeout'> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve('error');
      return;
    }
    if (loadedSpriteUrls.has(url)) {
      resolve('ok');
      return;
    }
    if (failedSpriteUrls.has(url)) {
      resolve('error');
      return;
    }

    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let settled = false;

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve('timeout');
    }, PROBE_HANG_TIMEOUT_MS);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (img.naturalWidth > 0) {
        markSpriteUrlLoaded(url);
        resolve('ok');
      } else {
        markSpriteUrlFailed(url);
        resolve('error');
      }
    };

    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      markSpriteUrlFailed(url);
      resolve('error');
    };

    img.src = url;
    if (img.complete) {
      if (img.naturalWidth > 0) {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          markSpriteUrlLoaded(url);
          resolve('ok');
        }
      } else if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        markSpriteUrlFailed(url);
        resolve('error');
      }
    }
  });
}

/**
 * Resolves and permanently locks the best available sprite for a (speciesId, variant, shiny) key.
 * Deduplicates concurrent probes so every instance displays the exact same consistent look.
 */
export function resolvePokemonSprite(
  speciesId: number,
  variant: 'front' | 'back' | 'artwork' | 'icon' = 'front',
  shiny = false
): Promise<SpriteCandidate> {
  const key = getSpriteCacheKey(speciesId, variant, shiny);
  const existing = getResolvedSpriteCandidate(speciesId, variant, shiny);
  if (existing) return Promise.resolve(existing);

  const inFlight = inFlightSpriteProbes.get(key);
  if (inFlight) return inFlight;

  const candidates = getPokemonSpriteCandidates(speciesId, { variant, shiny });
  const fallback: SpriteCandidate = candidates.find((c) => c.isLocalFallback) ?? {
    url: getFallbackSpriteUrl(speciesId, shiny),
    flipX: variant === 'back',
    pixelated: true,
    isLocalFallback: true,
  };
  const externals = candidates.filter((c) => !c.isLocalFallback);

  const promise = (async (): Promise<SpriteCandidate> => {
    for (const cand of externals) {
      const status = await loadSingleImage(cand.url);
      if (status === 'ok') {
        resolvedSpriteCache.set(key, cand);
        return cand;
      }
      // On 'timeout', do NOT globally blacklist the URL; just move on for this key and lock a winner.
    }
    resolvedSpriteCache.set(key, fallback);
    return fallback;
  })().finally(() => {
    inFlightSpriteProbes.delete(key);
  });

  inFlightSpriteProbes.set(key, promise);
  return promise;
}

export function getOverworldSpritePngUrl(speciesId: number, shiny = false): string {
  const natId = getNationalDexId(speciesId);
  const shinySeg = shiny ? 'shiny/' : '';
  return `${POKEAPI_BASE}/${shinySeg}${natId}.png`;
}

export function preloadPokemonSprites(speciesIds: number[]): void {
  if (typeof Image === 'undefined') return;
  for (const id of speciesIds) {
    void resolvePokemonSprite(id, 'front', false);
    void resolvePokemonSprite(id, 'back', false);
    void resolvePokemonSprite(id, 'icon', false);
  }
}
