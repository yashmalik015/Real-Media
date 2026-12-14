import { useEffect, useState } from 'react';
import {
  Users, GraduationCap, FolderKanban, CheckCircle2, Inbox, Package,
  IndianRupee, Clock, Layers, BookOpen, UserCheck, Award, RefreshCw,
} from 'lucide-react';
import { api } from '../../../api.js';

export function DashboardOverview({ showToast, onSwitchTab }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOverview();
      setOverview(res?.overview || res);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load overview metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const kpis = overview?.kpis || {};
  const charts = overview?.charts || {};

  const CARDS = [
    { label: 'Total Clients', value: kpis.totalClients ?? 0, icon: Users, tab: 'clients', tone: '#FFFFFF' },
    { label: 'Total Students', value: kpis.totalStudents ?? 0, icon: GraduationCap, tab: 'students', tone: '#FFFFFF' },
    { label: 'Active Projects', value: kpis.activeProjects ?? 0, icon: FolderKanban, tab: 'projects', tone: '#FF174F' },
    { label: 'Completed Projects', value: kpis.completedProjects ?? 0, icon: CheckCircle2, tab: 'projects', tone: '#34D399' },
    { label: 'Pending Enquiries', value: kpis.pendingEnquiries ?? 0, icon: Inbox, tab: 'enquiries', tone: '#FBBF24' },
    { label: 'Active Orders', value: kpis.activeOrders ?? 0, icon: Layers, tab: 'orders', tone: '#FFFFFF' },
    { label: 'Verified Revenue', value: `₹${Number(kpis.revenue || 0).toLocaleString('en-IN')}`, icon: IndianRupee, tab: 'orders', tone: '#34D399' },
    { label: 'Pending Payments', value: `₹${Number(kpis.pendingPayments || 0).toLocaleString('en-IN')}`, icon: Clock, tab: 'orders', tone: '#FBBF24' },
    { label: 'Published Products', value: kpis.publishedProducts ?? 0, icon: Package, tab: 'products', tone: '#FF174F' },
    { label: 'Total Courses', value: kpis.totalCourses ?? 0, icon: BookOpen, tab: 'academy', tone: '#FFFFFF' },
    { label: 'Course Enrolments', value: kpis.courseEnrolments ?? 0, icon: UserCheck, tab: 'students', tone: '#FFFFFF' },
    { label: 'Completed Courses', value: kpis.completedCourses ?? 0, icon: Award, tab: 'students', tone: '#34D399' },
  ];

  const divisionRows = Object.entries(charts.enquiriesByDivision || { software: 0, hardware: 0, creative: 0 });
  const maxDiv = Math.max(1, ...divisionRows.map(([, v]) => Number(v || 0)));

  const statusRows = Object.entries(charts.projectStatusCounts || {});
  const maxStatus = Math.max(1, ...statusRows.map(([, v]) => Number(v || 0)));

  const revSeries = Array.isArray(charts.monthlyRevenue) ? charts.monthlyRevenue : [];
  const maxRev = Math.max(1, ...revSeries.map((r) => Number(r.amount || 0)));

  const cardBox = {
    padding: 18,
    borderRadius: 10,
    background: 'rgba(13, 13, 18, 0.92)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.16em' }}>
            OPERATIONS // LIVE DATABASE TELEMETRY
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.06em', color: '#fff' }}>
            ADMIN OVERVIEW
          </h2>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '9px 16px',
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#111116',
            color: '#fff',
            cursor: 'pointer',
            fontSize: '0.82rem',
          }}
        >
          <RefreshCw size={14} /> {loading ? 'Refreshing...' : 'Refresh Metrics'}
        </button>
      </div>

      {/* 12 Live KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
        {CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onSwitchTab && onSwitchTab(card.tab)}
              style={{
                ...cardBox,
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <span style={{ fontSize: '0.72rem', fontFamily: 'monospace', color: '#92929B', letterSpacing: '0.06em' }}>
                  {card.label.toUpperCase()}
                </span>
                <Icon size={16} color="#FF174F" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: card.tone }}>{card.value}</div>
            </button>
          );
        })}
      </div>

      {/* Real DB Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 18 }}>
        {/* Monthly Revenue Chart */}
        <div style={cardBox}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', marginBottom: 6 }}>
            VERIFIED REVENUE TIMELINE
          </div>
          <h3 style={{ margin: '0 0 16px', color: '#fff', fontSize: '1.05rem' }}>Monthly Paid Invoices</h3>
          {revSeries.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 12 }}>
              {revSeries.map((pt) => {
                const h = Math.max(8, Math.round((Number(pt.amount || 0) / maxRev) * 120));
                return (
                  <div key={pt.month} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.65rem', color: '#92929B', fontFamily: 'monospace' }}>
                      ₹{Number(pt.amount || 0).toLocaleString('en-IN')}
                    </span>
                    <div style={{ width: '100%', maxWidth: 36, height: h, borderRadius: '5px 5px 0 0', background: 'linear-gradient(180deg, #FF174F, rgba(255,23,79,0.28))' }} />
                    <span style={{ fontSize: '0.66rem', color: '#D4D4DC', fontFamily: 'monospace' }}>{pt.month}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ height: 140, display: 'grid', placeItems: 'center', color: '#92929B', fontSize: '0.84rem' }}>
              No paid invoices recorded in database yet.
            </div>
          )}
        </div>

        {/* Enquiries by Division */}
        <div style={cardBox}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', marginBottom: 6 }}>
            ENQUIRY ENGINE MIX
          </div>
          <h3 style={{ margin: '0 0 16px', color: '#fff', fontSize: '1.05rem' }}>Enquiries by Division</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {divisionRows.map(([div, count]) => {
              const pct = Math.round((Number(count || 0) / maxDiv) * 100);
              return (
                <div key={div}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#D4D4DC', marginBottom: 6 }}>
                    <span style={{ textTransform: 'capitalize' }}>{div} Technology</span>
                    <strong style={{ color: '#fff' }}>{count}</strong>
                  </div>
                  <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                    <div style={{ width: `${Math.max(4, pct)}%`, height: '100%', background: '#FF174F' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Project Pipeline Status Distribution */}
        <div style={cardBox}>
          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', marginBottom: 6 }}>
            DELIVERY PIPELINE
          </div>
          <h3 style={{ margin: '0 0 16px', color: '#fff', fontSize: '1.05rem' }}>Projects by Stage</h3>
          {statusRows.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {statusRows.map(([st, cnt]) => {
                const pct = Math.round((Number(cnt || 0) / maxStatus) * 100);
                return (
                  <div key={st}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#D4D4DC', marginBottom: 4 }}>
                      <span>{st}</span>
                      <strong>{cnt}</strong>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.max(5, pct)}%`, height: '100%', background: '#34D399' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ height: 140, display: 'grid', placeItems: 'center', color: '#92929B', fontSize: '0.84rem' }}>
              No active or completed projects in database yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
