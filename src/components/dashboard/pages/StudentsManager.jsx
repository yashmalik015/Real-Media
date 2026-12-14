import { useEffect, useState } from 'react';
import { Award, GraduationCap, Search, ShieldCheck, CheckCircle2, RefreshCw } from 'lucide-react';
import { api } from '../../../api.js';

export function StudentsManager({ courses = [], showToast }) {
  const [students, setStudents] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [issuingFor, setIssuingFor] = useState(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [stRes, certRes] = await Promise.all([
        api.getAdminStudents(),
        api.getCertificates(true).catch(() => ({ certificates: [] })),
      ]);
      setStudents(stRes?.students || []);
      setCertificates(certRes?.certificates || []);
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not load students.');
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

  const handleMarkVerifiedCompletion = async (enrolmentId) => {
    try {
      await api.updateEnrolmentStatus(enrolmentId, { status: 'completed', adminVerified: true, progressPct: 100 });
      if (showToast) showToast('Enrolment verified as completed.');
      await load();
    } catch (err) {
      if (showToast) showToast(err.message || 'Could not verify enrolment.');
    }
  };

  const handleIssueCertificate = async () => {
    if (!issuingFor || !selectedCourseId) return;
    const course = courses.find((c) => c.id === selectedCourseId);
    try {
      await api.issueCertificate({
        studentId: issuingFor.id,
        studentName: issuingFor.name,
        studentEmail: issuingFor.email,
        courseId: selectedCourseId,
        courseTitle: course?.title || 'Academy Course',
      });
      if (showToast) showToast('Certificate generated and linked to Student Profile.');
      setIssuingFor(null);
      setSelectedCourseId('');
      await load();
    } catch (err) {
      if (showToast) showToast(err.message || 'Certificate generation failed.');
    }
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      (s.name || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: '#FF174F', letterSpacing: '0.15em' }}>
            ACADEMY // LEARNER &amp; CERTIFICATE RECORDS
          </span>
          <h2 style={{ margin: '4px 0 0', fontSize: '1.9rem', fontFamily: "'Bebas Neue', sans-serif", color: '#fff' }}>
            STUDENTS ({students.length}) • CERTIFICATES ({certificates.length})
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: '#92929B' }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or email..."
              style={{
                padding: '8px 12px 8px 32px',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.12)',
                background: '#0A0A0D',
                color: '#fff',
                fontSize: '0.84rem',
                minWidth: 220,
              }}
            />
          </div>
          <button
            type="button"
            onClick={load}
            style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.12)', background: '#111116', color: '#fff', cursor: 'pointer' }}
            aria-label="Refresh students"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 36, textAlign: 'center', color: '#92929B' }}>Loading Academy student records...</div>
      ) : filtered.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map((st) => (
            <div key={st.id} style={{ padding: 20, borderRadius: 10, background: '#0C0C11', border: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 12 }}>
                <div>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: '1.08rem' }}>{st.name || 'Student'}</div>
                  <div style={{ color: '#92929B', fontSize: '0.82rem' }}>{st.email}</div>
                  {st.skills && st.skills.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {(Array.isArray(st.skills) ? st.skills : String(st.skills).split(',')).slice(0, 6).map((sk, idx) => (
                        <span key={idx} style={{ padding: '2px 8px', borderRadius: 4, background: 'rgba(255,255,255,0.06)', color: '#D4D4DC', fontSize: '0.72rem' }}>
                          {String(sk).trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: '#34D399' }}>
                    {st.completedCount || 0} Completed
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: '0.74rem', color: '#D4D4DC' }}>
                    {st.enrolledCount || 0} Enrolled
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIssuingFor(st);
                      setSelectedCourseId(courses[0]?.id || '');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 13px',
                      borderRadius: 6,
                      border: 'none',
                      background: '#FF174F',
                      color: '#fff',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <Award size={14} /> Issue Certificate
                  </button>
                </div>
              </div>

              {Array.isArray(st.enrolments) && st.enrolments.length > 0 && (
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {st.enrolments.map((enr) => (
                    <div key={enr.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 6, background: '#07070A' }}>
                      <div>
                        <div style={{ color: '#E5E7EB', fontSize: '0.86rem', fontWeight: 600 }}>{enr.courseTitle || enr.courseId}</div>
                        <div style={{ color: '#92929B', fontSize: '0.74rem' }}>Progress: {Math.round(enr.progressPct || 0)}% • Status: {enr.status}</div>
                      </div>
                      {enr.status !== 'completed' ? (
                        <button
                          type="button"
                          onClick={() => handleMarkVerifiedCompletion(enr.id)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px', borderRadius: 5, border: '1px solid rgba(52,211,153,0.4)', background: 'rgba(52,211,153,0.1)', color: '#34D399', fontSize: '0.74rem', cursor: 'pointer' }}
                        >
                          <CheckCircle2 size={13} /> Verify Completion
                        </button>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#34D399', fontSize: '0.74rem', fontFamily: 'monospace' }}>
                          <ShieldCheck size={13} /> VERIFIED COMPLETE
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: 40, textAlign: 'center', color: '#92929B', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: '#0A0A0D' }}>
          <GraduationCap size={30} style={{ margin: '0 auto 10px', opacity: 0.6 }} />
          No matching student records found.
        </div>
      )}

      {/* Issue Certificate Modal */}
      {issuingFor && (
        <div
          role="dialog"
          aria-modal="true"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(3,3,6,0.86)', display: 'grid', placeItems: 'center', padding: 20 }}
          onClick={(e) => { if (e.target === e.currentTarget) setIssuingFor(null); }}
        >
          <div style={{ width: '100%', maxWidth: 480, background: '#09090D', border: '1px solid rgba(255,23,79,0.35)', borderRadius: 12, padding: 24 }}>
            <h3 style={{ margin: '0 0 8px', color: '#fff' }}>Issue Verified Certificate</h3>
            <p style={{ color: '#92929B', fontSize: '0.86rem', marginBottom: 16 }}>
              Student: <strong style={{ color: '#fff' }}>{issuingFor.name}</strong> ({issuingFor.email})
            </p>
            <label style={{ display: 'block', marginBottom: 6, fontSize: '0.7rem', fontFamily: 'monospace', color: '#92929B' }}>SELECT COURSE</label>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              style={{ width: '100%', padding: 10, borderRadius: 6, background: '#111116', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', marginBottom: 18 }}
            >
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setIssuingFor(null)} style={{ padding: '9px 15px', borderRadius: 6, border: '1px solid rgba(255,255,255,0.14)', background: 'transparent', color: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button type="button" onClick={handleIssueCertificate} style={{ padding: '9px 16px', borderRadius: 6, border: 'none', background: '#FF174F', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Generate AW-CERT</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
