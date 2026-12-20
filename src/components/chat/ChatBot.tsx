import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { askBot, resetChat, setChatOpen } from '../../features/chat/chatSlice';
import type { Intent } from '../../services/recommender';
import { ONLINE_HOURS, ONLINE_PRICE } from '../../services/backend';
import { ChatMovieCard } from './ChatMovieCard';
import { QuickReplies } from './QuickReplies';

// Чат-бот «Киногид»: плавающая кнопка на всех страницах, кроме плеера
export function ChatBot() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const { open, typing, messages, lastIntent } = useAppSelector((s) => s.chat);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  // новые сообщения — прокручиваем вниз
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, typing, open]);

  // открыли — фокус в поле ввода; закрыли — обратно на кнопку чата
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  if (pathname.startsWith('/watch')) return null;

  const close = () => dispatch(setChatOpen(false));
  const ask = (label: string, intent?: Intent) => {
    if (typing || !label.trim()) return;
    dispatch(askBot({ text: label.trim(), intent }));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    ask(text);
    setText('');
  };
  // на телефоне чат закрывает экран — при переходе по ссылке закрываем его
  const onNavigate = () => {
    if (window.matchMedia('(max-width: 560px)').matches) dispatch(setChatOpen(false));
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            className="chat"
            role="dialog"
            aria-label={t('bot.title')}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onKeyDown={(e) => e.key === 'Escape' && close()}
          >
            <header className="chat__head">
              <span className="chat__avatar"><Bot size={20} /></span>
              <div>
                <h2>{t('bot.title')}</h2>
                <p>{t('bot.subtitle')}</p>
              </div>
              <button className="icon-btn icon-btn--sm" onClick={() => dispatch(resetChat())} aria-label={t('bot.reset')} title={t('bot.reset')}>
                <RotateCcw size={16} />
              </button>
              <button className="icon-btn icon-btn--sm" onClick={close} aria-label={t('common.close')}>
                <X size={18} />
              </button>
            </header>

            <div className="chat__list" ref={listRef} aria-live="polite">
              {messages.map((m) =>
                m.from === 'user' ? (
                  <div key={m.id} className="chat__msg chat__msg--user">{m.text}</div>
                ) : (
                  <div key={m.id} className="chat__bot">
                    <div className="chat__msg chat__msg--bot">
                      {t(m.reply!.textKey, { price: ONLINE_PRICE, hours: ONLINE_HOURS, ...m.reply!.params })}
                    </div>
                    {m.reply!.movies.map((movie) => (
                      <ChatMovieCard key={movie.id} movie={movie} online={m.reply!.online} onNavigate={onNavigate} />
                    ))}
                  </div>
                ),
              )}
              {typing && (
                <div className="chat__msg chat__msg--bot chat__typing" aria-label={t('bot.typing')}>
                  <span /><span /><span />
                </div>
              )}
            </div>

            <QuickReplies canMore={Boolean(lastIntent)} disabled={typing} onPick={ask} />

            <form className="chat__form" onSubmit={submit}>
              <input
                ref={inputRef}
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('bot.placeholder')}
                aria-label={t('bot.placeholder')}
                maxLength={200}
              />
              <button className="btn btn--primary chat__send" disabled={typing || !text.trim()} aria-label={t('bot.send')}>
                <Send size={18} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {!open && (
        <motion.button
          ref={launcherRef}
          className="chat-launcher"
          onClick={() => dispatch(setChatOpen(true))}
          aria-label={t('bot.open')}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
        >
          <Sparkles size={20} />
          <span>{t('bot.launcher')}</span>
        </motion.button>
      )}
    </>
  );
}
