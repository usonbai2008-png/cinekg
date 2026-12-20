// Состояние чат-бота: история сообщений, открыт ли чат, «бот печатает».
// Тексты бота хранятся как ключи перевода — при смене языка вся переписка переводится.
import { createAsyncThunk, createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import i18n from '../../i18n';
import { detectIntent, recommend, type BotReply, type Intent } from '../../services/recommender';

export interface ChatMessage {
  id: string;
  from: 'bot' | 'user';
  text?: string; // сообщение пользователя
  reply?: BotReply; // ответ бота
}

interface ChatState {
  open: boolean;
  typing: boolean;
  messages: ChatMessage[];
  lastIntent: Intent | null; // для кнопки «Ещё»
  shown: number[]; // уже предложенные фильмы по текущему запросу
}

const greeting = (): ChatMessage => ({ id: nanoid(), from: 'bot', reply: { textKey: 'bot.hello', movies: [] } });

const initialState: ChatState = { open: false, typing: false, messages: [greeting()], lastIntent: null, shown: [] };

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SEARCHES: Intent['kind'][] = ['mood', 'today', 'online', 'top', 'random'];

// Пользователь написал текст или нажал быструю кнопку
export const askBot = createAsyncThunk<
  { reply: BotReply; intent: Intent | null; fresh: boolean },
  { text: string; intent?: Intent },
  { state: { chat: ChatState } }
>('chat/ask', async ({ text, intent }, { getState }) => {
  const state = getState().chat;
  let wanted = intent ?? detectIntent(text);
  let fresh = true;
  if (wanted.kind === 'more') {
    if (!state.lastIntent) return { reply: { textKey: 'bot.unknown', movies: [] }, intent: null, fresh: false };
    wanted = state.lastIntent;
    fresh = false;
  }
  const [reply] = await Promise.all([recommend(wanted, i18n.language, fresh ? [] : state.shown), pause(500)]);
  const isSearch = SEARCHES.includes(wanted.kind);
  return { reply, intent: isSearch ? wanted : null, fresh };
});

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setChatOpen(state, { payload }: PayloadAction<boolean>) {
      state.open = payload;
    },
    resetChat() {
      return { ...initialState, open: true, messages: [greeting()] };
    },
  },
  extraReducers: (b) => {
    b.addCase(askBot.pending, (state, { meta }) => {
      state.typing = true;
      state.messages.push({ id: nanoid(), from: 'user', text: meta.arg.text });
    })
      .addCase(askBot.fulfilled, (state, { payload }) => {
        state.typing = false;
        state.messages.push({ id: nanoid(), from: 'bot', reply: payload.reply });
        const ids = payload.reply.movies.map((m) => m.id);
        if (payload.intent) {
          state.lastIntent = payload.intent;
          state.shown = payload.fresh ? ids : [...state.shown, ...ids];
        }
      })
      .addCase(askBot.rejected, (state) => {
        state.typing = false;
        state.messages.push({ id: nanoid(), from: 'bot', reply: { textKey: 'bot.error', movies: [] } });
      });
  },
});

export const { setChatOpen, resetChat } = chatSlice.actions;
export default chatSlice.reducer;
