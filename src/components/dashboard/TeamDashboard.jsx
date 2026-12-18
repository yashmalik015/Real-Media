import { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutDashboard, Users, Inbox, FolderKanban, Receipt, Package,
  Briefcase, GraduationCap, BookOpen, MessageSquare, MessagesSquare, Image as ImageIcon,
  Settings, ArrowLeft, Menu, X, Send, Paperclip, ShieldCheck, Plus, Layers,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { api, getToken, mediaUrl } from '../../api.js';
import { LOGO_URL } from '../../data/siteData.js';
import { DashboardOverview } from './pages/DashboardOverview.jsx';
import { ClientsManager } from './pages/ClientsManager.jsx';
import { ClientMessagesManager } from './pages/ClientMessagesManager.jsx';
import { EnquiriesQuotationsManager } from './pages/EnquiriesQuotationsManager.jsx';
import { ProjectsManager } from './pages/ProjectsManager.jsx';
import { OrdersPaymentsManager } from './pages/OrdersPaymentsManager.jsx';
import { ProductsManager } from './pages/ProductsManager.jsx';
import { SoftwareCatalogueManager } from './pages/SoftwareCatalogueManager.jsx';
import { WorkManager } from './pages/WorkManager.jsx';
import { StudentsManager } from './pages/StudentsManager.jsx';
import { CourseManager } from './pages/CourseManager.jsx';
import { MediaLibrary } from './pages/MediaLibrary.jsx';
import { TestimonialManager } from './pages/TestimonialManager.jsx';
import { SettingsPanel } from './pages/SettingsPanel.jsx';
import { WorkspaceRegistryManager } from './pages/WorkspaceRegistryManager.jsx';

const MENU_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'client-messages', label: 'Client Messages', icon: MessagesSquare },
  { id: 'software-catalogue', label: 'Software Catalogue', icon: Layers },
  { id: 'creative-workspace', label: 'Creative Workspace', icon: Package },
  { id: 'clients', label: 'Clients CRM', icon: Users },
  { id: 'enquiries', label: 'Enquiries & Quotes', icon: Inbox },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'orders', label: 'Orders & Payments', icon: Receipt },
  { id: 'products', label: 'Products CMS', icon: Package },
  { id: 'work', label: 'Work / Portfolio', icon: Briefcase },
  { id: 'students', label: 'Students', icon: GraduationCap },
  { id: 'academy', label: 'Academy Courses', icon: BookOpen },
  { id: 'chat', label: 'Team Chat', icon: MessageSquare },
  { id: 'media', label: 'Media & Reviews', icon: ImageIcon },
  { id: 'settings', label: 'Settings & RBAC', icon: Settings },
];

export function TeamDashboard({
  user,
  onBack,
  showToast,
  onPortfolioChanged,
  onProductsChanged,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedChatClientId, setSelectedChatClientId] = useState('');
  const [clientChatUnread, setClientChatUnread] = useState(0);

  const [orders, setOrders] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [products, setProducts] = useState([]);
  const [courses, setCourses] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [settings, setSettings] = useState({});

  // Team Chat state
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const chatFileRef = useRef(null);

  // Assignment creation drawer inside Academy tab
  const [assignments, setAssignments] = useState([]);
  const [asgCourseId, setAsgCourseId] = useState('');
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');

  const loadAll = useCallback(async () => {
    const [projRes, workRes, prodRes, courseRes, testRes, setRes, chatRes, asgRes, unreadChatRes] = await Promise.all([
      api.getProjects().catch(() => ({ projects: [] })),
      api.getWork().catch(() => []),
      api.getProductsByDivision('', true).catch(() => ({ products: [] })),
      api.getAllCourses().catch(() => api.getCourses().catch(() => ({ courses: [] }))),
      api.getTestimonials().catch(() => ({ testimonials: [] })),
      api.getSettings().catch(() => ({ settings: {} })),
      api.getTeamChatMessages().catch(() => ({ messages: [] })),
      api.getAssignments().catch(() => ({ assignments: [] })),
      api.getClientChatUnreadCount().catch(() => ({ unreadCount: 0 })),
    ]);

    setOrders(projRes?.projects || []);
    setPortfolio(Array.isArray(workRes) ? workRes : workRes?.portfolio || []);
    const prodList = Array.isArray(prodRes) ? prodRes : prodRes?.products || [];
    setProducts(prodList);
    const crs = Array.isArray(courseRes) ? courseRes : courseRes?.courses || [];
    setCourses(crs);
    if (!asgCourseId && crs.length > 0) setAsgCourseId(crs[0].id);
    setTestimonials(testRes?.testimonials || []);
    setSettings(setRes?.settings || {});
    setChatMessages(chatRes?.messages || []);
    setAssignments(asgRes?.assignments || []);
    setClientChatUnread(Number(unreadChatRes?.unreadCount || 0));
  }, [asgCourseId]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
    }, 0);
    return () => clearTimeout(t);
  }, [loadAll]);

  useEffect(() => {
    const token = getToken();
    const socket = io(window.location.origin, {
      auth: token ? { token } : undefined,
    });
    socket.on('teamChatMessage', (msg) => {
      setChatMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });
    socket.on('clientChatMessage', (msg) => {
      if (msg?.senderRole === 'client') {
        api.getClientChatUnreadCount()
          .then((r) => setClientChatUnread(Number(r?.unreadCount || 0)))
          .catch(() => {});
      }
    });
    socket.on('clientChatRead', (evt) => {
      if (evt?.readerRole === 'team') {
        api.getClientChatUnreadCount()
          .then((r) => setClientChatUnread(Number(r?.unreadCount || 0)))
          .catch(() => {});
      }
    });
    return () => socket.disconnect();
  }, []);

  const handleSendTeamChat = async () => {
    if (!chatInput.trim()) return;
    try {
      await api.sendTeamChatMessage(chatInput.trim());
      setChatInput('');
    } catch (err) {
      if (showToast) showToast(err.message || 'Send failed.');
    }
  };

  const handleUploadTeamFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('files', file);
      await api.uploadTeamChatFiles(fd);
      if (showToast) showToast('File shared to Team Chat.');
    } catch {
      if (showToast) showToast('Upload failed.');
    }
    e.target.value = '';
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!asgCourseId || !asgTitle.trim()) return;
    try {
      await api.createAssignment({
        courseId: asgCourseId,
        title: asgTitle.trim(),
        instructions: asgInstructions.trim(),
      });
      setAsgTitle('');
      setAsgInstructions('');
      if (showToast) showToast('Course assignment published.');
      await loadAll();
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not create assignment.');
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: '100dvh', backgroundColor: '#050507', color: '#FFFFFF' }}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.65)' }}
        />
      )}

      {/* Left Fixed/Drawer SaaS Sidebar */}
      <aside
        className={`aw-admin-sidebar ${sidebarOpen ? 'open' : ''}`}
        style={{
          width: 256,
          flexShrink: 0,
          backgroundColor: '#09090D',
          borderRight: '1px solid rgba(255,255,255,0.08)',
          padding: '20px 14px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 18px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={LOGO_URL} alt="Assets Weber" style={{ width: 28, height: 28, objectFit: 'contain' }} />
              <div>
                <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '1.15rem', letterSpacing: '0.14em' }}>ASSETS WEBER</div>
                <div style={{ fontFamily: 'monospace', fontSize: '0.6rem', color: '#FF174F' }}>UNIFIED ADMIN OS</div>
              </div>
            </div>
            <button type="button" className="aw-admin-mobile-close" onClick={() => setSidebarOpen(false)} style={{ display: 'none', background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 14 }}>
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 7,
                    border: active ? '1px solid rgba(255,23,79,0.4)' : '1px solid transparent',
                    background: active ? 'rgba(255,23,79,0.14)' : 'transparent',
                    color: active ? '#FFFFFF' : '#92929B',
                    fontSize: '0.84rem',
                    fontWeight: active ? 600 : 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={16} color={active ? '#FF174F' : '#92929B'} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.id === 'client-messages' && clientChatUnread > 0 && (
                    <span
                      data-testid="admin-chat-unread-badge"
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
                      }}
                    >
                      {clientChatUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px 12px', fontSize: '0.78rem', color: '#92929B' }}>
            <ShieldCheck size={14} color="#34D399" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'Admin'} ({user?.adminRole || 'Admin'})
            </span>
          </div>
          <button
            type="button"
            onClick={onBack}
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '9px 12px',
              borderRadius: 7,
              border: '1px solid rgba(255,255,255,0.12)',
              background: '#111116',
              color: '#fff',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={14} /> Exit to Website
          </button>
        </div>
      </aside>

      {/* Main Content Panel */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            padding: '14px 24px',
            borderBottom: '1px solid rgba(255,255,255,0.07)',
            background: '#08080C',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="aw-admin-menu-btn"
              onClick={() => setSidebarOpen(true)}
              style={{ display: 'none', background: '#111116', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6, color: '#fff', padding: 7, cursor: 'pointer' }}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <span style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: '#92929B', letterSpacing: '0.1em' }}>
              ADMIN // {MENU_ITEMS.find((m) => m.id === activeTab)?.label.toUpperCase()}
            </span>
          </div>
          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#34D399' }}>
            MONGODB CONNECTED
          </div>
        </header>

        <main style={{ padding: 'clamp(18px, 3vw, 32px)', maxWidth: 1360, width: '100%' }}>
          {activeTab === 'overview' && (
            <DashboardOverview showToast={showToast} onSwitchTab={setActiveTab} />
          )}

          {activeTab === 'client-messages' && (
            <ClientMessagesManager
              initialClientId={selectedChatClientId}
              showToast={showToast}
              onUnreadTotalChange={setClientChatUnread}
            />
          )}

          {activeTab === 'software-catalogue' && (
            <SoftwareCatalogueManager
              showToast={showToast}
              onProductsChanged={onProductsChanged}
              onConvertToProject={loadAll}
            />
          )}

          {activeTab === 'creative-workspace' && (
            <WorkspaceRegistryManager showToast={showToast} />
          )}

          {activeTab === 'clients' && (
            <ClientsManager
              showToast={showToast}
              onOpenClientChat={(clientId) => {
                setSelectedChatClientId(clientId);
                setActiveTab('client-messages');
              }}
            />
          )}

          {activeTab === 'enquiries' && (
            <EnquiriesQuotationsManager showToast={showToast} onRefreshAll={loadAll} />
          )}

          {activeTab === 'projects' && (
            <ProjectsManager orders={orders} onLoad={loadAll} showToast={showToast} />
          )}

          {activeTab === 'orders' && (
            <OrdersPaymentsManager orders={orders} showToast={showToast} />
          )}

          {activeTab === 'products' && (
            <ProductsManager
              products={products}
              onLoad={loadAll}
              showToast={showToast}
              onProductsChanged={onProductsChanged}
            />
          )}

          {activeTab === 'work' && (
            <WorkManager
              portfolio={portfolio}
              onLoad={loadAll}
              showToast={showToast}
              onPortfolioChanged={onPortfolioChanged}
            />
          )}

          {activeTab === 'students' && (
            <StudentsManager courses={courses} showToast={showToast} />
          )}

          {activeTab === 'academy' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
              <CourseManager courses={courses} onLoad={loadAll} showToast={showToast} />

              {/* Academy Assignments Manager */}
              <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
                <h3 style={{ margin: '0 0 12px', color: '#fff', fontSize: '1.2rem' }}>
                  Course Assignments &amp; Student Submissions ({assignments.length})
                </h3>
                <form onSubmit={handleCreateAssignment} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 18 }}>
                  <select value={asgCourseId} onChange={(e) => setAsgCourseId(e.target.value)} style={{ padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }}>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                  <input value={asgTitle} onChange={(e) => setAsgTitle(e.target.value)} placeholder="Assignment title" style={{ padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }} />
                  <input value={asgInstructions} onChange={(e) => setAsgInstructions(e.target.value)} placeholder="Practical instructions..." style={{ padding: 9, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff' }} />
                  <button type="submit" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '9px 14px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                    <Plus size={14} /> Add Assignment
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {assignments.map((a) => (
                    <div key={a.id} style={{ padding: 14, borderRadius: 8, background: '#07070A', border: '1px solid rgba(255,255,255,0.07)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <strong style={{ color: '#fff' }}>{a.title}</strong>
                        <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#92929B' }}>
                          {(a.submissions || []).length} submissions
                        </span>
                      </div>
                      {(a.submissions || []).map((sub, i) => (
                        <div key={i} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingTop: 6, fontSize: '0.82rem', color: '#D4D4DC' }}>
                          <span>{sub.studentName} ({sub.studentEmail}) — <a href={sub.submissionUrl} target="_blank" rel="noreferrer" style={{ color: '#FF174F' }}>{sub.submissionUrl}</a></span>
                          {sub.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await api.reviewAssignment(a.id, sub.studentId, { status: 'approved', feedback: 'Approved by instructor' });
                                if (showToast) showToast('Submission approved.');
                                loadAll();
                              }}
                              style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid rgba(52,211,153,0.4)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '0.74rem', cursor: 'pointer' }}
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div style={{ padding: 22, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              <h3 style={{ margin: '0 0 14px', color: '#fff' }}>Internal Engineering &amp; Team Chat</h3>
              <div style={{ height: 380, overflowY: 'auto', padding: 14, borderRadius: 8, background: '#060608', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                {chatMessages.map((m) => (
                  <div key={m.id} style={{ padding: '10px 14px', borderRadius: 8, background: '#111116', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ fontSize: '0.72rem', color: '#FF174F', marginBottom: 4 }}>{m.senderName || 'Team'}</div>
                    <div style={{ color: '#fff', fontSize: '0.9rem' }}>{m.text}</div>
                    {m.fileUrl && <a href={mediaUrl(m.fileUrl)} target="_blank" rel="noreferrer" style={{ fontSize: '0.78rem', color: '#34D399' }}>Attachment</a>}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="file" ref={chatFileRef} style={{ display: 'none' }} onChange={handleUploadTeamFile} />
                <button type="button" onClick={() => chatFileRef.current?.click()} style={{ padding: '10px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', cursor: 'pointer' }}>
                  <Paperclip size={15} />
                </button>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendTeamChat()}
                  placeholder="Broadcast message to engineering team..."
                  style={{ flex: 1, padding: '10px 14px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff' }}
                />
                <button type="button" onClick={handleSendTeamChat} style={{ padding: '10px 18px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Send size={14} /> Send
                </button>
              </div>
            </div>
          )}

          {activeTab === 'media' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
              <MediaLibrary portfolio={portfolio} orders={orders} courses={courses} showToast={showToast} />
              <TestimonialManager testimonials={testimonials} onLoad={loadAll} showToast={showToast} />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsPanel settings={settings} onLoad={loadAll} showToast={showToast} />
          )}
        </main>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .aw-admin-sidebar {
            position: fixed;
            left: -270px;
            top: 0;
            bottom: 0;
            z-index: 100;
            transition: left 0.25s ease;
          }
          .aw-admin-sidebar.open {
            left: 0;
          }
          .aw-admin-mobile-close,
          .aw-admin-menu-btn {
            display: inline-grid !important;
            place-items: center;
          }
        }
      `}</style>
    </div>
  );
}
