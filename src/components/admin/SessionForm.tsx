import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import { useHallsQuery, useMovieQuery, useSaveSessionMutation, useTrendingQuery } from '../../app/api';
import type { Session, SessionInput } from '../../types';
import { FormField } from '../ui/FormField';
import { todayLocal } from '../../services/sessions';
import { errText } from '../../utils/format';

const empty = (): SessionInput => ({ movieId: 0, movieTitle: '', poster: '', hall: 1, date: todayLocal(), time: '19:00', durationMin: 120, price: 400 });

// Создание и редактирование сеанса. Пересечение по времени в одном зале запрещает база.
export function SessionForm({ session, onDone }: { session?: Session; onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState<SessionInput>(session ? { ...session } : empty());
  const [durationTouched, setDurationTouched] = useState(Boolean(session));
  const { data: trending = [] } = useTrendingQuery(i18n.language);
  const { data: halls = [] } = useHallsQuery();
  const { data: details } = useMovieQuery({ id: form.movieId, lang: i18n.language }, { skip: !form.movieId });
  const [save, { isLoading }] = useSaveSessionMutation();

  // длительность по умолчанию — хронометраж фильма, пока админ не поменял её сам
  const duration = durationTouched ? form.durationMin : details?.runtime || form.durationMin;
  const hasSales = Boolean(session?.sold);
  const movies: { id: number; title: string; poster: string }[] = trending.some((m) => m.id === form.movieId) || !form.movieId
    ? trending
    : [{ id: form.movieId, title: form.movieTitle, poster: form.poster }, ...trending];
  const valid = form.movieId > 0 && form.date && form.time && form.price >= 50 && duration >= 30;

  const pickMovie = (id: number) => {
    const m = movies.find((x) => x.id === id);
    if (m) setForm({ ...form, movieId: m.id, movieTitle: m.title, poster: m.poster });
    if (!session) setDurationTouched(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const res = await save({ ...form, durationMin: duration });
    if ('error' in res) return toast.error(errText(res.error, t));
    toast.success(t('admin.saved'));
    onDone();
  };

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span className="field__label">{t('admin.movie')}</span>
        <select className="select" value={form.movieId || ''} onChange={(e) => pickMovie(Number(e.target.value))} required>
          <option value="" disabled>{t('admin.pickMovie')}</option>
          {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
      </label>
      <div className="form-grid">
        <label className="field">
          <span className="field__label">{t('admin.hall')}</span>
          <select className="select" value={form.hall} disabled={hasSales} onChange={(e) => setForm({ ...form, hall: Number(e.target.value) })}>
            {halls.map((h) => <option key={h.id} value={h.id}>{t('admin.hallSize', { name: h.name, rows: h.rows, seats: h.seatsPerRow })}</option>)}
          </select>
        </label>
        <FormField label={`${t('admin.price')}, ${t('common.som')}`} name="sprice" type="number" min={50} max={5000} value={form.price || ''} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required />
      </div>
      <div className="form-grid">
        <FormField label={t('admin.date')} name="sdate" type="date" min={session ? undefined : todayLocal()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
        <FormField label={t('admin.time')} name="stime" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} required />
      </div>
      <FormField
        label={`${t('admin.duration')}, ${t('common.min')}`}
        name="sdur"
        type="number"
        min={30}
        max={300}
        value={duration || ''}
        onChange={(e) => { setDurationTouched(true); setForm({ ...form, durationMin: Number(e.target.value) }); }}
        required
      />
      <p className="muted small">{hasSales ? t('admin.hallLocked') : t('admin.sessionHint')}</p>
      <div className="row-end">
        <button type="button" className="btn btn--ghost" onClick={onDone}>{t('common.cancel')}</button>
        <button className="btn btn--primary" disabled={!valid || isLoading}>{t('common.save')}</button>
      </div>
    </form>
  );
}
