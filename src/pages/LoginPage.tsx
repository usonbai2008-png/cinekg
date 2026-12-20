import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Lock, Mail } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { clearError, loginThunk } from '../features/auth/authSlice';
import { AuthLayout } from '../components/auth/AuthLayout';
import { GoogleButton } from '../components/auth/GoogleButton';
import { OAUTH_NEXT_KEY } from '../services/backend';
import { FormField } from '../components/ui/FormField';
import * as v from '../utils/validate';
import { errText } from '../utils/format';

export default function LoginPage() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const { status, error, user } = useAppSelector((s) => s.auth);
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  // Возврат со страницы Google: Supabase уже разобрал токен из адреса,
  // осталось поприветствовать и отправить туда, откуда пришёл пользователь
  useEffect(() => {
    const next = sessionStorage.getItem(OAUTH_NEXT_KEY);
    if (next === null || status === 'init') return;
    const params = new URLSearchParams(window.location.search + '&' + window.location.hash.slice(1));
    const oauthError = params.get('error_description') ?? params.get('error');
    if (user) {
      sessionStorage.removeItem(OAUTH_NEXT_KEY);
      toast.success(t('auth.welcome', { name: user.name }));
      navigate(next, { replace: true });
    } else if (oauthError) {
      sessionStorage.removeItem(OAUTH_NEXT_KEY);
      toast.error(t('errors.googleFailed'));
      navigate('/login', { replace: true, state: { from: next } });
    }
  }, [status, user, navigate, t]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v.validate(form, { email: v.email, password: v.required });
    setErrors(errs as Record<string, string>);
    if (Object.keys(errs).length) return;
    const res = await dispatch(loginThunk(form));
    if (loginThunk.fulfilled.match(res)) {
      toast.success(t('auth.welcome', { name: res.payload.user.name }));
      navigate(from, { replace: true });
    }
  };

  return (
    <AuthLayout title={t('auth.loginTitle')} text={t('auth.loginText')}>
      <form onSubmit={submit} className="stack" noValidate>
        <GoogleButton next={from} />
        <FormField label={t('auth.email')} name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} icon={<Mail size={17} />} />
        <FormField label={t('auth.password')} name="password" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} icon={<Lock size={17} />} />
        {error && <p className="form-error">{errText(error, t)}</p>}
        <button className="btn btn--primary btn--block btn--lg" disabled={status === 'loading'}>
          {status === 'loading' ? t('common.loading') : t('auth.login')}
        </button>
        <p className="muted center">
          {t('auth.noAccount')} <Link to="/register" state={{ from }} className="link">{t('auth.register')}</Link>
        </p>
        <p className="notice notice--sm">{t('auth.demo')}</p>
      </form>
    </AuthLayout>
  );
}
