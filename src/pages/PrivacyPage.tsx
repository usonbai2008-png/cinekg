import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';

// Политика конфиденциальности: на неё ссылается экран согласия Google (вход через Google)
export default function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <div className="container page privacy">
      <h1 className="section-title privacy__title">
        <ShieldCheck size={28} /> {t('privacy.title')}
      </h1>
      <p className="muted">{t('privacy.updated')}</p>
      {(['p1', 'p2', 'p3', 'p4'] as const).map((k) => (
        <p key={k}>{t(`privacy.${k}`)}</p>
      ))}
    </div>
  );
}
