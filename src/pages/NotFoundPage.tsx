import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="container page not-found">
      <motion.h1 initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring' }}>
        404
      </motion.h1>
      <h2>{t('notFound.title')}</h2>
      <p className="muted">{t('notFound.text')}</p>
      <Link to="/" className="btn btn--primary">{t('notFound.home')}</Link>
    </div>
  );
}
