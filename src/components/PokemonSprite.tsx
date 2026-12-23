import { CSSProperties, useEffect, useMemo, useState } from 'react';
import {
  getFallbackSpriteUrl,
  getResolvedSpriteCandidate,
  getSpriteCacheKey,
  lockResolvedSpriteCandidate,
  markSpriteUrlFailed,
  markSpriteUrlLoaded,
  resolvePokemonSprite,
  SpriteCandidate,
} from '../data/pokemonSprites';

interface PokemonSpriteProps {
  speciesId: number;
  alt: string;
  variant?: 'front' | 'back' | 'artwork' | 'icon';
  shiny?: boolean;
  overrideUrl?: string | null;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
}

export function PokemonSprite({
  speciesId,
  alt,
  variant = 'front',
  shiny = false,
  overrideUrl = null,
  className = '',
  style,
  draggable = false,
}: PokemonSpriteProps) {
  const [overrideFailed, setOverrideFailed] = useState(false);
  const spriteKey = getSpriteCacheKey(speciesId, variant, shiny);

  useEffect(() => {
    setOverrideFailed(false);
  }, [overrideUrl]);

  const fallbackCandidate = useMemo<SpriteCandidate>(
    () => ({
      url: getFallbackSpriteUrl(speciesId, shiny),
      flipX: variant === 'back',
      pixelated: true,
      isLocalFallback: true,
    }),
    [speciesId, shiny, variant]
  );

  // Synchronously read the locked candidate if already resolved so there is zero delay or morphing.
  const lockedCandidate = getResolvedSpriteCandidate(speciesId, variant, shiny);
  const [resolved, setResolved] = useState<{ key: string; candidate: SpriteCandidate } | null>(
    lockedCandidate ? { key: spriteKey, candidate: lockedCandidate } : null
  );

  const activeCandidate: SpriteCandidate | null =
    lockedCandidate ?? (resolved && resolved.key === spriteKey ? resolved.candidate : null);

  useEffect(() => {
    const alreadyLocked = getResolvedSpriteCandidate(speciesId, variant, shiny);
    if (alreadyLocked) {
      setResolved((prev) =>
        prev && prev.key === spriteKey && prev.candidate.url === alreadyLocked.url
          ? prev
          : { key: spriteKey, candidate: alreadyLocked }
      );
      return;
    }

    let cancelled = false;
    void resolvePokemonSprite(speciesId, variant, shiny).then((winner) => {
      if (!cancelled) {
        setResolved({ key: spriteKey, candidate: winner });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [speciesId, variant, shiny, spriteKey]);

  const useOverride = Boolean(overrideUrl && !overrideFailed);
  const mergedStyle: CSSProperties =
    !useOverride && activeCandidate && activeCandidate.flipX
      ? {
          ...style,
          transform: `${style?.transform ? `${style.transform} ` : ''}scaleX(-1)`,
        }
      : style ?? {};

  if (useOverride && overrideUrl) {
    return (
      <img
        src={overrideUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        draggable={draggable}
        onError={() => setOverrideFailed(true)}
        className={`object-contain select-none transition-opacity duration-150 opacity-100 pixelated ${className}`}
        style={mergedStyle}
      />
    );
  }

  // While the real sprite loads for the first time, keep the slot transparent instead of flashing
  // a different blocky silhouette that would visibly morph into the real Pokémon moments later.
  if (!activeCandidate) {
    return (
      <div
        aria-label={alt}
        className={`opacity-0 pointer-events-none select-none ${className}`}
        style={style}
      />
    );
  }

  return (
    <img
      src={activeCandidate.url || fallbackCandidate.url}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable={draggable}
      onLoad={(e) => {
        const img = e.currentTarget;
        if (img.naturalWidth === 0 && !activeCandidate.isLocalFallback) {
          markSpriteUrlFailed(activeCandidate.url);
          lockResolvedSpriteCandidate(speciesId, variant, shiny, fallbackCandidate);
          setResolved({ key: spriteKey, candidate: fallbackCandidate });
        } else if (!activeCandidate.isLocalFallback && activeCandidate.url) {
          markSpriteUrlLoaded(activeCandidate.url);
        }
      }}
      onError={() => {
        if (!activeCandidate.isLocalFallback) {
          markSpriteUrlFailed(activeCandidate.url);
          lockResolvedSpriteCandidate(speciesId, variant, shiny, fallbackCandidate);
          setResolved({ key: spriteKey, candidate: fallbackCandidate });
        }
      }}
      className={`object-contain select-none transition-opacity duration-150 opacity-100 ${
        activeCandidate.pixelated ? 'pixelated' : ''
      } ${className}`}
      style={mergedStyle}
    />
  );
}
