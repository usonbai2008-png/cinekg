import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useDeleteProductMutation, useProductsQuery } from '../../app/api';
import type { Product } from '../../types';
import { Modal } from '../../components/ui/Modal';
import { ProductForm } from '../../components/admin/ProductForm';
import { Skeleton } from '../../components/ui/Skeleton';
import { money } from '../../utils/format';

// Admin CRUD: создание, редактирование, удаление товаров кинобара
export default function ProductsPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useProductsQuery();
  const [del] = useDeleteProductMutation();
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [search, setSearch] = useState('');
  const list = data?.filter((p) => p.name.toLowerCase().includes(search.toLowerCase())) ?? [];

  const remove = async (p: Product) => {
    if (!confirm(t('admin.confirmDelete', { name: p.name }))) return;
    await del(p.id);
    toast.success(t('admin.deleted'));
  };

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">{t('admin.products')}</h1>
        <button className="btn btn--primary" onClick={() => setEditing('new')}>
          <Plus size={18} /> {t('admin.addProduct')}
        </button>
      </div>
      <input className="input" placeholder={t('admin.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      {isLoading ? (
        <Skeleton height={300} radius={16} />
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th></th>
                <th>{t('checkout.name')}</th>
                <th>{t('admin.category')}</th>
                <th>{t('admin.price')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td><img src={p.image} alt="" className="table__img" /></td>
                  <td><b>{p.name}</b><div className="muted small">{p.description}</div></td>
                  <td>{t(`snacks.${p.category}`)}</td>
                  <td>{money(p.price, t)}</td>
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

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={t(editing === 'new' ? 'admin.addProduct' : 'admin.editProduct')}>
        {editing !== null && <ProductForm key={editing === 'new' ? 'new' : editing.id} product={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
