import { useEffect, useState } from 'react';

// true, когда картинка загружена целиком (чтобы не показывать её полосками на медленном интернете)
export function useImageLoaded(url?: string) {
  const [loadedUrl, setLoadedUrl] = useState<string>();

  useEffect(() => {
    if (!url) return;
    const img = new Image();
    img.onload = () => setLoadedUrl(url);
    img.src = url;
    return () => {
      img.onload = null;
    };
  }, [url]);

  return !!url && loadedUrl === url;
}
