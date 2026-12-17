import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useAppSelector } from '../../app/hooks';
import { useSetRoleMutation, useUsersQuery } from '../../app/api';
import { Skeleton } from '../../components/ui/Skeleton';
import { errText, formatDate } from '../../utils/format';

// Role-based access: админ может назначать роли
export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const me = useAppSelector((s) => s.auth.user);
  const { data, isLoading } = useUsersQuery();
  const [setRole] = useSetRoleMutation();

  const change = async (id: string, role: 'admin' | 'user') => {
    const res = await setRole({ id, role });
    if ('error' in res) toast.error(errText(res.error, t));
    else toast.success(t('admin.saved'));
  };

  if (isLoading) return <Skeleton height={300} radius={16} />;

  return (
    <div className="stack">
      <h1 className="page-title">{t('admin.users')}</h1>
      <div className="table-wrap card">
        <table className="table">
          <thead>
            <tr>
              <th>{t('auth.name')}</th>
              <th>{t('auth.email')}</th>
              <th>{t('admin.date')}</th>
              <th>{t('admin.role')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id}>
                <td><span className="avatar avatar--sm">{u.name[0]?.toUpperCase()}</span> <b>{u.name}</b></td>
                <td>{u.email}</td>
                <td>{formatDate(u.createdAt, i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                <td><span className={`chip chip--xs ${u.role === 'admin' ? 'chip--accent' : ''}`}>{u.role}</span></td>
                <td>
                  {u.id !== me?.id && (
                    <button className="btn btn--ghost btn--sm" onClick={() => change(u.id, u.role === 'admin' ? 'user' : 'admin')}>
                      {u.role === 'admin' ? t('admin.makeUser') : t('admin.makeAdmin')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
