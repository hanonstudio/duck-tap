import { useEffect, useMemo, useState, type ImgHTMLAttributes } from 'react';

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
  const candidates = useMemo(
    () => [src, ...(fallbacks ?? [])],
    [src, fallbacks]
  );
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [src]);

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
