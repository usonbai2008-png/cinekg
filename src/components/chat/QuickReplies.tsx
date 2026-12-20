import { useTranslation } from 'react-i18next';
import type { Intent } from '../../services/recommender';

export const QUICK: { key: string; intent: Intent }[] = [
  { key: 'today', intent: { kind: 'today' } },
  { key: 'comedy', intent: { kind: 'mood', mood: 'comedy', today: false } },
  { key: 'horror', intent: { kind: 'mood', mood: 'horror', today: false } },
  { key: 'family', intent: { kind: 'mood', mood: 'family', today: false } },
  { key: 'date', intent: { kind: 'mood', mood: 'date', today: false } },
  { key: 'scifi', intent: { kind: 'mood', mood: 'scifi', today: false } },
  { key: 'action', intent: { kind: 'mood', mood: 'action', today: false } },
  { key: 'online', intent: { kind: 'online' } },
  { key: 'random', intent: { kind: 'random' } },
];

interface Props {
  canMore: boolean;
  disabled: boolean;
  onPick: (label: string, intent: Intent) => void;
}

// Быстрые ответы: не нужно ничего печатать
export function QuickReplies({ canMore, disabled, onPick }: Props) {
  const { t } = useTranslation();
  const items = canMore ? [{ key: 'more', intent: { kind: 'more' } as Intent }, ...QUICK] : QUICK;
  return (
    <div className="chat__quick" role="group" aria-label={t('bot.quick')}>
      {items.map((q) => (
        <button key={q.key} type="button" className="chip chip--xs" disabled={disabled} onClick={() => onPick(t(`bot.q.${q.key}`), q.intent)}>
          {t(`bot.q.${q.key}`)}
        </button>
      ))}
    </div>
  );
}
