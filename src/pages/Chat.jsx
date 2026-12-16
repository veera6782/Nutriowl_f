import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiPlus } from 'react-icons/fi';
import ChatMessage, { TypingIndicator } from '../components/ChatMessage';
import ChatInput from '../components/ChatInput';
import { useI18n } from '../i18n/LanguageContext';
import * as apiClient from '../services/apiClient';
import { loadChat, saveChat } from '../services/chatHistory';

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeMessage(role, content, source) {
  return { id: makeId(), role, content, timestamp: new Date().toISOString(), ...(source ? { source } : {}) };
}

export default function Chat() {
  const navigate = useNavigate();
  const { t, language } = useI18n();
  // The conversation is stored per signed-in user (or as "guest" when signed out).
  const [email, setEmail] = useState(() => apiClient.getCurrentEmail());
  const [messages, setMessages] = useState(() => loadChat(email));
  const [sending, setSending] = useState(false);
  // UI-only notices; never part of the history sent to the API.
  // { kind: 'limit', text } | { kind: 'error' }
  const [notice, setNotice] = useState(null);
  // Shown until the user signs in again: their stored token was rejected, so replies aren't personalized.
  const [signedOut, setSignedOut] = useState(() => apiClient.wasSessionExpired());
  const listRef = useRef(null);

  useEffect(() => {
    saveChat(email, messages);
  }, [email, messages]);

  // A rejected token (from a chat request or the startup check) has already cleared the
  // session and this user's saved chat. Keep chatting as a guest and say so.
  useEffect(() => apiClient.onSessionExpired(() => {
    setEmail('');
    setSignedOut(true);
  }), []);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending, notice, signedOut]);

  async function requestReply(history) {
    setSending(true);
    setNotice(null);
    try {
      const { response, source, sessionExpired } = await apiClient.sendChat(history, language);
      setMessages(current => [...current, makeMessage('assistant', response, source)]);
      // The reply came from an anonymous retry after the stored token was rejected.
      if (sessionExpired) setSignedOut(true);
    } catch (error) {
      if (error.status === 429) {
        setNotice({ kind: 'limit', text: error.message });
      } else {
        console.error('NutriOwl chat request failed', error);
        setNotice({ kind: 'error' });
      }
    } finally {
      setSending(false);
    }
  }

  function sendMessage(text) {
    if (sending || !text.trim()) return;
    const history = [...messages, makeMessage('user', text.trim())];
    setMessages(history);
    requestReply(history);
  }

  function handleNewChat() {
    setMessages([]);
    setNotice(null);
  }

  let noticeText = null;
  if (notice?.kind === 'limit') noticeText = language === 'en' && notice.text ? notice.text : t('chat.dailyLimit');
  if (notice?.kind === 'error') noticeText = t('chat.networkError');

  return (
    <div className="h-app overflow-hidden bg-cream font-poppins">
      <div className="mx-auto flex h-full max-w-3xl flex-col px-4 pt-4 pb-nav">
        <header className="mb-3 flex shrink-0 items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-green-800">{t('chat.title')}</h1>
            <p className="text-sm text-gray-600">{t('chat.subtitle')}</p>
          </div>
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#edf8ed] p-1 shadow-[0_8px_16px_rgba(46,94,62,0.08)]">
            <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="w-full h-full object-cover rounded-full" />
          </motion.div>
        </header>

        {/* The welcome card folds away once a conversation starts, leaving room for messages. */}
        <AnimatePresence initial={false}>
          {messages.length === 0 && (
            <motion.section
              key="intro"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="shrink-0 overflow-hidden"
            >
              <div className="mb-3 rounded-2xl bg-green-50 p-4 shadow-inner">
                <div className="font-semibold text-green-800">{t('chat.greeting')}</div>
                <div className="text-sm text-gray-600">{t('chat.intro')}</div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        <div className="flex min-h-0 flex-1 flex-col rounded-2xl bg-white p-4 shadow-sm">
          {messages.length > 0 && (
            <div className="flex shrink-0 justify-end">
              <button
                type="button"
                onClick={handleNewChat}
                disabled={sending}
                className="inline-flex min-h-11 items-center gap-1 rounded-full bg-green-50 px-4 text-sm font-medium text-green-800 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiPlus aria-hidden="true" />
                {t('chat.newChat')}
              </button>
            </div>
          )}

          <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto py-2" aria-live="polite">
            {/* initial={false}: saved history appears at once; only new messages animate in. */}
            <AnimatePresence initial={false}>
              {messages.map(m => (
                <ChatMessage key={m.id} message={m} />
              ))}
              {sending && <TypingIndicator key="typing" />}
            </AnimatePresence>
            {signedOut && (
              <p role="status" className="mx-auto mb-4 max-w-[90%] rounded-full bg-gray-100 px-4 py-2 text-center text-xs text-gray-600">
                {t('chat.signedOut')}{' '}
                <button type="button" onClick={() => navigate('/')} className="font-medium text-green-700 underline">
                  {t('chat.signIn')}
                </button>
              </p>
            )}
            {notice && (
              <div role="alert" className="mx-auto mb-4 max-w-[90%] rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-800">
                <p>{noticeText}</p>
                {notice.kind === 'error' && (
                  <button type="button" onClick={() => requestReply(messages)} className="mt-2 rounded-full bg-white px-4 py-1.5 font-medium text-red-800 shadow-sm ring-1 ring-red-200">
                    {t('chat.retry')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 shrink-0 border-t border-green-50 bg-white pt-3">
            <ChatInput onSend={sendMessage} disabled={sending} />
            <p className="mt-2 text-center text-xs text-gray-500">{t('chat.disclaimer')}</p>
          </div>
        </div>

      </div>
    </div>
  );
}
