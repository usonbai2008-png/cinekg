import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Lock, Mail, User } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearError, registerThunk } from '../features/auth/authSlice';
import { AuthLayout } from '../components/auth/AuthLayout';
import { GoogleButton } from '../components/auth/GoogleButton';
import { FormField } from '../components/ui/FormField';
import * as v from '../utils/validate';
import { errText } from '../utils/format';

export default function RegisterPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const { status, error } = useAppSelector((s) => s.auth);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v.validate(form, {
      name: v.required,
      email: v.email,
      password: v.min6,
      confirm: (x) => (x === form.password ? null : 'errors.mismatch'),
    }) as Record<string, string>;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = await dispatch(registerThunk({ name: form.name.trim(), email: form.email.trim(), password: form.password }));
    if (registerThunk.fulfilled.match(res)) {
      toast.success(t('auth.welcome', { name: res.payload.user.name }));
      navigate(from, { replace: true });
    }
  };

  return (
    <AuthLayout title={t('auth.registerTitle')} text={t('auth.registerText')}>
      <form onSubmit={submit} className="stack" noValidate>
        <GoogleButton next={from} />
        <FormField label={t('auth.name')} name="name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} icon={<User size={17} />} />
        <FormField label={t('auth.email')} name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} icon={<Mail size={17} />} />
        <FormField label={t('auth.password')} name="password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} icon={<Lock size={17} />} />
        <FormField label={t('auth.confirm')} name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} icon={<Lock size={17} />} />
        {error && <p className="form-error">{errText(error, t)}</p>}
        <button className="btn btn--primary btn--block btn--lg" disabled={status === 'loading'}>
          {status === 'loading' ? t('common.loading') : t('auth.register')}
        </button>
        <p className="muted center">
          {t('auth.haveAccount')} <Link to="/login" state={{ from }} className="link">{t('auth.login')}</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
