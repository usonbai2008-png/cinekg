import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';
import { errText } from '../../utils/format';

export function ErrorMessage({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="error-box">
      <WifiOff size={28} />
      <div>
        <b>{t('common.error')}</b>
        <p>{errText(error, t)}</p>
      </div>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
