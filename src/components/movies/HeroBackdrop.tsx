import { motion } from 'framer-motion';
import { useImageLoaded } from '../../hooks/useImageLoaded';

// Сначала лёгкая версия кадра (w300, ~20 КБ), поверх неё плавно полная — когда загрузится целиком
export function HeroBackdrop({ url }: { url: string }) {
  const loaded = useImageLoaded(url);
  const preview = url.includes('/w1280/') ? url.replace('/w1280/', '/w300/') : undefined;

  return (
    <motion.div
      className="hero__bg"
      style={preview ? { backgroundImage: `url(${preview})` } : undefined}
      initial={{ opacity: 0, scale: 1.08 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.2 }}
    >
      <div className={`hero__bg-full ${loaded ? 'is-loaded' : ''}`} style={loaded ? { backgroundImage: `url(${url})` } : undefined} />
    </motion.div>
  );
}
