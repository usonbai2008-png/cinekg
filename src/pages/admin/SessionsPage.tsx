import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { CalendarPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAllSessionsQuery, useDeleteSessionMutation, useGenerateScheduleMutation, useTrendingQuery } from '../../app/api';
import type { Session } from '../../types';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { SessionForm } from '../../components/admin/SessionForm';
import { toIso, todayLocal } from '../../services/sessions';
import { dayLabel, errText, money } from '../../utils/format';

const SCHEDULE_DAYS = 7;

// Admin CRUD: расписание сеансов по дням, заполнение расписания одной кнопкой
export default function SessionsPage() {
  const { t, i18n } = useTranslation();
  const [from] = useState(() => toIso(todayLocal(), '00:00'));
  const { data = [], isLoading } = useAllSessionsQuery(from);
  const { data: trending = [] } = useTrendingQuery(i18n.language);
  const [del] = useDeleteSessionMutation();
  const [generate, { isLoading: generating }] = useGenerateScheduleMutation();
  const [editing, setEditing] = useState<Session | 'new' | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [hall, setHall] = useState(0);

  const days = [...new Set(data.map((s) => s.date))];
  const day = picked && days.includes(picked) ? picked : days[0];
  const list = data.filter((s) => s.date === day && (!hall || s.hall === hall));
  const halls = [...new Set(data.map((s) => s.hall))].sort();
  const now = Date.now();

  const remove = async (s: Session) => {
    if (!confirm(t('admin.confirmDeleteSession', { name: s.movieTitle, time: `${s.date} ${s.time}` }))) return;
    const res = await del(s.id);
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.deleted'));
  };

  const fill = async () => {
    if (!trending.length) return;
    const res = await generate({ movies: trending, days: SCHEDULE_DAYS });
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.generated', { n: res.data }));
  };

  return (
    <div className="stack">
      <div className="row-between">
        <h1 className="page-title">{t('admin.sessions')}</h1>
        <div className="row-gap admin-actions">
          <button className="btn btn--ghost" onClick={fill} disabled={generating || !trending.length}>
            <CalendarPlus size={18} /> {generating ? t('common.loading') : t('admin.generate', { n: SCHEDULE_DAYS })}
          </button>
          <button className="btn btn--primary" onClick={() => setEditing('new')}>
            <Plus size={18} /> {t('admin.addSession')}
          </button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton height={300} radius={16} />
      ) : !data.length ? (
        <p className="muted">{t('admin.noSessions')}</p>
      ) : (
        <>
          <div className="sessions__days">
            {days.map((d) => (
              <button key={d} className={`day-btn ${d === day ? 'active' : ''}`} onClick={() => setPicked(d)}>
                {dayLabel(d, i18n.language, t)}
                <small className="day-btn__count">{data.filter((s) => s.date === d).length}</small>
              </button>
            ))}
          </div>
          <div className="chips">
            {[0, ...halls].map((h) => (
              <button key={h} className={`chip ${h === hall ? 'chip--active' : ''}`} onClick={() => setHall(h)}>
                {h ? t('movie.hall', { n: h }) : t('common.all')}
              </button>
            ))}
          </div>

          <div className="table-wrap card">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('admin.time')}</th>
                  <th>{t('admin.movie')}</th>
                  <th>{t('admin.hall')}</th>
                  <th>{t('admin.price')}</th>
                  <th>{t('admin.sold')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => {
                  const past = new Date(s.startsAt).getTime() <= now;
                  const capacity = s.rows * s.seatsPerRow;
                  return (
                    <tr key={s.id} className={past ? 'table__row--past' : ''}>
                      <td><b>{s.time}</b><div className="muted small">{s.durationMin} {t('common.min')}</div></td>
                      <td>
                        <div className="session-movie">
                          <img src={s.poster} alt="" className="table__img" />
                          <b>{s.movieTitle}</b>
                        </div>
                      </td>
                      <td>{t('movie.hall', { n: s.hall })}</td>
                      <td>{money(s.price, t)}</td>
                      <td>
                        <div className="occupancy" title={`${s.sold}/${capacity}`}>
                          <span style={{ width: `${Math.round(((s.sold ?? 0) / capacity) * 100)}%` }} />
                        </div>
                        <div className="muted small">{s.sold}/{capacity}</div>
                      </td>
                      <td className="table__actions">
                        <button className="icon-btn icon-btn--sm" onClick={() => setEditing(s)} aria-label={t('common.edit')}><Pencil size={16} /></button>
                        <button
                          className="icon-btn icon-btn--sm icon-btn--danger"
                          onClick={() => remove(s)}
                          disabled={Boolean(s.sold)}
                          title={s.sold ? t('errors.sessionHasSales') : t('common.delete')}
                          aria-label={t('common.delete')}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={t(editing === 'new' ? 'admin.addSession' : 'admin.editSession')}>
        {editing !== null && <SessionForm key={editing === 'new' ? 'new' : editing.id} session={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}
