import { useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { CreditCard, Lock, Mail, Phone, User, Wallet } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { useCreateOrderMutation } from '../app/api';
import { clearCart, selectCartItems, selectCartTotal } from '../features/cart/cartSlice';
import { notifyTelegram } from '../services/integrations';
import { CartSummary } from '../components/cart/CartSummary';
import { PromoField, type AppliedPromo } from '../components/cart/PromoField';
import { FormField } from '../components/ui/FormField';
import * as v from '../utils/validate';
import { errText } from '../utils/format';

const formatCard = (s: string) => s.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
const formatExpiry = (s: string) => s.replace(/\D/g, '').slice(0, 4).replace(/^(\d{2})(\d)/, '$1/$2');

export default function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user)!;
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const [createOrder, { isLoading }] = useCreateOrderMutation();

  const [form, setForm] = useState({ name: user.name, phone: v.KG_PREFIX, email: user.email, card: '', expiry: '', cvc: '' });
  const [payment, setPayment] = useState<'card' | 'cash'>('card');
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const discount = promo ? Math.floor((total * promo.percent) / 100) : 0; // так же считает сервер
  const hasOnline = items.some((i) => i.kind === 'online'); // онлайн-просмотр — только картой
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const placed = useRef(false);

  // после успешной оплаты корзина очищается — не уводим в /cart, пока идёт переход на страницу заказа
  if (!items.length && !placed.current) return <Navigate to="/cart" replace />;

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value;
    if (k === 'card') val = formatCard(val);
    if (k === 'phone') val = val.replace(/\D/g, '').length <= 3 ? v.KG_PREFIX : v.formatPhone(val);
    if (k === 'expiry') val = formatExpiry(val);
    if (k === 'cvc') val = val.replace(/\D/g, '').slice(0, 3);
    setForm((f) => ({ ...f, [k]: val }));
    setErrors((er) => ({ ...er, [k]: undefined })); // поле исправляют — старую ошибку убираем
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = v.validate(form, {
      name: v.required,
      phone: v.phone,
      email: v.email,
      ...(payment === 'card'
        ? { card: v.card, expiry: (x: string) => (/^\d{2}\/\d{2}$/.test(x) ? null : 'errors.required'), cvc: (x: string) => (x.length === 3 ? null : 'errors.required') }
        : {}),
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    // Данные карты НЕ отправляются и не сохраняются — это демо.
    // Для настоящей оплаты подключите Stripe Checkout (см. README).
    const res = await createOrder({ customer: { name: form.name, phone: form.phone, email: form.email }, items, payment, promo: promo?.code });
    if ('error' in res) {
      toast.error(errText(res.error, t));
      return;
    }
    notifyTelegram(res.data);
    placed.current = true;
    dispatch(clearCart());
    navigate(`/order/${res.data.id}`, { replace: true, state: { order: res.data } });
  };

  return (
    <div className="container page">
      <h1 className="page-title">{t('checkout.title')}</h1>
      <form className="cart-layout" onSubmit={submit} noValidate>
        <div className="stack">
          <div className="card form-card">
            <h3>{t('checkout.contacts')}</h3>
            <div className="form-grid">
              <FormField label={t('checkout.name')} name="name" value={form.name} onChange={set('name')} error={errors.name} icon={<User size={17} />} />
              <FormField label={t('checkout.phone')} name="phone" value={form.phone} onChange={set('phone')} error={errors.phone} icon={<Phone size={17} />} inputMode="tel" autoComplete="tel" placeholder="+996 555 123 456" maxLength={16} />
              <FormField label={t('checkout.email')} name="email" type="email" value={form.email} onChange={set('email')} error={errors.email} icon={<Mail size={17} />} />
            </div>
          </div>

          <div className="card form-card">
            <h3>{t('checkout.payment')}</h3>
            <div className="pay-options">
              <button type="button" className={`pay-option ${payment === 'card' ? 'active' : ''}`} onClick={() => setPayment('card')}>
                <CreditCard /> {t('checkout.card')}
              </button>
              <button type="button" className={`pay-option ${payment === 'cash' ? 'active' : ''}`} onClick={() => setPayment('cash')} disabled={hasOnline} title={hasOnline ? t('errors.onlineCardOnly') : undefined}>
                <Wallet /> {t('checkout.cash')}
              </button>
            </div>
            {payment === 'card' && (
              <>
                <div className="credit-card">
                  <span className="credit-card__chip" />
                  <span className="credit-card__num">{form.card || '•••• •••• •••• ••••'}</span>
                  <div className="credit-card__row">
                    <span>{form.name.toUpperCase() || 'CARDHOLDER'}</span>
                    <span>{form.expiry || 'MM/YY'}</span>
                  </div>
                </div>
                <div className="form-grid form-grid--card">
                  <FormField label={t('checkout.cardNumber')} name="card" value={form.card} onChange={set('card')} error={errors.card} inputMode="numeric" placeholder="4242 4242 4242 4242" autoComplete="off" />
                  <FormField label={t('checkout.expiry')} name="expiry" value={form.expiry} onChange={set('expiry')} error={errors.expiry} inputMode="numeric" placeholder="12/28" autoComplete="off" />
                  <FormField label={t('checkout.cvc')} name="cvc" value={form.cvc} onChange={set('cvc')} error={errors.cvc} inputMode="numeric" placeholder="123" autoComplete="off" />
                </div>
                <p className="notice notice--sm"><Lock size={14} /> {t('checkout.demoNote')}</p>
              </>
            )}
          </div>
        </div>

        <CartSummary discount={discount} promo={promo?.code}>
          <PromoField value={promo} onChange={setPromo} />
          <button className="btn btn--primary btn--block btn--lg" disabled={isLoading}>
            {isLoading ? t('common.loading') : payment === 'card' ? t('checkout.pay', { total: total - discount }) : t('checkout.place')}
          </button>
        </CartSummary>
      </form>
    </div>
  );
}
