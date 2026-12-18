import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Send, Paperclip, RefreshCw, MessageSquare, CheckCheck,
  Mail, Phone, User, FileText, ArrowLeft,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { api, getToken, mediaUrl } from '../../../api.js';

function formatTimestamp(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  return isToday
    ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) +
        ' ' +
        d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function ClientMessagesManager({
  initialClientId = '',
  showToast,
  onUnreadTotalChange,
}) {
  const [threads, setThreads] = useState([]);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'unread' | 'read'

  const [selectedUserId, setSelectedUserId] = useState(initialClientId || '');
  const [selectedClient, setSelectedClient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const [replyInput, setReplyInput] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);

  const bottomRef = useRef(null);
  const fileInputRef = useRef(null);
  const selectedUserIdRef = useRef(selectedUserId);

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const loadThreads = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoadingThreads(true);
    try {
      const res = await api.getAdminClientChats({ includeEmpty: Boolean(selectedUserIdRef.current) });
      const list = res?.threads || [];
      setThreads(list);
      const total = Number(res?.unreadTotal || 0);
      setUnreadTotal(total);
      if (onUnreadTotalChange) onUnreadTotalChange(total);

      // Auto-select first unread or first active thread if none chosen
      if (!selectedUserIdRef.current && list.length > 0) {
        const firstActive = list.find((t) => t.unreadAdminCount > 0) || list[0];
        if (firstActive?.userId) {
          setSelectedUserId(firstActive.userId);
        }
      }
    } catch (err) {
      if (!silent && showToast) showToast(err.message || 'Could not load client conversations.');
    } finally {
      if (!silent) setLoadingThreads(false);
    }
  }, [onUnreadTotalChange, showToast]);

  const loadConversation = useCallback(async (uid, { markRead = true } = {}) => {
    if (!uid) {
      setMessages([]);
      setSelectedClient(null);
      return;
    }
    setLoadingMessages(true);
    try {
      const res = await api.getClientChat(uid, { markRead });
      setMessages(res?.messages || []);
      if (res?.client) setSelectedClient(res.client);
      if (res?.unreadCount !== undefined && onUnreadTotalChange) {
        onUnreadTotalChange(Number(res.unreadCount) || 0);
      }
      if (markRead) {
        setThreads((prev) => {
          let nextUnreadTotal = 0;
          const next = prev.map((t) => {
            const updated = t.userId === uid ? { ...t, unreadAdminCount: 0 } : t;
            nextUnreadTotal += Number(updated.unreadAdminCount || 0);
            return updated;
          });
          setUnreadTotal(nextUnreadTotal);
          if (onUnreadTotalChange) onUnreadTotalChange(nextUnreadTotal);
          return next;
        });
      }
    } catch (err) {
      if (showToast) showToast(err.message || 'Failed to load conversation.');
    } finally {
      setLoadingMessages(false);
    }
  }, [onUnreadTotalChange, showToast]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadThreads();
    }, 0);
    return () => clearTimeout(t);
  }, [loadThreads]);

  useEffect(() => {
    if (!initialClientId) return undefined;
    const t = setTimeout(() => setSelectedUserId(initialClientId), 0);
    return () => clearTimeout(t);
  }, [initialClientId]);

  useEffect(() => {
    if (!selectedUserId) return undefined;
    const t = setTimeout(() => {
      loadConversation(selectedUserId, { markRead: true });
    }, 0);
    return () => clearTimeout(t);
  }, [selectedUserId, loadConversation]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedUserId]);

  // Authenticated Socket.IO real-time sync for all incoming client messages & read events
  useEffect(() => {
    const token = getToken();
    const socket = io(window.location.origin, {
      auth: token ? { token } : undefined,
    });

    socket.on('clientChatMessage', (msg) => {
      if (!msg?.userId) return;
      const isOpenThread = selectedUserIdRef.current === msg.userId;

      if (isOpenThread) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (msg.senderRole === 'client') {
          api.markClientChatRead(msg.userId).catch(() => {});
        }
      }

      loadThreads({ silent: true });
    });

    socket.on('clientChatRead', (evt) => {
      if (!evt?.userId) return;
      if (selectedUserIdRef.current === evt.userId) {
        setMessages((prev) =>
          prev.map((m) => {
            if (evt.readerRole === 'team' && m.senderRole === 'client') {
              return { ...m, readByAdmin: true };
            }
            if (evt.readerRole !== 'team' && m.senderRole !== 'client') {
              return { ...m, readByClient: true, read: true };
            }
            return m;
          })
        );
      }
      loadThreads({ silent: true });
    });

    return () => socket.disconnect();
  }, [loadThreads]);

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (threads || []).filter((t) => {
      if (filter === 'unread' && Number(t.unreadAdminCount || 0) === 0) return false;
      if (filter === 'read' && Number(t.unreadAdminCount || 0) > 0) return false;
      if (q) {
        const hay = `${t.name || ''} ${t.email || ''} ${t.phone || ''} ${t.lastMessage?.text || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [threads, search, filter]);

  const activeThreadMeta = useMemo(
    () => threads.find((t) => t.userId === selectedUserId) || null,
    [threads, selectedUserId]
  );

  const clientHeader = selectedClient || activeThreadMeta;

  const handleSendReply = async (e) => {
    if (e) e.preventDefault();
    if (!replyInput.trim() || !selectedUserId || sending) return;
    const text = replyInput.trim();
    setSending(true);
    try {
      const res = await api.sendClientChatMessage({
        text,
        targetUserId: selectedUserId,
      });
      if (res?.message) {
        setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      }
      setReplyInput('');
      loadThreads({ silent: true });
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not send reply.');
    } finally {
      setSending(false);
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedUserId) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('text', `Attachment: ${file.name}`);
      fd.append('targetUserId', selectedUserId);
      const res = await api.uploadClientChatFile(fd);
      if (res?.message) {
        setMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      }
      if (showToast) showToast('Attachment sent to client.');
      loadThreads({ silent: true });
    } catch (err) {
      if (showToast) showToast(err.message || 'Attachment upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            COMMUNICATIONS // CLIENT ↔ ENGINEERING TWO-WAY LIVE CHAT
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            CLIENT MESSAGES {unreadTotal > 0 ? `(${unreadTotal} UNREAD)` : ''}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            loadThreads();
            if (selectedUserId) loadConversation(selectedUserId, { markRead: true });
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#111116',
            color: '#fff',
            fontSize: '0.8rem',
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={14} /> Refresh Threads
        </button>
      </div>

      {/* Two-Panel Container */}
      <div
        className="aw-client-chat-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(280px, 340px) minmax(0, 1fr)',
          gap: 16,
          minHeight: 600,
          alignItems: 'stretch',
        }}
      >
        {/* LEFT PANEL: Conversations */}
        <div
          style={{
            borderRadius: 10,
            background: '#09090E',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            maxHeight: 660,
          }}
        >
          <div style={{ padding: 14, borderBottom: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} color="#92929B" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client name, email..."
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 32px',
                  borderRadius: 7,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: '#050508',
                  color: '#fff',
                  fontSize: '0.82rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { id: 'all', label: `All (${threads.length})` },
                { id: 'unread', label: `Unread (${threads.filter((t) => t.unreadAdminCount > 0).length})` },
                { id: 'read', label: 'Read' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  style={{
                    flex: 1,
                    padding: '6px 8px',
                    borderRadius: 6,
                    border: filter === f.id ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.08)',
                    background: filter === f.id ? 'rgba(255,23,79,0.14)' : '#0D0D14',
                    color: filter === f.id ? '#fff' : '#92929B',
                    fontFamily: 'monospace',
                    fontSize: '0.7rem',
                    cursor: 'pointer',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {loadingThreads ? (
              <div style={{ padding: 28, textAlign: 'center', color: '#92929B', fontSize: '0.84rem' }}>
                Loading conversations...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#92929B', fontSize: '0.84rem' }}>
                <MessageSquare size={26} style={{ margin: '0 auto 8px', opacity: 0.55 }} />
                No client conversations match this filter.
              </div>
            ) : (
              filteredThreads.map((t) => {
                const active = selectedUserId === t.userId;
                const unread = Number(t.unreadAdminCount || 0);
                return (
                  <button
                    key={t.userId}
                    type="button"
                    onClick={() => setSelectedUserId(t.userId)}
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      borderRadius: 8,
                      border: active
                        ? '1px solid rgba(255,23,79,0.5)'
                        : unread > 0
                          ? '1px solid rgba(255,23,79,0.24)'
                          : '1px solid rgba(255,255,255,0.06)',
                      background: active ? 'rgba(255,23,79,0.14)' : '#0D0D13',
                      display: 'flex',
                      gap: 10,
                      alignItems: 'center',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        background: unread > 0 ? '#FF174F' : '#1A1A24',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                        overflow: 'hidden',
                      }}
                    >
                      {t.avatar ? (
                        <img src={mediaUrl(t.avatar)} alt={t.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (t.name || 'C').slice(0, 1).toUpperCase()
                      )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                        <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.name}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#92929B', flexShrink: 0 }}>
                          {formatTimestamp(t.lastMessageAt)}
                        </span>
                      </div>

                      {t.email && (
                        <div style={{ fontSize: '0.72rem', color: '#787886', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.email}
                        </div>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <span style={{ fontSize: '0.78rem', color: unread > 0 ? '#E5E7EB' : '#92929B', fontWeight: unread > 0 ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {t.lastMessage
                            ? `${t.lastMessage.senderRole === 'team' ? 'You: ' : ''}${t.lastMessage.text}`
                            : 'No messages yet'}
                        </span>

                        {unread > 0 && (
                          <span
                            style={{
                              minWidth: 20,
                              height: 20,
                              padding: '0 6px',
                              borderRadius: 999,
                              background: '#FF174F',
                              color: '#fff',
                              fontFamily: 'monospace',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              display: 'grid',
                              placeItems: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Active Conversation */}
        <div
          style={{
            borderRadius: 10,
            background: '#09090E',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            maxHeight: 660,
          }}
        >
          {!selectedUserId ? (
            <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: 40, color: '#92929B', textAlign: 'center' }}>
              <div>
                <MessageSquare size={34} color="#FF174F" style={{ margin: '0 auto 12px', opacity: 0.7 }} />
                <div style={{ color: '#fff', fontWeight: 700, marginBottom: 6 }}>Select a Client Conversation</div>
                <div style={{ fontSize: '0.84rem' }}>Choose a client on the left to inspect message history and reply in real time.</div>
              </div>
            </div>
          ) : (
            <>
              {/* Active Client Header */}
              <div
                style={{
                  padding: '14px 18px',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  background: '#0D0D14',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '50%',
                      background: '#FF174F',
                      color: '#fff',
                      fontWeight: 700,
                      display: 'grid',
                      placeItems: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {clientHeader?.avatar ? (
                      <img src={mediaUrl(clientHeader.avatar)} alt={clientHeader.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      (clientHeader?.name || 'C').slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div style={{ color: '#fff', fontWeight: 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span>{clientHeader?.name || 'Client'}</span>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.64rem', color: '#34D399', padding: '2px 7px', borderRadius: 4, background: 'rgba(52,211,153,0.12)' }}>
                        CLIENT THREAD
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.76rem', color: '#92929B', marginTop: 2 }}>
                      {clientHeader?.email && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Mail size={12} /> {clientHeader.email}
                        </span>
                      )}
                      {clientHeader?.phone && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Phone size={12} /> {clientHeader.phone}
                        </span>
                      )}
                      {!clientHeader?.email && !clientHeader?.phone && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <User size={12} /> ID: {selectedUserId}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUserId('')}
                  className="aw-chat-back-mobile"
                  style={{ display: 'none', padding: '6px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', fontSize: '0.76rem', cursor: 'pointer' }}
                >
                  <ArrowLeft size={13} /> Conversations
                </button>
              </div>

              {/* Message Feed */}
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '16px 18px',
                  background: '#050508',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {loadingMessages ? (
                  <div style={{ margin: 'auto', color: '#92929B', fontSize: '0.86rem' }}>Loading message history...</div>
                ) : messages.length === 0 ? (
                  <div style={{ margin: 'auto', color: '#92929B', fontSize: '0.86rem', textAlign: 'center' }}>
                    No messages yet in this conversation. Send a greeting below to start chatting directly with {clientHeader?.name || 'this client'}.
                  </div>
                ) : (
                  messages.map((m) => {
                    const isTeamMsg = m.senderRole === 'team';
                    const isSystemMsg = m.senderRole === 'system';
                    return (
                      <div
                        key={m.id}
                        style={{
                          alignSelf: isTeamMsg ? 'flex-end' : 'flex-start',
                          maxWidth: '78%',
                          padding: '10px 14px',
                          borderRadius: 9,
                          background: isTeamMsg
                            ? 'rgba(255, 23, 79, 0.16)'
                            : isSystemMsg
                              ? 'rgba(251, 191, 36, 0.08)'
                              : '#12121A',
                          border: isTeamMsg
                            ? '1px solid rgba(255, 23, 79, 0.4)'
                            : isSystemMsg
                              ? '1px solid rgba(251, 191, 36, 0.25)'
                              : '1px solid rgba(255,255,255,0.1)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: isTeamMsg ? '#FF7096' : isSystemMsg ? '#FBBF24' : '#34D399' }}>
                            {isTeamMsg ? `${m.senderName || 'Assets Weber Team'} (Admin)` : isSystemMsg ? 'System Support' : `${m.senderName || clientHeader?.name || 'Client'}`}
                          </span>
                          <span style={{ fontSize: '0.66rem', color: '#787886', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            {formatTimestamp(m.createdAt)}
                            {isTeamMsg && <CheckCheck size={12} color={m.readByClient ? '#34D399' : '#787886'} />}
                          </span>
                        </div>

                        {m.text && (
                          <div style={{ color: '#FFFFFF', fontSize: '0.9rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
                            {m.text}
                          </div>
                        )}

                        {m.fileUrl && (
                          <div style={{ marginTop: 8 }}>
                            {m.fileType === 'image' ? (
                              <a href={mediaUrl(m.fileUrl)} target="_blank" rel="noreferrer">
                                <img
                                  src={mediaUrl(m.fileUrl)}
                                  alt={m.fileName || 'Attachment'}
                                  style={{ maxWidth: 260, maxHeight: 180, borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)' }}
                                />
                              </a>
                            ) : m.fileType === 'audio' || m.isVoice ? (
                              <audio controls src={mediaUrl(m.audioUrl || m.fileUrl)} style={{ maxWidth: '100%' }} />
                            ) : (
                              <a
                                href={mediaUrl(m.fileUrl)}
                                target="_blank"
                                rel="noreferrer"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#34D399', fontSize: '0.8rem' }}
                              >
                                <FileText size={14} /> {m.fileName || 'Download Attachment'}
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSendReply}
                style={{
                  padding: '12px 14px',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  background: '#0D0D14',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                }}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleUploadAttachment}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  title="Send file attachment"
                  aria-label="Send file attachment"
                  style={{
                    padding: '10px 12px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,255,255,0.12)',
                    background: '#111118',
                    color: '#fff',
                    cursor: uploading ? 'wait' : 'pointer',
                  }}
                >
                  <Paperclip size={15} />
                </button>
                <input
                  value={replyInput}
                  onChange={(e) => setReplyInput(e.target.value)}
                  placeholder={`Reply directly to ${clientHeader?.name || 'client'}...`}
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: 6,
                    border: '1px solid rgba(255,255,255,0.12)',
                    background: '#050508',
                    color: '#fff',
                    fontSize: '0.88rem',
                    outline: 'none',
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || !replyInput.trim()}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#FF174F',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: sending ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    opacity: sending || !replyInput.trim() ? 0.65 : 1,
                  }}
                >
                  <Send size={14} /> {sending ? 'Sending...' : 'Reply'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 860px) {
          .aw-client-chat-grid {
            grid-template-columns: 1fr !important;
          }
          .aw-chat-back-mobile {
            display: inline-flex !important;
            align-items: center;
            gap: 5px;
          }
        }
      `}</style>
    </div>
  );
}
