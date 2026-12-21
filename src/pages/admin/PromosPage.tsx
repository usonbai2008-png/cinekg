import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { BadgePercent, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDeletePromoMutation, usePromosQuery, useSavePromoMutation } from '../../app/api';
import type { PromoCode } from '../../types';
import { Modal } from '../../components/ui/Modal';
import { FormField } from '../../components/ui/FormField';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { errText, formatDate } from '../../utils/format';

type Draft = { code: string; percent: string; maxUses: string; expires: string; active: boolean };

function PromoForm({ promo, onDone }: { promo?: PromoCode; onDone: () => void }) {
  const { t } = useTranslation();
  const [save, { isLoading }] = useSavePromoMutation();
  const [d, setD] = useState<Draft>({
    code: promo?.code ?? '',
    percent: String(promo?.percent ?? 10),
    maxUses: promo?.maxUses ? String(promo.maxUses) : '',
    expires: promo?.expiresAt?.slice(0, 10) ?? '',
    active: promo?.active ?? true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) => setD({ ...d, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const percent = Number(d.percent);
    const errs: Record<string, string> = {};
    if (!/^[A-Z0-9]{3,20}$/.test(d.code.trim().toUpperCase())) errs.code = 'errors.promoFormat';
    if (!Number.isInteger(percent) || percent < 1 || percent > 90) errs.percent = 'errors.percent';
    if (d.maxUses && !(Number(d.maxUses) > 0)) errs.maxUses = 'errors.required';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const res = await save({
      isNew: !promo,
      promo: {
        code: d.code,
        percent,
        active: d.active,
        maxUses: d.maxUses ? Number(d.maxUses) : null,
        // действует до конца выбранного дня
        expiresAt: d.expires ? new Date(`${d.expires}T23:59:59+06:00`).toISOString() : null,
      },
    });
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.saved'));
    onDone();
  };

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <FormField label={t('promo.code')} name="code" value={d.code} onChange={(e) => setD({ ...d, code: e.target.value.toUpperCase() })} error={errors.code} disabled={!!promo} placeholder="KINO10" maxLength={20} />
      <div className="form-grid">
        <FormField label={t('promo.percent')} name="percent" type="number" min={1} max={90} value={d.percent} onChange={set('percent')} error={errors.percent} />
        <FormField label={t('promo.maxUses')} name="maxUses" type="number" min={1} value={d.maxUses} onChange={set('maxUses')} error={errors.maxUses} placeholder="∞" />
      </div>
      <FormField label={t('promo.expires')} name="expires" type="date" value={d.expires} onChange={set('expires')} />
      <label className="check">
        <input type="checkbox" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />
        <span>{t('promo.active')}</span>
      </label>
      <button className="btn btn--primary btn--block" disabled={isLoading}>{isLoading ? t('common.loading') : t('common.save')}</button>
    </form>
  );
}

// Admin CRUD промокодов. Сами коды видит только админ (RLS), покупатель лишь проверяет свой код.
export default function PromosPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading } = usePromosQuery();
  const [del] = useDeletePromoMutation();
  const [editing, setEditing] = useState<PromoCode | 'new' | null>(null);

  const remove = async (p: PromoCode) => {
    if (!confirm(t('promo.confirmDelete', { code: p.code }))) return;
    const res = await del(p.code);
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.deleted'));
  };

  const expired = (p: PromoCode) => p.expiresAt !== null && new Date(p.expiresAt) < new Date();
  const used = (p: PromoCode) => p.maxUses !== null && p.uses >= p.maxUses;

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">{t('promo.admin')}</h1>
        <button className="btn btn--primary" onClick={() => setEditing('new')}>
          <Plus size={18} /> {t('promo.add')}
        </button>
      </div>
      <p className="muted">{t('promo.adminHint')}</p>

      {isLoading ? (
        <Skeleton height={200} radius={16} />
      ) : !data?.length ? (
        <EmptyState icon={<BadgePercent size={40} />} title={t('promo.empty')} />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>{t('promo.code')}</th>
                <th>{t('promo.percent')}</th>
                <th>{t('promo.uses')}</th>
                <th>{t('promo.expires')}</th>
                <th>{t('admin.status')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.code}>
                  <td><b className="mono">{p.code}</b></td>
                  <td>−{p.percent}%</td>
                  <td>{p.uses}{p.maxUses ? ` / ${p.maxUses}` : ''}</td>
                  <td>{p.expiresAt ? formatDate(p.expiresAt, i18n.language) : '—'}</td>
                  <td>
                    <span className={`status status--${p.active && !expired(p) && !used(p) ? 'paid' : 'cancelled'}`}>
                      {!p.active ? t('promo.off') : expired(p) ? t('promo.expired') : used(p) ? t('promo.usedUp') : t('promo.on')}
                    </span>
                  </td>
                  <td className="table__actions">
                    <button className="icon-btn icon-btn--sm" onClick={() => setEditing(p)} aria-label={t('common.edit')}><Pencil size={16} /></button>
                    <button className="icon-btn icon-btn--sm icon-btn--danger" onClick={() => remove(p)} aria-label={t('common.delete')}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={t(editing === 'new' ? 'promo.add' : 'promo.edit')}>
        {editing !== null && <PromoForm key={editing === 'new' ? 'new' : editing.code} promo={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
