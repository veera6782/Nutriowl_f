import React from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext';

// Styling for the light Markdown the assistant uses (paragraphs, lists, bold, links).
const markdownComponents = {
  p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
  ul: ({ node, ...props }) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0" {...props} />,
  ol: ({ node, ...props }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-semibold" {...props} />,
  h1: ({ node, ...props }) => <p className="mb-2 font-semibold" {...props} />,
  h2: ({ node, ...props }) => <p className="mb-2 font-semibold" {...props} />,
  h3: ({ node, ...props }) => <p className="mb-2 font-semibold" {...props} />,
  code: ({ node, ...props }) => <code className="rounded bg-gray-100 px-1" {...props} />,
  a: ({ node, ...props }) => <a className="text-green-700 underline" target="_blank" rel="noopener noreferrer" {...props} />
};

function OwlAvatar() {
  return (
    <div className="mr-3 h-10 w-10 flex-shrink-0 overflow-hidden rounded-full bg-[#edf8ed] shadow-sm">
      <img src="/nutriowl_mascot_full.jpg" alt="NutriOwl" className="h-full w-full object-cover" />
    </div>
  );
}

export default function ChatMessage({ message }) {
  const { t, locale } = useI18n();
  const isUser = message.role === 'user';
  const isSafety = message.source === 'safety';
  const time = new Date(message.timestamp).toLocaleTimeString(locale ?? [], { hour: '2-digit', minute: '2-digit' });

  const bubbleClass = isUser
    ? 'bg-green-50 text-gray-900 rounded-br-none'
    : isSafety
      ? 'border border-amber-200 bg-amber-50 text-gray-900 rounded-bl-none'
      : 'ai-bubble bg-white text-gray-800 rounded-bl-none';

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 12, scale: 0.96, x: isUser ? 12 : -12 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      style={{ originX: isUser ? 1 : 0 }}
      className={`mb-4 flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && <OwlAvatar />}

      <div className={`max-w-[78%] ${isUser ? 'text-right' : 'text-left'}`}>
        <div className={`inline-block rounded-2xl p-4 text-left shadow-sm ${bubbleClass}`}>
          {isUser ? (
            <div className="whitespace-pre-wrap break-words">{message.content}</div>
          ) : (
            // Raw HTML in model output is dropped, never rendered; images are not shown.
            <div className="break-words">
              <ReactMarkdown skipHtml disallowedElements={['img']} unwrapDisallowed components={markdownComponents}>
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
        <div className={`mt-1 text-xs text-gray-400 ${isUser ? 'text-right' : 'text-left'}`}>
          {time}
          {message.source === 'fallback' && <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-gray-500">{t('chat.limitedMode')}</span>}
          {isSafety && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">{t('chat.supportMessage')}</span>}
        </div>
      </div>

    </motion.div>
  );
}

export function TypingIndicator() {
  const { t } = useI18n();
  return (
    <motion.div
      className="mb-4 flex w-full justify-start"
      role="status"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
    >
      <OwlAvatar />
      <div className="ai-bubble inline-flex items-center gap-1.5 rounded-2xl rounded-bl-none bg-white p-4 shadow-sm">
        <span className="sr-only">{t('chat.thinking')}</span>
        {[0, 0.15, 0.3].map(delay => (
          <motion.span
            key={delay}
            className="h-2 w-2 rounded-full bg-green-500"
            animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 0.9, repeat: Infinity, delay, ease: 'easeInOut' }}
            aria-hidden="true"
          />
        ))}
      </div>
    </motion.div>
  );
}
