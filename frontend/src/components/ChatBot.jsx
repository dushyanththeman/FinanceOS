import { useCallback, useEffect, useRef, useState } from 'react';
import { dashboard } from '../api/axios';
import styles from './ChatBot.module.css';

const INITIAL_ASSISTANT =
  "Hi! I'm your finance assistant. Ask me anything about your spending, income, or budget.";

const MAX_MESSAGES = 20;

function trimMessages(msgs) {
  if (msgs.length <= MAX_MESSAGES) return msgs;
  return msgs.slice(-MAX_MESSAGES);
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, typing, open, scrollToBottom]);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ role: 'assistant', content: INITIAL_ASSISTANT }]);
    }
  }, [open, messages.length]);

  const send = async () => {
    const text = input.trim();
    if (!text || typing) return;

    const userMsg = { role: 'user', content: text };
    const historyForApi = trimMessages(
      messages.length === 0
        ? [{ role: 'assistant', content: INITIAL_ASSISTANT }, userMsg]
        : [...messages, userMsg],
    );

    setMessages((m) => trimMessages([...m, userMsg]));
    setInput('');
    setTyping(true);

    const payload = historyForApi
      .filter((x) => x.role === 'user' || x.role === 'assistant')
      .map((x) => ({ role: x.role, content: x.content }));

    try {
      const { data } = await dashboard.chat({ messages: payload });
      const reply = data.data?.reply ?? data.reply;
      if (typeof reply === 'string' && reply.trim()) {
        setMessages((m) => trimMessages([...m, { role: 'assistant', content: reply.trim() }]));
      } else {
        setMessages((m) =>
          trimMessages([
            ...m,
            {
              role: 'assistant',
              content: "Sorry, I couldn't process that. Try again.",
            },
          ]),
        );
      }
    } catch {
      setMessages((m) =>
        trimMessages([
          ...m,
          {
            role: 'assistant',
            content: "Sorry, I couldn't process that. Try again.",
          },
        ]),
      );
    } finally {
      setTyping(false);
    }
  };

  return (
    <>
      {open && (
        <div className={styles.panel} role="dialog" aria-label="AI Assistant chat">
          <div className={styles.header}>
            <div className={styles.titleRow}>
              <h2 className={styles.title}>AI Assistant</h2>
              <span className={styles.badge}>Finance only</span>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              ×
            </button>
          </div>
          <div className={styles.messages} ref={scrollRef}>
            {messages.map((msg, i) => (
              <div
                key={`${i}-${msg.role}-${msg.content.slice(0, 12)}`}
                className={`${styles.row} ${msg.role === 'user' ? styles.rowUser : styles.rowAssistant}`}
              >
                <div
                  className={
                    msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant
                  }
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {typing && (
              <div className={`${styles.row} ${styles.rowAssistant}`}>
                <div className={styles.typing} aria-hidden>
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                  <span className={styles.dot} />
                </div>
              </div>
            )}
          </div>
          <div className={styles.inputRow}>
            <input
              type="text"
              className={styles.input}
              placeholder="Ask about your finances…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={typing}
            />
            <button
              type="button"
              className={styles.send}
              onClick={send}
              disabled={typing || !input.trim()}
            >
              Send
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        className={styles.fab}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z" />
        </svg>
      </button>
    </>
  );
}
