import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext';

export default function ChatInput({ onSend, disabled = false }) {
  const { t } = useI18n();
  const [text, setText] = useState('');
  const textareaRef = useRef(null);

  useEffect(() => {
    // keep placeholder accessible
    if (!textareaRef.current) return;
  }, []);

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  function send() {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <div className="w-full bg-transparent">
      <div className="flex w-full items-center gap-2 rounded-full border border-green-200 bg-white/90 p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-green-300">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={t('chat.placeholder')}
          aria-label={t('chat.inputAria')}
          className="min-h-11 min-w-0 flex-1 resize-none rounded-full bg-transparent px-3 py-2.5 text-sm text-gray-800 placeholder-gray-500 focus:outline-none"
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          // Grows slightly once there is something to send.
          animate={{ scale: text.trim() && !disabled ? 1.06 : 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          onClick={send}
          disabled={!text.trim() || disabled}
          aria-label={t('chat.send')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-600 p-0 text-white shadow-md transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-send">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </motion.button>
      </div>
    </div>
  );
}
