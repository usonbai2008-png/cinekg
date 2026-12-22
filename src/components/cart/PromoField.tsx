import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BadgePercent, X } from 'lucide-react';
import { checkPromo } from '../../services/backend';
import { errText } from '../../utils/format';

export interface AppliedPromo {
  code: string;
  percent: number;
}

interface Props {
  value: AppliedPromo | null;
  onChange: (p: AppliedPromo | null) => void;
}

// Поле промокода: код проверяет сервер (check_promo), скидку при заказе тоже считает сервер
export function PromoField({ value, onChange }: Props) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const percent = await checkPromo(code);
      onChange({ code: code.trim().toUpperCase(), percent });
      setCode('');
    } catch (e) {
      setError(errText(e, t));
    } finally {
      setBusy(false);
    }
  };

  if (value) {
    return (
      <div className="promo-field promo-field--applied">
        <BadgePercent size={18} />
        <span>
          <b>{value.code}</b> · {t('promo.applied', { percent: value.percent })}
        </span>
        <button type="button" className="icon-btn icon-btn--sm" onClick={() => onChange(null)} aria-label={t('promo.remove')}>
          <X size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="promo-field">
      <div className="promo-field__row">
        <input
          className="input"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              apply();
            }
          }}
          placeholder={t('promo.placeholder')}
          aria-label={t('promo.title')}
          maxLength={20}
        />
        <button type="button" className="btn btn--ghost" onClick={apply} disabled={busy || !code.trim()}>
          {busy ? t('common.loading') : t('promo.apply')}
        </button>
      </div>
      {error && <p className="field__error">{error}</p>}
    </div>
  );
}
