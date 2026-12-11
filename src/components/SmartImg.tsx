import { useEffect, useMemo, useState, type ImgHTMLAttributes } from 'react';
import { getCachedResolvedSrc } from '../game/preload';

interface SmartImgProps extends ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbacks?: readonly string[];
  onFinalError?: () => void;
}

export function SmartImg({
  src,
  fallbacks,
  onFinalError,
  ...rest
}: SmartImgProps) {
  const cachedSrc = getCachedResolvedSrc(src);
  const candidates = useMemo(() => {
    const base = [src, ...(fallbacks ?? [])];
    if (!cachedSrc) return base;
    const idxInBase = base.indexOf(cachedSrc);
    if (idxInBase <= 0) return base;
    return [cachedSrc, ...base.slice(0, idxInBase), ...base.slice(idxInBase + 1)];
  }, [src, fallbacks, cachedSrc]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [src, cachedSrc]);

  const currentSrc = candidates[idx];
  if (!currentSrc) return null;

  return (
    <img
      {...rest}
      src={currentSrc}
      onError={() => {
        if (idx + 1 < candidates.length) {
          setIdx(idx + 1);
        } else {
          onFinalError?.();
        }
      }}
    />
  );
}
