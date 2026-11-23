import { useEffect, useRef, useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { ImageOff } from 'lucide-react';

interface Props {
  src: string;
  alt?: string;
  /** 'contain' shows the whole image (no cropping), 'cover' fills and crops. */
  fit?: 'contain' | 'cover';
  /** Inner padding around the image when using 'contain'. */
  padding?: number;
  /** Distance (px) before the viewport at which loading starts. */
  rootMargin?: string;
}

/**
 * Image that only starts downloading once it scrolls near the viewport.
 * Shows a skeleton placeholder while loading and fades the image in.
 * Falls back to a neutral icon when the file cannot be loaded.
 */
export default function LazyImage({
  src,
  alt = '',
  fit = 'contain',
  padding = 0,
  rootMargin = '300px',
}: Props) {
  const holderRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reset state whenever the source changes (grid re-uses nodes between filters)
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  useEffect(() => {
    const node = holderRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <Box
      ref={holderRef}
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {!loaded && !failed && (
        <Skeleton
          variant="rectangular"
          animation="wave"
          sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', bgcolor: '#eef2f7' }}
        />
      )}

      {failed ? (
        <ImageOff size={26} color="#94a3b8" />
      ) : visible ? (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => { setFailed(true); setLoaded(true); }}
          sx={{
            position: 'relative',
            maxWidth: '100%',
            maxHeight: '100%',
            width: fit === 'cover' ? '100%' : 'auto',
            height: fit === 'cover' ? '100%' : 'auto',
            objectFit: fit,
            objectPosition: 'center',
            padding: padding ? `${padding}px` : 0,
            boxSizing: 'border-box',
            opacity: loaded ? 1 : 0,
            transition: 'opacity 0.25s ease',
            display: 'block',
          }}
        />
      ) : null}
    </Box>
  );
}
