import type { CSSProperties } from 'react';
import type { PlaceholderPhoto } from '@/data/photos';

interface PhotoProps {
  photo: PlaceholderPhoto;
  className?: string;
  width: number;
  height: number;
  priority?: boolean;
}

/** Bingkai kosong: foto sementara yang punya bingkai bawaan diperbesar sedikit supaya tepinya terpotong. */
export function Photo({ photo, className, width, height, priority }: PhotoProps) {
  const style = photo.zoom ? ({ '--zoom': photo.zoom } as CSSProperties) : undefined;
  return (
    <span className={['photo', className].filter(Boolean).join(' ')} style={style}>
      <img
        src={photo.src}
        alt={photo.alt}
        width={width}
        height={height}
        loading={priority ? undefined : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
      />
    </span>
  );
}
