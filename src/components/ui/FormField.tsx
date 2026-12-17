import type { InputHTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: ReactNode;
}

export function FormField({ label, error, icon, id, ...rest }: Props) {
  const { t } = useTranslation();
  const fid = id ?? rest.name;
  return (
    <label className={`field ${error ? 'field--error' : ''}`} htmlFor={fid}>
      <span className="field__label">{label}</span>
      <span className="field__control">
        {icon && <span className="field__icon">{icon}</span>}
        <input id={fid} {...rest} />
      </span>
      {error && <span className="field__error">{t(error)}</span>}
    </label>
  );
}
