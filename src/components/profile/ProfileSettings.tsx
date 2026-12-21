import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { KeyRound, User as UserIcon } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { userUpdated } from '../../features/auth/authSlice';
import { changePassword, updateMyName } from '../../services/backend';
import { FormField } from '../ui/FormField';
import * as v from '../../utils/validate';
import { errText } from '../../utils/format';

// Настройки профиля: смена имени (таблица profiles) и пароля (Supabase Auth)
export function ProfileSettings() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user)!;
  const [name, setName] = useState(user.name);
  const [pass, setPass] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'name' | 'pass' | null>(null);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 40) return setErrors({ name: 'errors.required' });
    setErrors({});
    setBusy('name');
    try {
      dispatch(userUpdated(await updateMyName(trimmed)));
      toast.success(t('profile.nameSaved'));
    } catch (err) {
      toast.error(errText(err, t));
    } finally {
      setBusy(null);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v.validate(pass, {
      password: v.min6,
      confirm: (x) => (x === pass.password ? null : 'errors.mismatch'),
    }) as Record<string, string>;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy('pass');
    try {
      await changePassword(pass.password);
      setPass({ password: '', confirm: '' });
      toast.success(t('profile.passwordSaved'));
    } catch (err) {
      toast.error(errText(err, t));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="settings-grid">
      <form className="card form-card stack" onSubmit={saveName} noValidate>
        <h3>{t('profile.nameTitle')}</h3>
        <FormField label={t('auth.name')} name="profile-name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} icon={<UserIcon size={17} />} maxLength={40} autoComplete="name" />
        <button className="btn btn--primary" disabled={busy === 'name' || name.trim() === user.name}>
          {busy === 'name' ? t('common.loading') : t('common.save')}
        </button>
      </form>
      <form className="card form-card stack" onSubmit={savePassword} noValidate>
        <h3>{t('profile.passwordTitle')}</h3>
        <FormField label={t('profile.newPassword')} name="new-password" type="password" autoComplete="new-password" value={pass.password} onChange={(e) => setPass({ ...pass, password: e.target.value })} error={errors.password} icon={<KeyRound size={17} />} />
        <FormField label={t('auth.confirm')} name="confirm-password" type="password" autoComplete="new-password" value={pass.confirm} onChange={(e) => setPass({ ...pass, confirm: e.target.value })} error={errors.confirm} icon={<KeyRound size={17} />} />
        <button className="btn btn--primary" disabled={busy === 'pass' || !pass.password}>
          {busy === 'pass' ? t('common.loading') : t('profile.changePassword')}
        </button>
      </form>
    </div>
  );
}
