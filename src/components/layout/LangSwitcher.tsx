import { useTranslation } from 'react-i18next';
import { LANGS } from '../../i18n';

// Переводчик KG / RU / EN
export function LangSwitcher() {
  const { i18n } = useTranslation();
  return (
    <div className="lang-switch" role="group" aria-label="language">
      {LANGS.map((l) => (
        <button
          key={l.code}
          className={i18n.language === l.code ? 'active' : ''}
          onClick={() => i18n.changeLanguage(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
