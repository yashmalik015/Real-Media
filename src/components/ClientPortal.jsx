import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, FolderGit2, FileSpreadsheet, MessageSquare, Bell,
  Receipt, CreditCard, Download, CheckCircle2, XCircle, Send, Paperclip,
  Mic, Square, Sparkles, ArrowRight, ExternalLink, Upload, ShieldCheck,
  Clock, Layers, User, ShoppingBag,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { api, getToken, mediaUrl } from '../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from './aw/AWPrimitives.jsx';
import { formatInrFromPaise } from '../../shared/pricingCalculator.js';
import { loadRazorpaySdk } from '../utils/commerceHelpers.js';

export function ClientPortal({
  user,
  onBackToStudent,
  showToast,
  onStartCustomProject,
}) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  const [projects, setProjects] = useState([]);
  const [productOrders, setProductOrders] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  const [projectFilter, setProjectFilter] = useState('all');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [respondingQuoteId, setRespondingQuoteId] = useState(null);
  const [activeInvoice, setActiveInvoice] = useState(null);

  // Review state for completed projects
  const [reviewingProject, setReviewingProject] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Real-time Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const chatBottomRef = useRef(null);
  const chatFileRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const activeTabRef = useRef(activeTab);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // Profile avatar
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const notify = useCallback((msg) => {
    if (showToast) showToast(msg);
  }, [showToast]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [projRes, poRes, enqRes, quoteRes, invRes, notifRes, testRes] = await Promise.all([
        api.getProjects().catch(() => ({ projects: [] })),
        api.getProductOrders({ scope: 'mine' }).catch(() => ({ orders: [] })),
        api.getEnquiries().catch(() => []),
        api.getQuotations().catch(() => ({ quotations: [] })),
        api.getInvoices().catch(() => ({ invoices: [] })),
        api.getNotifications().catch(() => ({ notifications: [] })),
        api.getMyTestimonials().catch(() => ({ testimonials: [] })),
      ]);
      setProjects(projRes?.projects || []);
      setProductOrders(poRes?.orders || []);
      setEnquiries(Array.isArray(enqRes) ? enqRes : enqRes?.enquiries || []);
      setQuotations(quoteRes?.quotations || []);
      setInvoices(invRes?.invoices || []);
      setNotifications(notifRes?.notifications || []);
      setTestimonials(testRes?.testimonials || []);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadChat = useCallback(async ({ markRead = false } = {}) => {
    try {
      const res = await api.getClientChat('', { markRead });
      setChatMessages(res?.messages || []);
      setUnreadChatCount(Number(res?.unreadCount || 0));
    } catch {
      // ignore initial chat error
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
      loadChat({ markRead: activeTabRef.current === 'chat' });
    }, 0);
    return () => clearTimeout(t);
  }, [loadAll, loadChat]);

  useEffect(() => {
    if (!user?.id) return undefined;
    const token = getToken();
    const socket = io(window.location.origin, {
      auth: token ? { token } : undefined,
    });
    socket.on('clientChatMessage', (msg) => {
      if (!msg || msg.userId !== user.id) return;
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      if (msg.senderRole !== 'client') {
        if (activeTabRef.current === 'chat') {
          api.markClientChatRead().catch(() => {});
          setUnreadChatCount(0);
        } else {
          setUnreadChatCount((c) => c + 1);
        }
      }
    });
    socket.on('clientChatRead', (evt) => {
      if (evt?.userId === user.id && evt.readerRole !== 'team') {
        setUnreadChatCount(0);
      }
    });
    return () => socket.disconnect();
  }, [user?.id]);

  useEffect(() => {
    if (activeTab === 'chat') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      const t = setTimeout(() => {
        api.markClientChatRead()
          .then((r) => setUnreadChatCount(Number(r?.unreadCount || 0)))
          .catch(() => {});
      }, 0);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [chatMessages.length, activeTab]);

  const loadRazorpay = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePayment = async (order) => {
    setProcessingPayment(true);
    try {
      const isLoaded = await loadRazorpay();
      if (!isLoaded) throw new Error('Razorpay checkout SDK failed to load');

      const { id: order_id, amount, currency } = await api.createPaymentOrder({
        projectId: order.id,
        amount: order.totalAmount,
      });

      const keyRes = await api.getPaymentKey().catch(() => ({ key: null }));
      const rzpKey = keyRes?.key || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
      if (!rzpKey) throw new Error('Payment gateway key is not configured on the server.');

      const options = {
        key: rzpKey,
        amount: amount.toString(),
        currency: currency || 'INR',
        name: 'Assets Weber',
        description: order.title,
        order_id,
        handler: async (response) => {
          try {
            await api.verifyPayment({
              projectId: order.id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              amount: order.totalAmount,
            });
            notify('Payment verified and invoice generated!');
            await loadAll();
          } catch (err) {
            notify(err.message || 'Server payment verification failed.');
          }
        },
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#FF174F' },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.on('payment.failed', () => notify('Payment failed or cancelled.'));
      paymentObject.open();
    } catch (e) {
      notify(e.message || 'Payment initiation failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleQuoteDecision = async (quoteId, decision) => {
    setRespondingQuoteId(quoteId);
    try {
      await api.respondToQuotation(quoteId, decision);
      notify(decision === 'approved' ? 'Quotation approved!' : 'Revision request sent.');
      await loadAll();
    } catch (err) {
      notify(err.message || 'Could not update quotation status.');
    } finally {
      setRespondingQuoteId(null);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    setSendingMsg(true);
    try {
      const res = await api.sendClientChatMessage({ text: chatInput.trim() });
      if (res?.message) {
        setChatMessages((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      }
      setChatInput('');
    } catch {
      notify('Could not send message.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('text', `Attachment: ${file.name}`);
      const res = await api.uploadClientChatFile(fd);
      if (res?.message) setChatMessages((prev) => [...prev, res.message]);
      notify('Attachment uploaded.');
    } catch {
      notify('Attachment upload failed.');
    }
    e.target.value = '';
  };

  const handleToggleVoice = async () => {
    if (isRecording) {
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      clearInterval(recordingTimerRef.current);
      setIsRecording(false);
      setRecordingTime(0);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];
        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        mediaRecorder.onstop = async () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const fd = new FormData();
          fd.append('file', blob, 'voicemessage.webm');
          fd.append('text', `Voice note (${recordingTime}s)`);
          fd.append('isVoice', 'true');
          fd.append('voiceDuration', String(recordingTime));
          try {
            const res = await api.uploadClientChatFile(fd);
            if (res?.message) setChatMessages((prev) => [...prev, res.message]);
          } catch {
            notify('Voice upload failed.');
          }
          stream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorder.start();
        setIsRecording(true);
        setRecordingTime(0);
        recordingTimerRef.current = setInterval(() => setRecordingTime((t) => t + 1), 1000);
      } catch {
        notify('Microphone permission unavailable.');
      }
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      await api.updateUserAvatar(fd);
      notify('Avatar updated.');
    } catch (err) {
      notify(err.message || 'Avatar upload failed.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewText.trim() || !reviewingProject) return;
    setSubmittingReview(true);
    try {
      const { testimonial } = await api.submitTestimonial({
        projectTitle: reviewingProject.title || '',
        name: user?.name || 'Client',
        biz: '',
        quote: reviewText.trim(),
        result: String(reviewRating),
        tag: reviewingProject.division || reviewingProject.service || 'Technology',
      });
      if (testimonial) setTestimonials((prev) => [...prev, testimonial]);
      notify('Review submitted!');
      setReviewingProject(null);
      setReviewText('');
    } catch (err) {
      notify(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSwitchToStudent = async () => {
    try {
      await api.switchMode('learner');
    } catch {
      // ignore mode switch error
    }
    if (onBackToStudent) onBackToStudent();
  };

  const filteredProjects = projects.filter((p) => {
    if (projectFilter === 'active') return p.status !== 'Completed' && p.status !== 'Cancelled';
    if (projectFilter === 'completed') return p.status === 'Completed' || p.projectState === 'finished';
    if (projectFilter === 'awaiting_payment') return p.paymentStatus !== 'paid' && Number(p.totalAmount) > 0;
    return true;
  });

  const totalPaid = invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  const pendingQuotes = quotations.filter((q) => q.status === 'sent' || q.status === 'draft').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const DELIVERABLES = projects.filter((p) => p.deliveryLink || (p.files && p.files.length > 0));

  const handleRetryProductOrder = async (ord) => {
    setProcessingPayment(true);
    try {
      const sdkLoaded = await loadRazorpaySdk();
      if (!sdkLoaded) throw new Error('Razorpay checkout SDK failed to load.');
      const res = await api.createCheckoutOrder({
        retryOrderId: ord.id,
        items: ord.items.map((it) => ({ productId: it.productId, packageId: it.packageId, requirements: it.requirements || '' })),
        customer: ord.customer,
        requirements: ord.requirements || '',
      });
      const rzp = new window.Razorpay({
        key: res.razorpayOrder.keyId,
        amount: String(res.razorpayOrder.amount),
        currency: 'INR',
        name: 'Assets Weber',
        description: `${ord.orderCode}`,
        order_id: res.razorpayOrder.id,
        prefill: { name: ord.customer?.name || user?.name, email: ord.customer?.email || user?.email, contact: ord.customer?.phone },
        theme: { color: '#FF174F' },
        handler: async (resp) => {
          try {
            await api.verifyCheckoutPayment({
              orderId: res.order.id,
              orderToken: res.accessToken,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            notify(`Payment verified for ${ord.orderCode}!`);
            await loadAll();
          } catch (vErr) {
            notify(vErr.message || 'Verification failed.');
          } finally {
            setProcessingPayment(false);
          }
        },
        modal: { ondismiss: () => setProcessingPayment(false) },
      });
      rzp.on('payment.failed', () => {
        notify('Payment declined or cancelled.');
        setProcessingPayment(false);
      });
      rzp.open();
    } catch (err) {
      notify(err.message || 'Retry failed.');
      setProcessingPayment(false);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'purchases', label: `Purchases (${productOrders.length})`, icon: ShoppingBag },
    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Layers },
    { id: 'quotations', label: `Quotations (${quotations.length})`, icon: FileSpreadsheet },
    { id: 'projects', label: `Projects & Orders (${projects.length})`, icon: FolderGit2 },
    { id: 'payments', label: `Payments & Invoices (${invoices.length})`, icon: Receipt },
    { id: 'deliverables', label: `Deliverables (${DELIVERABLES.length})`, icon: Download },
    { id: 'chat', label: `Team Chat${unreadChatCount > 0 ? ` (${unreadChatCount})` : ''}`, icon: MessageSquare },
    { id: 'notifications', label: `Alerts${unreadNotifs ? ` (${unreadNotifs})` : ''}`, icon: Bell },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 'clamp(110px, 13vh, 145px)', paddingBottom: 80 }}>
      <div className="aw-container" style={{ maxWidth: 1240 }}>
        {/* Header Bar */}
        <ArchitecturalCard style={{ padding: '22px 26px', marginBottom: 22 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  background: '#FF174F',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '1.2rem',
                  display: 'grid',
                  placeItems: 'center',
                  overflow: 'hidden',
                }}
              >
                {user?.avatar ? (
                  <img src={mediaUrl(user.avatar)} alt={user?.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (user?.name || 'C').slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <TechnicalTag tone="red">CLIENT WORKSPACE // ASSETS WEBER</TechnicalTag>
                <h1 style={{ margin: '6px 0 2px', color: '#FFFFFF', fontSize: 'clamp(1.35rem, 2.5vw, 1.9rem)', fontFamily: 'var(--aw-font-display)' }}>
                  WELCOME BACK, {(user?.name || 'CLIENT').toUpperCase()}
                </h1>
                <div style={{ color: '#92929B', fontSize: '0.82rem' }}>{user?.email}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {onStartCustomProject && (
                <MagneticButton variant="primary" onClick={() => onStartCustomProject('software')}>
                  <Sparkles size={15} />
                  <span>NEW PROJECT ENQUIRY</span>
                </MagneticButton>
              )}
              {onBackToStudent && (
                <MagneticButton variant="secondary" onClick={handleSwitchToStudent}>
                  <span>STUDENT PROFILE</span>
                  <ArrowRight size={14} />
                </MagneticButton>
              )}
            </div>
          </div>
        </ArchitecturalCard>

        {/* Tabs Bar */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '9px 14px',
                  borderRadius: 6,
                  border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                  background: active ? 'rgba(255, 23, 79, 0.14)' : '#0B0B10',
                  color: active ? '#FFFFFF' : '#92929B',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} color={active ? '#FF174F' : '#92929B'} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* DASHBOARD OVERVIEW */}
        {activeTab === 'dashboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
              {[
                { label: 'Active Projects', value: projects.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled').length, tone: '#FF174F' },
                { label: 'Submitted Enquiries', value: enquiries.length, tone: '#FFFFFF' },
                { label: 'Open Quotations', value: pendingQuotes, tone: '#34D399' },
                { label: 'Verified Payments', value: `₹${totalPaid.toLocaleString('en-IN')}`, tone: '#34D399' },
              ].map((stat) => (
                <ArchitecturalCard key={stat.label} style={{ padding: 20 }}>
                  <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#92929B', letterSpacing: '0.1em' }}>
                    {stat.label.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '1.85rem', fontWeight: 700, color: stat.tone, marginTop: 8 }}>{stat.value}</div>
                </ArchitecturalCard>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
              <ArchitecturalCard style={{ padding: 22 }}>
                <h3 style={{ margin: '0 0 12px', color: '#fff', fontSize: '1.1rem' }}>Recent Quotations</h3>
                {quotations.slice(0, 3).map((q) => (
                  <div key={q.id} style={{ padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>{q.title}</div>
                      <div style={{ color: '#92929B', fontSize: '0.76rem' }}>{q.quotationCode} • {q.status}</div>
                    </div>
                    <div style={{ color: '#FF174F', fontWeight: 700 }}>₹{Number(q.totalAmount || 0).toLocaleString('en-IN')}</div>
                  </div>
                ))}
                {quotations.length === 0 && <div style={{ color: '#92929B', fontSize: '0.86rem' }}>No quotations issued yet.</div>}
              </ArchitecturalCard>

              <ArchitecturalCard style={{ padding: 22 }}>
                <h3 style={{ margin: '0 0 12px', color: '#fff', fontSize: '1.1rem' }}>Recent Project Updates</h3>
                {projects.slice(0, 3).map((p) => (
                  <div key={p.id} style={{ padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 600, fontSize: '0.9rem' }}>{p.title}</div>
                      <div style={{ color: '#92929B', fontSize: '0.76rem' }}>{p.division || p.service || 'Engineering'}</div>
                    </div>
                    <TechnicalTag tone="red">{p.status}</TechnicalTag>
                  </div>
                ))}
                {projects.length === 0 && <div style={{ color: '#92929B', fontSize: '0.86rem' }}>Submit a custom enquiry to start a project.</div>}
              </ArchitecturalCard>
            </div>
          </div>
        )}

        {/* ENQUIRIES */}
        {activeTab === 'enquiries' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Submitted Custom Enquiries</h2>
              {onStartCustomProject && (
                <MagneticButton variant="primary" onClick={() => onStartCustomProject('software')}>
                  <span>NEW ENQUIRY</span>
                </MagneticButton>
              )}
            </div>
            {enquiries.length > 0 ? (
              enquiries.map((enq) => (
                <ArchitecturalCard key={enq.id} style={{ padding: 20 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                        <TechnicalTag tone="red">{enq.enquiryCode || enq.id}</TechnicalTag>
                        <TechnicalTag>{(enq.division || 'software').toUpperCase()}</TechnicalTag>
                        <TechnicalTag>{enq.projectType}</TechnicalTag>
                      </div>
                      <h3 style={{ margin: '0 0 6px', color: '#fff', fontSize: '1.12rem' }}>{enq.title}</h3>
                      <p style={{ margin: 0, color: '#92929B', fontSize: '0.88rem', lineHeight: 1.55 }}>{enq.description}</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ padding: '5px 12px', borderRadius: 99, background: 'rgba(255,23,79,0.14)', border: '1px solid rgba(255,23,79,0.35)', color: '#fff', fontSize: '0.74rem', fontFamily: 'var(--aw-font-mono)' }}>
                        {enq.status}
                      </span>
                      {enq.budget && <div style={{ color: '#92929B', fontSize: '0.78rem', marginTop: 8 }}>Budget: {enq.budget}</div>}
                    </div>
                  </div>
                </ArchitecturalCard>
              ))
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                You haven&apos;t submitted any Software, Hardware, or Creative project enquiries yet.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* QUOTATIONS */}
        {activeTab === 'quotations' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Tailored Engineering Quotations</h2>
            {quotations.length > 0 ? (
              quotations.map((q) => (
                <ArchitecturalCard key={q.id} style={{ padding: 22 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14, marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                        <TechnicalTag tone="red">{q.quotationCode}</TechnicalTag>
                        <TechnicalTag>{(q.division || 'software').toUpperCase()}</TechnicalTag>
                        <TechnicalTag>{q.status.toUpperCase()}</TechnicalTag>
                      </div>
                      <h3 style={{ margin: '0 0 4px', color: '#fff', fontSize: '1.2rem' }}>{q.title}</h3>
                      {q.timeline && <div style={{ color: '#92929B', fontSize: '0.82rem' }}>Timeline: {q.timeline}</div>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.66rem', color: '#92929B' }}>QUOTED TOTAL</div>
                      <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#FF174F' }}>
                        ₹{Number(q.totalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </div>
                  </div>

                  {Array.isArray(q.lineItems) && q.lineItems.length > 0 && (
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12, marginBottom: 14 }}>
                      {q.lineItems.map((li, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: '#D4D4DC', padding: '4px 0' }}>
                          <span>{li.label || li.name}</span>
                          <span>₹{Number(li.amount || 0).toLocaleString('en-IN')}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {q.notes && <p style={{ color: '#92929B', fontSize: '0.86rem', margin: '0 0 14px' }}>{q.notes}</p>}

                  {(q.status === 'sent' || q.status === 'draft') && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={respondingQuoteId === q.id}
                        onClick={() => handleQuoteDecision(q.id, 'approved')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '9px 18px',
                          borderRadius: 6,
                          border: 'none',
                          background: '#34D399',
                          color: '#050505',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <CheckCircle2 size={15} /> Approve Quotation
                      </button>
                      <button
                        type="button"
                        disabled={respondingQuoteId === q.id}
                        onClick={() => handleQuoteDecision(q.id, 'rejected')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '9px 18px',
                          borderRadius: 6,
                          border: '1px solid rgba(255,255,255,0.16)',
                          background: 'transparent',
                          color: '#fff',
                          cursor: 'pointer',
                        }}
                      >
                        <XCircle size={15} /> Request Revision
                      </button>
                    </div>
                  )}
                </ArchitecturalCard>
              ))
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                No tailored quotations yet. Once our team scopes an enquiry, your quotation will appear here for approval.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* PURCHASES */}
        {activeTab === 'purchases' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Software &amp; Product Purchases</h2>
            {productOrders.length > 0 ? (
              productOrders.map((ord) => {
                const isPaid = ord.paymentStatus === 'paid';
                return (
                  <ArchitecturalCard key={ord.id} style={{ padding: 20 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                          <TechnicalTag tone="red">{ord.orderCode}</TechnicalTag>
                          <TechnicalTag>{ord.orderStatus}</TechnicalTag>
                        </div>
                        <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.05rem' }}>
                          {(ord.items || []).map((i) => `${i.productName} (${i.packageName})`).join(' + ')}
                        </div>
                        <div style={{ color: '#92929B', fontSize: '0.8rem', marginTop: 4 }}>
                          Ordered {new Date(ord.createdAt).toLocaleString('en-IN')}
                          {ord.razorpayPaymentId ? ` • Payment Ref: ${ord.razorpayPaymentId}` : ''}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '1.3rem', fontWeight: 700, color: isPaid ? '#34D399' : '#FBBF24' }}>
                          {formatInrFromPaise(ord.pricingSummary?.totalPaise, { alwaysDecimals: true })}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#92929B' }}>
                          Base {formatInrFromPaise(ord.pricingSummary?.subtotalPaise)} + GST {formatInrFromPaise(ord.pricingSummary?.taxPaise, { alwaysDecimals: true })}
                        </div>
                        {!isPaid && ord.paymentStatus !== 'refunded' && (
                          <button
                            type="button"
                            disabled={processingPayment}
                            onClick={() => handleRetryProductOrder(ord)}
                            style={{
                              marginTop: 8,
                              padding: '7px 14px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#FF174F',
                              color: '#fff',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            Complete Payment
                          </button>
                        )}
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                No software package purchases yet. Explore Software Technology to order with instant Razorpay verification.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* PROJECTS & ORDERS */}
        {activeTab === 'projects' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Projects &amp; Orders</h2>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'active', label: 'In Progress' },
                  { id: 'awaiting_payment', label: 'Awaiting Payment' },
                  { id: 'completed', label: 'Completed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setProjectFilter(f.id)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: 6,
                      border: projectFilter === f.id ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                      background: projectFilter === f.id ? 'rgba(255,23,79,0.14)' : '#0B0B10',
                      color: '#fff',
                      fontSize: '0.76rem',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <ArchitecturalCard style={{ padding: 32, textAlign: 'center', color: '#92929B' }}>Loading projects...</ArchitecturalCard>
            ) : filteredProjects.length > 0 ? (
              filteredProjects.map((order) => {
                const isPaid = order.paymentStatus === 'paid';
                const canPay = Number(order.totalAmount) > 0 && !isPaid;
                const alreadyReviewed = testimonials.some((t) => t.projectTitle === order.title);
                return (
                  <ArchitecturalCard key={order.id} style={{ padding: 22 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 12 }}>
                      <div>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                          <TechnicalTag tone="red">{order.status}</TechnicalTag>
                          <TechnicalTag>{(order.division || order.service || 'Project').toUpperCase()}</TechnicalTag>
                          {isPaid ? (
                            <span style={{ color: '#34D399', fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <ShieldCheck size={13} /> PAID
                            </span>
                          ) : Number(order.totalAmount) > 0 ? (
                            <span style={{ color: '#FBBF24', fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem' }}>
                              PAYMENT DUE: ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                            </span>
                          ) : null}
                        </div>
                        <h3 style={{ margin: '0 0 6px', color: '#FFFFFF', fontSize: '1.18rem' }}>{order.title}</h3>
                        <p style={{ margin: 0, color: '#92929B', fontSize: '0.88rem', lineHeight: 1.55 }}>{order.description}</p>
                      </div>

                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {canPay && (
                          <button
                            type="button"
                            disabled={processingPayment}
                            onClick={() => handlePayment(order)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 7,
                              padding: '10px 18px',
                              borderRadius: 6,
                              border: 'none',
                              background: '#FF174F',
                              color: '#fff',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <CreditCard size={15} /> Pay ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                          </button>
                        )}
                        {order.deliveryLink && (
                          <a
                            href={order.deliveryLink}
                            target="_blank"
                            rel="noreferrer"
                            className="aw-btn-secondary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
                          >
                            Deliverable <ExternalLink size={14} />
                          </a>
                        )}
                        {order.status === 'Completed' && !alreadyReviewed && (
                          <button
                            type="button"
                            onClick={() => setReviewingProject(order)}
                            className="aw-btn-secondary"
                          >
                            Leave Review
                          </button>
                        )}
                      </div>
                    </div>
                  </ArchitecturalCard>
                );
              })
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                No projects match this filter.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* PAYMENTS & INVOICES */}
        {activeTab === 'payments' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Verified Payments &amp; Invoices</h2>
            {invoices.length > 0 ? (
              invoices.map((inv) => (
                <ArchitecturalCard key={inv.id} style={{ padding: 20 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                        <TechnicalTag tone="red">{inv.invoiceNumber}</TechnicalTag>
                        <TechnicalTag>{(inv.status || 'paid').toUpperCase()}</TechnicalTag>
                      </div>
                      <h4 style={{ margin: '0 0 4px', color: '#fff' }}>{inv.title}</h4>
                      <div style={{ color: '#92929B', fontSize: '0.8rem' }}>
                        Razorpay Ref: {inv.paymentId || '—'} • {new Date(inv.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#34D399' }}>
                        ₹{Number(inv.amount || 0).toLocaleString('en-IN')}
                      </div>
                      <button type="button" onClick={() => setActiveInvoice(inv)} className="aw-btn-secondary">
                        View Invoice
                      </button>
                    </div>
                  </div>
                </ArchitecturalCard>
              ))
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                No verified invoices recorded yet. Invoices appear automatically after server-side Razorpay verification.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* DELIVERABLES */}
        {activeTab === 'deliverables' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Project Deliverables &amp; Files</h2>
            {DELIVERABLES.length > 0 ? (
              DELIVERABLES.map((p) => (
                <ArchitecturalCard key={p.id} style={{ padding: 20 }}>
                  <h4 style={{ margin: '0 0 8px', color: '#fff' }}>{p.title}</h4>
                  {p.deliveryLink && (
                    <a
                      href={p.deliveryLink}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#FF174F', textDecoration: 'none', marginBottom: 10 }}
                    >
                      Open Final Deliverable Link <ExternalLink size={14} />
                    </a>
                  )}
                  {Array.isArray(p.files) && p.files.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {p.files.map((f, i) => (
                        <a
                          key={i}
                          href={mediaUrl(f.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="aw-btn-secondary"
                          style={{ fontSize: '0.78rem', textDecoration: 'none' }}
                        >
                          {f.name || `File ${i + 1}`}
                        </a>
                      ))}
                    </div>
                  )}
                </ArchitecturalCard>
              ))
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>
                Deliverables and final build links will appear here once uploaded by your Assets Weber engineering team.
              </ArchitecturalCard>
            )}
          </div>
        )}

        {/* TEAM CHAT */}
        {activeTab === 'chat' && (
          <ArchitecturalCard style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', color: '#fff', fontSize: '1.2rem' }}>Direct Team Communication</h2>
            <div style={{ height: 360, overflowY: 'auto', padding: 14, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {chatMessages.map((m) => {
                const mine = m.senderRole === 'client' || m.senderId === user?.id;
                const timeLabel = m.createdAt
                  ? new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                  : '';
                return (
                  <div
                    key={m.id}
                    style={{
                      alignSelf: mine ? 'flex-end' : 'flex-start',
                      maxWidth: '78%',
                      padding: '10px 14px',
                      borderRadius: 8,
                      background: mine ? 'rgba(255,23,79,0.16)' : '#13131A',
                      border: mine ? '1px solid rgba(255,23,79,0.35)' : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: '0.72rem', color: mine ? '#FF7096' : '#34D399', marginBottom: 4 }}>
                      <span>{m.senderName || (mine ? 'You' : 'Assets Weber')}</span>
                      {timeLabel && <span style={{ color: '#787886', fontSize: '0.66rem' }}>{timeLabel}</span>}
                    </div>
                    {m.text && <div style={{ color: '#fff', fontSize: '0.9rem', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{m.text}</div>}
                    {m.fileUrl && (
                      <div style={{ marginTop: 8 }}>
                        {m.fileType === 'image' ? (
                          <a href={mediaUrl(m.fileUrl)} target="_blank" rel="noreferrer">
                            <img src={mediaUrl(m.fileUrl)} alt={m.fileName || 'Attachment'} style={{ maxWidth: 240, maxHeight: 160, borderRadius: 6 }} />
                          </a>
                        ) : m.fileType === 'audio' || m.isVoice ? (
                          <audio controls src={mediaUrl(m.audioUrl || m.fileUrl)} style={{ maxWidth: '100%' }} />
                        ) : (
                          <a href={mediaUrl(m.fileUrl)} target="_blank" rel="noreferrer" style={{ color: '#34D399', fontSize: '0.8rem' }}>
                            📎 {m.fileName || 'Download File'}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {chatMessages.length === 0 && <div style={{ color: '#92929B', textAlign: 'center', marginTop: 40 }}>Start a conversation with our engineering team.</div>}
              <div ref={chatBottomRef} />
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="file" ref={chatFileRef} style={{ display: 'none' }} onChange={handleUploadAttachment} />
              <button
                type="button"
                onClick={() => chatFileRef.current?.click()}
                className="aw-btn-secondary"
                aria-label="Attach file"
              >
                <Paperclip size={15} />
              </button>
              <button
                type="button"
                onClick={handleToggleVoice}
                className="aw-btn-secondary"
                aria-label="Toggle voice recording"
                style={{ color: isRecording ? '#FF174F' : '#fff' }}
              >
                {isRecording ? <Square size={15} /> : <Mic size={15} />}
              </button>
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Write a message to your Assets Weber engineering team..."
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: '#08080B',
                  color: '#fff',
                }}
              />
              <button
                type="button"
                disabled={sendingMsg}
                onClick={handleSendMessage}
                style={{
                  padding: '10px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#FF174F',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Send size={14} /> Send
              </button>
            </div>
          </ArchitecturalCard>
        )}

        {/* NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, color: '#fff', fontSize: '1.3rem' }}>Notifications</h2>
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    await api.markNotificationsRead();
                    loadAll();
                  }}
                  className="aw-btn-secondary"
                >
                  Mark All Read
                </button>
              )}
            </div>
            {notifications.length > 0 ? (
              notifications.map((n) => (
                <ArchitecturalCard key={n.id} style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <div style={{ color: '#fff', fontWeight: 600 }}>{n.title}</div>
                      <div style={{ color: '#92929B', fontSize: '0.86rem', marginTop: 4 }}>{n.body}</div>
                    </div>
                    <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
                      <Clock size={11} style={{ display: 'inline' }} /> {new Date(n.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                </ArchitecturalCard>
              ))
            ) : (
              <ArchitecturalCard style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>All caught up—no alerts.</ArchitecturalCard>
            )}
          </div>
        )}

        {/* PROFILE */}
        {activeTab === 'profile' && (
          <ArchitecturalCard style={{ padding: 26 }}>
            <h2 style={{ margin: '0 0 14px', color: '#fff', fontSize: '1.3rem' }}>Client Account &amp; Avatar</h2>
            <p style={{ color: '#92929B', fontSize: '0.9rem', marginBottom: 18 }}>
              Signed in as <strong style={{ color: '#fff' }}>{user?.name}</strong> ({user?.email}).
            </p>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 18px',
                borderRadius: 6,
                border: '1px solid rgba(255,23,79,0.4)',
                background: 'rgba(255,23,79,0.1)',
                color: '#fff',
                cursor: 'pointer',
                fontSize: '0.84rem',
              }}
            >
              <Upload size={15} /> {uploadingAvatar ? 'Uploading...' : 'Update Profile Avatar'}
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} />
            </label>
          </ArchitecturalCard>
        )}
      </div>

      {/* Invoice Modal */}
      {activeInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.88)', display: 'grid', placeItems: 'center', padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) setActiveInvoice(null); }}
        >
          <ArchitecturalCard style={{ width: '100%', maxWidth: 540, padding: 28 }}>
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', marginBottom: 8 }}>
              ASSETS WEBER // VERIFIED INVOICE
            </div>
            <h3 style={{ margin: '0 0 16px', color: '#fff', fontSize: '1.4rem' }}>{activeInvoice.invoiceNumber}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.9rem', color: '#D4D4DC', marginBottom: 20 }}>
              <div><strong>Client:</strong> {activeInvoice.clientName || user?.name} ({activeInvoice.clientEmail || user?.email})</div>
              <div><strong>Item / Project:</strong> {activeInvoice.title}</div>
              <div><strong>Amount Paid:</strong> ₹{Number(activeInvoice.amount || 0).toLocaleString('en-IN')} ({activeInvoice.currency || 'INR'})</div>
              <div><strong>Razorpay Payment ID:</strong> {activeInvoice.paymentId}</div>
              <div><strong>Date:</strong> {new Date(activeInvoice.createdAt).toLocaleString('en-IN')}</div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" onClick={() => window.print()} style={{ padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                Print Receipt
              </button>
              <button type="button" onClick={() => setActiveInvoice(null)} className="aw-btn-secondary">
                Close
              </button>
            </div>
          </ArchitecturalCard>
        </div>
      )}

      {/* Review Modal */}
      {reviewingProject && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.88)', display: 'grid', placeItems: 'center', padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) setReviewingProject(null); }}
        >
          <ArchitecturalCard style={{ width: '100%', maxWidth: 520, padding: 26 }}>
            <h3 style={{ margin: '0 0 12px', color: '#fff' }}>Review: {reviewingProject.title}</h3>
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 6,
                    border: reviewRating >= n ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.12)',
                    background: reviewRating >= n ? 'rgba(255,23,79,0.2)' : '#0B0B10',
                    color: '#fff',
                    cursor: 'pointer',
                  }}
                >
                  {n}★
                </button>
              ))}
            </div>
            <textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              placeholder="Share feedback about working with Assets Weber..."
              style={{ width: '100%', padding: 12, borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#08080B', color: '#fff', marginBottom: 16, boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                type="button"
                disabled={submittingReview}
                onClick={handleSubmitReview}
                style={{ padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
              <button type="button" onClick={() => setReviewingProject(null)} className="aw-btn-secondary">Cancel</button>
            </div>
          </ArchitecturalCard>
        </div>
      )}
    </div>
  );
}
