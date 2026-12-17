import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';
import { useSaveProductMutation } from '../../app/api';
import { hasCloudinary, uploadImage } from '../../services/integrations';
import type { Product } from '../../types';
import { FormField } from '../ui/FormField';
import { CATEGORIES } from '../snacks/CategoryTabs';
import { errText } from '../../utils/format';

const empty: Omit<Product, 'id'> = { name: '', description: '', price: 0, image: '', category: 'popcorn' };

export function ProductForm({ product, onDone }: { product?: Product; onDone: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<Omit<Product, 'id'> & { id?: string }>(product ?? empty);
  const [uploading, setUploading] = useState(false);
  const [save, { isLoading }] = useSaveProductMutation();
  const valid = form.name.trim() && form.price > 0 && form.image.trim();

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, image: url }));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const res = await save(form);
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.saved'));
    onDone();
  };

  return (
    <form className="stack" onSubmit={submit}>
      <FormField label={t('checkout.name')} name="pname" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      <FormField label={t('admin.description')} name="pdesc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <div className="form-grid">
        <FormField label={`${t('admin.price')}, ${t('common.som')}`} name="pprice" type="number" min={1} value={form.price || ''} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required />
        <label className="field">
          <span className="field__label">{t('admin.category')}</span>
          <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Product['category'] })}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t(`snacks.${c}`)}</option>)}
          </select>
        </label>
      </div>
      <FormField label={t('admin.image')} name="pimg" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="https://..." required />
      {hasCloudinary && (
        <label className="btn btn--ghost upload-btn">
          <Upload size={16} /> {uploading ? t('common.loading') : t('admin.upload')}
          <input type="file" accept="image/*" hidden onChange={onFile} />
        </label>
      )}
      {form.image && <img src={form.image} alt="" className="product-preview" />}
      <div className="row-end">
        <button type="button" className="btn btn--ghost" onClick={onDone}>{t('common.cancel')}</button>
        <button className="btn btn--primary" disabled={!valid || isLoading}>{t('common.save')}</button>
      </div>
    </form>
  );
}
