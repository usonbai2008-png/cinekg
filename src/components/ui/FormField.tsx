import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff } from 'lucide-react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: ReactNode;
}

export function FormField({ label, error, icon, id, type, ...rest }: Props) {
  const { t } = useTranslation();
  const fid = id ?? rest.name;
  const isPassword = type === 'password';
  const [visible, setVisible] = useState(false);
  return (
    <label className={`field ${error ? 'field--error' : ''}`} htmlFor={fid}>
      <span className="field__label">{label}</span>
      <span className="field__control">
        {icon && <span className="field__icon">{icon}</span>}
        <input id={fid} type={isPassword && visible ? 'text' : type} {...rest} />
        {isPassword && (
          <button
            type="button"
            className="field__eye"
            aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
            title={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </span>
      {error && <span className="field__error">{t(error)}</span>}
    </label>
  );
}
