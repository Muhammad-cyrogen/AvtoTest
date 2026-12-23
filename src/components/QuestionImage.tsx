import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { resolveQuestionImageUrl } from '../services/storageService';
import { CrossroadsIllustration } from './CrossroadsIllustration';

interface QuestionImageProps {
  imageUrl: string | null;
  illustrationKey: string | null;
  alt: string;
  theme: ThemeMode;
  fallbackLabel?: string;
}

export function QuestionImage({
  imageUrl,
  illustrationKey,
  alt,
  theme,
  fallbackLabel = "Rasmni yuklab bo'lmadi",
}: QuestionImageProps) {
  const resolvedUrl = resolveQuestionImageUrl(imageUrl);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>(
    resolvedUrl ? 'loading' : 'error'
  );

  useEffect(() => {
    setStatus(resolvedUrl ? 'loading' : 'error');
  }, [resolvedUrl]);

  if (!resolvedUrl) {
    if (illustrationKey === 'equal_crossroads') {
      return <CrossroadsIllustration theme={theme} />;
    }
    return null;
  }

  if (status === 'error') {
    if (illustrationKey === 'equal_crossroads') {
      return <CrossroadsIllustration theme={theme} />;
    }

    return (
      <div
        className="flex min-h-[160px] w-full flex-col items-center justify-center gap-2 rounded-xl border p-4 text-center"
        style={{
          backgroundColor: 'var(--fon)',
          borderColor: 'var(--chegara)',
          color: 'var(--matn-ikkinchi)',
        }}
      >
        <ImageOff className="h-6 w-6 opacity-70" />
        <p className="text-sm font-medium">{fallbackLabel}</p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border p-2 sm:p-3"
      style={{
        backgroundColor: theme === 'dark' ? '#141B26' : '#F4F3EE',
        borderColor: 'var(--chegara)',
      }}
    >
      {status === 'loading' && (
        <div
          className="h-[210px] w-full animate-pulse rounded-lg sm:h-[240px]"
          style={{ backgroundColor: 'var(--skelet)' }}
          aria-hidden="true"
        />
      )}
      <img
        src={resolvedUrl}
        alt={alt}
        loading="lazy"
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        className={`mx-auto block max-h-[260px] w-full max-w-[540px] rounded-lg object-contain transition-opacity duration-200 ${
          status === 'loaded' ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
        }`}
      />
    </div>
  );
}
