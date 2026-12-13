import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square, RotateCcw, ArrowUpRight, Cpu, Bot, User, Globe, ExternalLink } from 'lucide-react';
import { TechnicalTag } from './AWPrimitives.jsx';
import { SafeMarkdown } from './SafeMarkdown.jsx';
import { API_BASE, getToken } from '../../api.js';

// Chat-style AI task assistant for the Solutions page. Talks only to our own
// backend (POST /api/ai/chat), which calls Google Gemini server-side and streams
// the answer back as Server-Sent Events. Conversation lives in component state only.

const MAX_CHARS = 4000; // per typed message; must match the server's user limit
const MAX_ASSISTANT_CHARS = 40000; // earlier answers sent back as history; must match the server
const MAX_HISTORY = 20; // must match the server limit

const EXAMPLES = [
  'Write a responsive landing page in HTML and CSS for a coffee shop',
  'Write a Python script that renames photos in a folder by the date they were taken',
  'Write the database schema and REST API endpoints for a gym membership app',
  'Write a 60-second video script for a smartwatch product launch',
];

const ERROR_TEXT = {
  ai_unavailable: 'The assistant is unavailable right now. You can still reach our team through the Start a Project form.',
  rate_limited: 'You have sent a lot of messages in a short time. Please wait a few minutes and try again.',
  ai_timeout: 'The assistant took too long to respond. Please try again.',
  ai_blocked: 'The assistant could not answer this request. Please rephrase it and try again.',
  ai_busy: 'The AI service is busy right now. Please try again in a minute.',
  ai_quota_daily: 'The assistant has reached its daily limit. Please try again tomorrow, or use the Start a Project form to reach our team.',
  ai_quota: 'The assistant has reached its usage limit for now. Please try again later, or use the Start a Project form to reach our team.',
  network: 'Could not reach the assistant. Check your connection and try again.',
  default: 'Something went wrong while getting an answer. Please try again.',
};

let nextId = 1;
const makeId = () => `m${nextId++}`;

// Messages sent to the server: completed turns only, last MAX_HISTORY, starting with a user turn.
function buildHistory(messages) {
  const turns = messages
    .filter((m) => !m.failed && m.content.trim())
    .map(({ role, content }) => ({ role, content: content.slice(0, role === 'user' ? MAX_CHARS : MAX_ASSISTANT_CHARS) }));
  let trimmed = turns.slice(-MAX_HISTORY);
  while (trimmed.length && trimmed[0].role !== 'user') trimmed = trimmed.slice(1);
  return trimmed;
}

// Status of the automatic Vercel deploy for a website in an answer (sent by the server as `deploy` events).
function DeployStatus({ deploy }) {
  if (deploy.status === 'deploying') {
    return (
      <div className="aw-ai-deploy" role="status">
        <span className="aw-ai-spinner" aria-hidden="true" />
        Publishing this website to Vercel…
      </div>
    );
  }
  if (deploy.status === 'ready') {
    return (
      <div className="aw-ai-deploy aw-ai-deploy--ready" role="status">
        <Globe size={14} aria-hidden="true" />
        <span>
          Live website:{' '}
          <a href={deploy.url} target="_blank" rel="noopener noreferrer">
            {deploy.url.replace(/^https:\/\//, '')} <ExternalLink size={12} aria-hidden="true" />
          </a>
          <span className="aw-ai-deploy-sub">Removed automatically after {deploy.lifetimeDays || 7} days.</span>
        </span>
      </div>
    );
  }
  const text = deploy.status === 'login_required'
    ? 'Log in (top right) to have websites published live automatically.'
    : deploy.message || 'The website could not be deployed.';
  return (
    <div className="aw-ai-deploy aw-ai-deploy--muted" role="status">
      <Globe size={14} aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}

async function readErrorCode(res) {
  try {
    const body = await res.json();
    return { code: body?.code, message: body?.message };
  } catch {
    return {};
  }
}

export function AITaskAssistant({ onNavigate }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null); // { code, message }
  const abortRef = useRef(null);
  const listRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const inputRef = useRef(null);

  // Keep the newest text in view while streaming, unless the visitor scrolled up.
  useEffect(() => {
    const el = listRef.current;
    if (el && stickToBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, error]);

  // Abort any in-flight request when the section unmounts (e.g. navigating away).
  useEffect(() => () => abortRef.current?.abort(), []);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    stickToBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const updateAssistant = (id, patch) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m)));
  };

  const send = async (rawText) => {
    const text = rawText.trim();
    if (!text || streaming) return;
    if (text.length > MAX_CHARS) {
      setError({ code: 'invalid_request', message: `Please keep each message under ${MAX_CHARS.toLocaleString()} characters.` });
      return;
    }

    const userMsg = { id: makeId(), role: 'user', content: text };
    const assistantMsg = { id: makeId(), role: 'assistant', content: '', pending: true };
    const history = buildHistory([...messages, userMsg]);

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setError(null);
    setStreaming(true);
    stickToBottomRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    const fail = (code, message) => {
      setError({ code, message: ERROR_TEXT[code] || message || ERROR_TEXT.default });
      // Drop an empty answer and keep the failed question out of future context.
      setMessages((prev) => {
        const answer = prev.find((m) => m.id === assistantMsg.id);
        if (answer && answer.content) return prev.map((m) => (m.id === assistantMsg.id ? { ...m, pending: false } : m));
        return prev
          .filter((m) => m.id !== assistantMsg.id)
          .map((m) => (m.id === userMsg.id ? { ...m, failed: true } : m));
      });
    };

    try {
      const token = getToken();
      const res = await fetch(`${API_BASE}/api/ai/chat`, {
        method: 'POST',
        // The login token (if any) lets the server publish websites from the answer.
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const { code, message } = await readErrorCode(res);
        const mapped = code || (res.status === 429 ? 'rate_limited' : res.status === 503 ? 'ai_unavailable' : 'default');
        fail(mapped, res.status === 400 ? message : undefined);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let streamError = null;

      const handleEvent = (raw) => {
        let event = 'message';
        const dataLines = [];
        for (const line of raw.split('\n')) {
          if (line.startsWith('event:')) event = line.slice(6).trim();
          else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
        }
        if (!dataLines.length) return;
        let data;
        try {
          data = JSON.parse(dataLines.join('\n'));
        } catch {
          return;
        }
        if (event === 'error') streamError = data;
        else if (event === 'deploy') updateAssistant(assistantMsg.id, { deploy: data });
        else if (event === 'message' && data.text) {
          updateAssistant(assistantMsg.id, (m) => ({ content: m.content + data.text }));
        }
      };

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n?/g, '\n');
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        events.forEach(handleEvent);
      }
      if (buffer.trim()) handleEvent(buffer);

      if (streamError) fail(streamError.code, streamError.message);
      else updateAssistant(assistantMsg.id, { pending: false });
    } catch (err) {
      if (err?.name === 'AbortError') {
        updateAssistant(assistantMsg.id, (m) => ({ pending: false, stopped: true, content: m.content }));
        setMessages((prev) => {
          const answer = prev.find((m) => m.id === assistantMsg.id);
          if (answer && answer.content) return prev;
          return prev
            .filter((m) => m.id !== assistantMsg.id)
            .map((m) => (m.id === userMsg.id ? { ...m, failed: true, stoppedBeforeAnswer: true } : m));
        });
      } else {
        fail('network');
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
    }
  };

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    setInput('');
    inputRef.current?.focus();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const goToStartProject = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate?.('contact', '/contact');
  };

  const empty = messages.length === 0;
  const remaining = MAX_CHARS - input.length;

  return (
    <section className="aw-section" aria-labelledby="aw-ai-assistant-title">
      <div className="aw-container">
        <div style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
          <div>
            <TechnicalTag tone="red">AI TASK ASSISTANT</TechnicalTag>
            <h2 id="aw-ai-assistant-title" className="aw-display-title" style={{ marginTop: 12 }}>
              DESCRIBE A TASK. <span style={{ color: '#FF174F' }}>GET THE OUTPUT.</span>
            </h2>
            <p className="aw-section-body" style={{ maxWidth: 640, marginTop: 10 }}>
              Give the assistant any task (code, documents, scripts, plans, specs or copy) and it does the work
              and returns the finished output, ready to use. Ask for a website while logged in and it is
              published live on Vercel automatically.
            </p>
          </div>
        </div>

        <div className="aw-ai-panel">
          {/* Header bar */}
          <div className="aw-ai-header">
            <span className="aw-ai-header-title">
              <Cpu size={14} color="#FF174F" aria-hidden="true" />
              ASSETS WEBER // ASSISTANT
              <span className={`aw-ai-dot${streaming ? ' aw-ai-dot--live' : ''}`} aria-hidden="true" />
            </span>
            <button type="button" className="aw-ai-ghost-btn" onClick={newChat} disabled={empty && !input && !error}>
              <RotateCcw size={13} aria-hidden="true" /> New chat
            </button>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="aw-ai-messages"
            onScroll={handleScroll}
            role="log"
            aria-live="polite"
            aria-busy={streaming}
          >
            {empty ? (
              <div className="aw-ai-empty">
                <p className="aw-ai-empty-title">What are you trying to build?</p>
                <p className="aw-ai-empty-sub">Pick an example or describe your own task below.</p>
                <div className="aw-ai-examples">
                  {EXAMPLES.map((ex) => (
                    <button key={ex} type="button" className="aw-ai-example" onClick={() => send(ex)}>
                      <span>{ex}</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`aw-ai-row aw-ai-row--${m.role}`}>
                  <span className="aw-ai-avatar" aria-hidden="true">
                    {m.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                  </span>
                  <div className={`aw-ai-bubble aw-ai-bubble--${m.role}`}>
                    <span className="aw-sr-only">{m.role === 'user' ? 'You said:' : 'Assistant:'}</span>
                    {m.role === 'user' ? (
                      <p className="aw-ai-user-text">{m.content}</p>
                    ) : m.content ? (
                      <SafeMarkdown text={m.content} />
                    ) : (
                      <span className="aw-ai-typing" aria-label="Assistant is thinking">
                        <span /><span /><span />
                      </span>
                    )}
                    {m.pending && m.content && !m.deploy && <span className="aw-ai-caret" aria-hidden="true" />}
                    {m.deploy && <DeployStatus deploy={m.deploy} />}
                    {m.stopped && <span className="aw-ai-note">Stopped.</span>}
                    {m.stoppedBeforeAnswer && <span className="aw-ai-note">Stopped before an answer arrived.</span>}
                  </div>
                </div>
              ))
            )}

            {error && (
              <div className={`aw-ai-error${error.code === 'rate_limited' || error.code === 'ai_unavailable' ? ' aw-ai-error--soft' : ''}`} role="alert">
                {error.message}
                {error.code === 'ai_unavailable' && (
                  <>
                    {' '}
                    <a href="/contact" onClick={goToStartProject}>Start a Project →</a>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            className="aw-ai-composer"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <label htmlFor="aw-ai-input" className="aw-sr-only">Describe your task</label>
            <textarea
              id="aw-ai-input"
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Describe your task… (Enter to send, Shift+Enter for a new line)"
              rows={2}
              maxLength={MAX_CHARS}
              className="aw-ai-input"
            />
            {streaming ? (
              <button type="button" className="aw-ai-send aw-ai-send--stop" onClick={stop} aria-label="Stop generating">
                <Square size={14} fill="currentColor" aria-hidden="true" />
                <span className="aw-ai-send-label">Stop</span>
              </button>
            ) : (
              <button type="submit" className="aw-ai-send" disabled={!input.trim()} aria-label="Send message">
                <ArrowUp size={16} aria-hidden="true" />
                <span className="aw-ai-send-label">Send</span>
              </button>
            )}
          </form>

          <div className="aw-ai-footer">
            <span>AI assistant powered by Google Gemini. Answers can be wrong.</span>
            <span className="aw-ai-footer-right">
              {remaining < 500 && <span className={remaining < 100 ? 'aw-ai-count--low' : undefined}>{remaining} characters left</span>}
              <a href="/contact" onClick={goToStartProject}>
                Have a real project? Start a Project <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            </span>
          </div>
        </div>
      </div>

      <style>{`
        .aw-sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
        .aw-ai-panel {
          display: flex; flex-direction: column;
          height: clamp(520px, 72vh, 760px);
          background: #08080B;
          border: 1px solid rgba(255,255,255,0.09);
          border-top: 2px solid #FF174F;
          border-radius: 8px;
          overflow: hidden;
        }
        .aw-ai-header {
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid rgba(255,255,255,0.08);
          background: #0B0B0F;
        }
        .aw-ai-header-title {
          display: inline-flex; align-items: center; gap: 8px;
          font-family: var(--aw-font-mono); font-size: 0.72rem; letter-spacing: 0.14em; color: #FFFFFF;
        }
        .aw-ai-dot { width: 6px; height: 6px; border-radius: 50%; background: #3a3a44; }
        .aw-ai-dot--live { background: #FF174F; box-shadow: 0 0 8px #FF174F; animation: awAiPulse 1s ease-in-out infinite; }
        .aw-ai-ghost-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 10px; border-radius: 5px;
          background: transparent; border: 1px solid rgba(255,255,255,0.14); color: #C8C8D0;
          font-family: var(--aw-font-mono); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase; cursor: pointer;
          white-space: nowrap; flex-shrink: 0;
        }
        .aw-ai-ghost-btn:hover:not(:disabled) { border-color: #FF174F; color: #FFFFFF; }
        .aw-ai-ghost-btn:disabled { opacity: 0.4; cursor: default; }
        .aw-ai-messages {
          flex: 1; overflow-y: auto; padding: 20px 16px;
          display: flex; flex-direction: column; gap: 16px;
          overscroll-behavior: contain;
        }
        .aw-ai-empty { margin: auto; width: 100%; max-width: 640px; text-align: center; }
        .aw-ai-empty-title { font-family: var(--aw-font-display); font-size: clamp(1.6rem, 3vw, 2.2rem); letter-spacing: 0.04em; color: #FFFFFF; margin: 0; }
        .aw-ai-empty-sub { color: #92929B; margin: 6px 0 20px; font-size: 0.92rem; }
        .aw-ai-examples { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; text-align: left; }
        .aw-ai-example {
          display: flex; justify-content: space-between; align-items: center; gap: 12px;
          padding: 14px 14px; border-radius: 6px;
          background: #0E0E13; border: 1px solid rgba(255,255,255,0.08); color: #E6E6EA;
          font-size: 0.9rem; line-height: 1.4; text-align: left; cursor: pointer;
          transition: border-color 0.2s ease, background-color 0.2s ease;
        }
        .aw-ai-example:hover, .aw-ai-example:focus-visible { border-color: rgba(255,23,79,0.6); background: #121218; outline: none; }
        .aw-ai-example svg { color: #FF174F; flex-shrink: 0; }
        .aw-ai-row { display: flex; gap: 10px; align-items: flex-start; max-width: 100%; }
        .aw-ai-row--user { flex-direction: row-reverse; }
        .aw-ai-avatar {
          flex-shrink: 0; width: 28px; height: 28px; border-radius: 5px; display: grid; place-items: center;
          background: #111116; border: 1px solid rgba(255,255,255,0.1); color: #C8C8D0;
        }
        .aw-ai-row--assistant .aw-ai-avatar { border-color: rgba(255,23,79,0.45); color: #FF174F; }
        .aw-ai-bubble {
          min-width: 0; max-width: min(760px, 85%);
          padding: 12px 14px; border-radius: 8px;
          font-size: 0.95rem; line-height: 1.6; color: #E6E6EA;
          overflow-wrap: anywhere;
        }
        .aw-ai-bubble--user { background: rgba(255,23,79,0.12); border: 1px solid rgba(255,23,79,0.35); color: #FFFFFF; }
        .aw-ai-bubble--assistant { background: #0E0E13; border: 1px solid rgba(255,255,255,0.08); }
        .aw-ai-user-text { margin: 0; white-space: pre-wrap; }
        .aw-ai-note { display: block; margin-top: 8px; font-family: var(--aw-font-mono); font-size: 0.7rem; letter-spacing: 0.08em; color: #92929B; }
        .aw-ai-caret { display: inline-block; width: 7px; height: 1em; margin-left: 2px; vertical-align: text-bottom; background: #FF174F; animation: awAiBlink 0.9s steps(1) infinite; }
        .aw-ai-typing { display: inline-flex; gap: 4px; padding: 4px 0; }
        .aw-ai-typing span { width: 6px; height: 6px; border-radius: 50%; background: #FF174F; animation: awAiPulse 1s ease-in-out infinite; }
        .aw-ai-typing span:nth-child(2) { animation-delay: 0.15s; }
        .aw-ai-typing span:nth-child(3) { animation-delay: 0.3s; }
        .aw-ai-error {
          align-self: center; max-width: 640px; padding: 12px 14px; border-radius: 6px;
          background: rgba(255,23,79,0.08); border: 1px solid rgba(255,23,79,0.4); color: #FFD6DF; font-size: 0.9rem;
        }
        .aw-ai-error--soft { background: rgba(255,176,32,0.07); border-color: rgba(255,176,32,0.4); color: #FFE2AE; }
        .aw-ai-error a { color: #FFFFFF; }
        .aw-ai-composer {
          display: flex; gap: 10px; align-items: flex-end;
          padding: 12px; border-top: 1px solid rgba(255,255,255,0.08); background: #0B0B0F;
        }
        .aw-ai-input {
          flex: 1; resize: none; min-height: 48px; max-height: 180px;
          padding: 12px 14px; border-radius: 6px;
          background: #050507; border: 1px solid rgba(255,255,255,0.12); color: #FFFFFF;
          font-family: var(--aw-font-body); font-size: 0.95rem; line-height: 1.5;
          field-sizing: content;
        }
        .aw-ai-input:focus { outline: none; border-color: #FF174F; box-shadow: 0 0 0 1px rgba(255,23,79,0.4); }
        .aw-ai-input::placeholder { color: #6B6B75; }
        .aw-ai-send {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          height: 48px; padding: 0 16px; border-radius: 6px;
          background: #FF174F; border: 1px solid rgba(255,255,255,0.16); color: #FFFFFF;
          font-family: var(--aw-font-mono); font-size: 0.74rem; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 600;
          cursor: pointer;
        }
        .aw-ai-send:disabled { opacity: 0.35; cursor: default; }
        .aw-ai-send--stop { background: #111116; border-color: rgba(255,23,79,0.6); color: #FF174F; }
        .aw-ai-footer {
          display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px;
          padding: 8px 14px 10px; background: #0B0B0F;
          font-family: var(--aw-font-mono); font-size: 0.66rem; letter-spacing: 0.06em; color: #7A7A84;
        }
        .aw-ai-footer-right { display: inline-flex; flex-wrap: wrap; gap: 12px; align-items: center; }
        .aw-ai-footer a { color: #C8C8D0; text-decoration: none; display: inline-flex; align-items: center; gap: 4px; }
        .aw-ai-footer a:hover { color: #FF174F; }
        .aw-ai-count--low { color: #FFB020; }

        /* Markdown inside answers */
        .aw-md > :first-child { margin-top: 0; }
        .aw-md > :last-child { margin-bottom: 0; }
        .aw-md p, .aw-md ul, .aw-md ol, .aw-md blockquote, .aw-md pre { margin: 0 0 10px; }
        .aw-md ul, .aw-md ol { padding-left: 1.3em; }
        .aw-md li { margin: 3px 0; }
        .aw-md li::marker { color: #FF174F; }
        .aw-md a { color: #FF6F92; text-decoration: underline; text-underline-offset: 2px; }
        .aw-md strong { color: #FFFFFF; }
        .aw-md-heading { margin: 14px 0 6px; font-family: var(--aw-font-heading); font-size: 1rem; color: #FFFFFF; letter-spacing: 0.01em; }
        .aw-md blockquote { padding-left: 12px; border-left: 2px solid rgba(255,23,79,0.6); color: #B8B8C2; }
        .aw-md-code { font-family: var(--aw-font-mono); font-size: 0.85em; padding: 1px 5px; border-radius: 4px; background: #16161D; border: 1px solid rgba(255,255,255,0.08); }
        .aw-md-pre { position: relative; overflow-x: auto; padding: 12px 14px; border-radius: 6px; background: #050507; border: 1px solid rgba(255,255,255,0.08); }
        .aw-md-pre code { font-family: var(--aw-font-mono); font-size: 0.82rem; line-height: 1.55; color: #E6E6EA; white-space: pre; }
        .aw-md-pre[data-lang]::before { content: attr(data-lang); position: absolute; top: 6px; right: 10px; font-family: var(--aw-font-mono); font-size: 0.62rem; letter-spacing: 0.1em; text-transform: uppercase; color: #6B6B75; }

        .aw-ai-deploy { display: flex; align-items: flex-start; gap: 8px; margin-top: 12px; padding: 10px 12px; border: 1px solid rgba(255,23,79,0.45); border-radius: 8px; background: rgba(255,23,79,0.06); font-size: 0.85rem; color: #E8E8EE; }
        .aw-ai-deploy svg { flex-shrink: 0; margin-top: 2px; }
        .aw-ai-deploy a { color: #FF4D76; font-family: var(--aw-font-mono); word-break: break-all; text-decoration: none; }
        .aw-ai-deploy a:hover { text-decoration: underline; }
        .aw-ai-deploy--ready { border-color: rgba(57,255,159,0.45); background: rgba(57,255,159,0.06); }
        .aw-ai-deploy--ready > svg { color: #39FF9F; }
        .aw-ai-deploy--muted { border-color: rgba(255,255,255,0.14); background: rgba(255,255,255,0.03); color: #B4B4BE; }
        .aw-ai-deploy-sub { display: block; margin-top: 2px; font-family: var(--aw-font-mono); font-size: 0.7rem; letter-spacing: 0.06em; color: #92929B; }
        .aw-ai-spinner { width: 14px; height: 14px; flex-shrink: 0; margin-top: 2px; border: 2px solid rgba(255,23,79,0.3); border-top-color: #FF174F; border-radius: 50%; animation: awAiSpin 0.8s linear infinite; }
        @keyframes awAiPulse { 0%, 100% { opacity: 0.35; } 50% { opacity: 1; } }
        @keyframes awAiBlink { 50% { opacity: 0; } }
        @keyframes awAiSpin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .aw-ai-dot--live, .aw-ai-typing span, .aw-ai-caret, .aw-ai-spinner { animation: none; }
        }
        @media (max-width: 640px) {
          .aw-ai-panel { height: min(78vh, 680px); }
          .aw-ai-messages { padding: 14px 10px; }
          .aw-ai-bubble { max-width: calc(100% - 38px); font-size: 0.92rem; }
          .aw-ai-send { width: 48px; padding: 0; }
          .aw-ai-send-label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
          .aw-ai-examples { grid-template-columns: 1fr; }
        }
      `}</style>
    </section>
  );
}
