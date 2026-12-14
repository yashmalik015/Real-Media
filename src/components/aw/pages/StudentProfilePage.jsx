import { useEffect, useState } from 'react';
import {
  ArrowLeft, ArrowRight, Award, BookOpen, CheckCircle2, Clock, Upload,
  ExternalLink, FileText, Code2, Briefcase, Globe, ShieldCheck, Search,
  Sparkles, Printer, UserCheck, Layers,
} from 'lucide-react';
import { api, getGoogleDriveThumbnailUrl, isGoogleDriveUrl, mediaUrl } from '../../../api.js';
import { ArchitecturalCard, MagneticButton, TechnicalTag } from '../AWPrimitives.jsx';

function resolveCourseThumb(course) {
  if (!course) return '';
  if (course.thumbnail) {
    return isGoogleDriveUrl(course.thumbnail)
      ? getGoogleDriveThumbnailUrl(course.thumbnail, 'w1280')
      : mediaUrl(course.thumbnail);
  }
  return '';
}

export function StudentProfilePage({
  user,
  onUserUpdated,
  onNavigate,
  onOpenCourse,
  onSwitchToClient,
  showToast,
}) {
  const [activeTab, setActiveTab] = useState('completed');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  const [profileData, setProfileData] = useState(null);
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [availability, setAvailability] = useState('Available');
  const [resumeUrl, setResumeUrl] = useState('');

  const [completedCourses, setCompletedCourses] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [activeCertificate, setActiveCertificate] = useState(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const notify = (msg) => {
    if (showToast) showToast(msg);
  };

  const loadStudentData = async () => {
    setLoading(true);
    try {
      const [profRes, certRes] = await Promise.all([
        api.getLearnerProfile(),
        api.getCertificates().catch(() => ({ certificates: [] })),
      ]);
      const p = profRes?.profile || {};
      setProfileData(p);
      setBio(p.bio || '');
      setSkillsText(Array.isArray(p.skills) ? p.skills.join(', ') : (p.skills || ''));
      setGithub(p.github || '');
      setLinkedin(p.linkedin || '');
      setPortfolio(p.portfolio || '');
      setAvailability(p.availability || 'Available');
      setResumeUrl(p.resumeUrl || '');

      const completed = Array.isArray(profRes?.completedCoursesList) ? profRes.completedCoursesList : [];
      const enrolled = Array.isArray(profRes?.enrolledCoursesList) ? profRes.enrolledCoursesList : [];
      const certs = Array.isArray(certRes?.certificates)
        ? certRes.certificates
        : Array.isArray(profRes?.certificates)
          ? profRes.certificates
          : [];

      setCompletedCourses(completed);
      setEnrolledCourses(enrolled);
      setCertificates(certs);
    } catch (err) {
      notify(err.message || 'Could not load student profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      loadStudentData();
    }, 0);
    return () => clearTimeout(t);
  }, [user]);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await api.uploadProfilePhoto(fd);
      notify('Profile photo updated.');
      if (onUserUpdated && res?.photoUrl) {
        onUserUpdated({ ...user, avatar: res.photoUrl });
      }
      await loadStudentData();
    } catch (err) {
      notify(err.message || 'Could not upload profile photo.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const res = await api.uploadResume(fd);
      setResumeUrl(res?.resumeUrl || '');
      notify('Resume uploaded successfully.');
    } catch (err) {
      notify(err.message || 'Could not upload resume.');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skillsArr = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
      await api.updateLearnerProfile({
        bio: bio.trim(),
        skills: skillsArr,
        github: github.trim(),
        linkedin: linkedin.trim(),
        portfolio: portfolio.trim(),
        availability,
      });
      notify('Student profile updated.');
      await loadStudentData();
    } catch (err) {
      notify(err.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyCertificate = async (e) => {
    e.preventDefault();
    if (!verifyCode.trim()) return;
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await api.verifyCertificate(verifyCode.trim());
      setVerifyResult(res);
    } catch (err) {
      setVerifyResult({ valid: false, message: err.message || 'Certificate code not found.' });
    } finally {
      setVerifying(false);
    }
  };

  const handleSwitchPortal = async () => {
    try {
      await api.switchMode('client');
      if (onSwitchToClient) onSwitchToClient();
    } catch (err) {
      notify(err.message || 'Could not switch portal.');
    }
  };

  const initials = (user?.name || 'S')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const photoSrc = profileData?.photoUrl || user?.avatar;

  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh', paddingTop: 'clamp(112px, 13vh, 148px)', paddingBottom: 80 }}>
      <div className="aw-container" style={{ maxWidth: 1220 }}>
        {/* Top Bar & Dual-Role Portal Switch */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14, marginBottom: 24 }}>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('academy', '/academy')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'none',
                border: 'none',
                color: '#92929B',
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.7rem',
                letterSpacing: '0.12em',
                cursor: 'pointer',
                padding: 0,
                marginBottom: 8,
              }}
            >
              <ArrowLeft size={13} /> BACK TO ACADEMY
            </button>
            <h1 className="aw-section-title" style={{ margin: 0, fontSize: 'clamp(2rem, 4vw, 3.1rem)' }}>
              STUDENT <span style={{ color: '#FF174F' }}>PROFILE</span>
            </h1>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <MagneticButton variant="secondary" onClick={() => onNavigate('academy', '/academy')}>
              <BookOpen size={15} />
              <span>BROWSE COURSES</span>
            </MagneticButton>
            {onSwitchToClient && (
              <MagneticButton variant="primary" onClick={handleSwitchPortal}>
                <span>CLIENT PORTAL</span>
                <ArrowRight size={15} />
              </MagneticButton>
            )}
          </div>
        </div>

        {/* Main Split Grid: Identity Sidebar + Tabbed Learning Record */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(270px, 320px) minmax(0, 1fr)',
            gap: 24,
            alignItems: 'start',
          }}
          className="aw-student-grid"
        >
          {/* Left Profile Identity Card */}
          <ArchitecturalCard style={{ padding: 24 }}>
            <div style={{ textAlign: 'center', marginBottom: 20 }}>
              <div
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: '50%',
                  margin: '0 auto 14px',
                  border: '2px solid rgba(255, 23, 79, 0.5)',
                  overflow: 'hidden',
                  background: 'linear-gradient(135deg, #FF174F, #B90E36)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '1.8rem',
                  fontWeight: 700,
                  color: '#FFFFFF',
                }}
              >
                {photoSrc ? (
                  <img src={mediaUrl(photoSrc)} alt={user?.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>

              <h2 style={{ margin: '0 0 4px', color: '#FFFFFF', fontSize: '1.25rem' }}>{user?.name || 'Student'}</h2>
              <div style={{ color: '#92929B', fontSize: '0.82rem', marginBottom: 12, wordBreak: 'break-word' }}>{user?.email}</div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: '1px solid rgba(255,255,255,0.14)',
                  background: '#111116',
                  color: '#E5E7EB',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.68rem',
                  cursor: 'pointer',
                }}
              >
                <Upload size={12} /> {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
              </label>
            </div>

            {/* Verified Learning Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 18 }}>
              <div style={{ padding: '10px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#34D399' }}>{completedCourses.length}</div>
                <div style={{ fontSize: '0.62rem', color: '#92929B', fontFamily: 'var(--aw-font-mono)' }}>COMPLETED</div>
              </div>
              <div style={{ padding: '10px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFFFFF' }}>{enrolledCourses.length}</div>
                <div style={{ fontSize: '0.62rem', color: '#92929B', fontFamily: 'var(--aw-font-mono)' }}>ENROLLED</div>
              </div>
              <div style={{ padding: '10px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', textAlign: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FF174F' }}>{certificates.length}</div>
                <div style={{ fontSize: '0.62rem', color: '#92929B', fontFamily: 'var(--aw-font-mono)' }}>CERTS</div>
              </div>
            </div>

            {/* Availability & Links */}
            <div style={{ padding: '12px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', marginBottom: 14 }}>
              <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.64rem', color: '#92929B', marginBottom: 4 }}>STATUS / AVAILABILITY</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#34D399', fontSize: '0.84rem', fontWeight: 600 }}>
                <UserCheck size={14} /> {availability}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {github && (
                <a href={github} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D4D4DC', textDecoration: 'none', fontSize: '0.84rem' }}>
                  <Code2 size={14} color="#FF174F" /> GitHub Profile <ExternalLink size={12} />
                </a>
              )}
              {linkedin && (
                <a href={linkedin} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D4D4DC', textDecoration: 'none', fontSize: '0.84rem' }}>
                  <Briefcase size={14} color="#FF174F" /> LinkedIn Profile <ExternalLink size={12} />
                </a>
              )}
              {portfolio && (
                <a href={portfolio} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D4D4DC', textDecoration: 'none', fontSize: '0.84rem' }}>
                  <Globe size={14} color="#FF174F" /> Portfolio Website <ExternalLink size={12} />
                </a>
              )}
            </div>

            {/* Resume Upload / View */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '10px 14px',
                  borderRadius: 6,
                  border: '1px solid rgba(255, 23, 79, 0.32)',
                  background: 'rgba(255, 23, 79, 0.08)',
                  color: '#FFFFFF',
                  fontFamily: 'var(--aw-font-mono)',
                  fontSize: '0.7rem',
                  cursor: 'pointer',
                }}
              >
                <FileText size={14} color="#FF174F" />
                {uploadingResume ? 'Uploading Resume...' : resumeUrl ? 'Update Resume (PDF)' : 'Upload Resume (PDF)'}
                <input type="file" accept=".pdf,.doc,.docx" style={{ display: 'none' }} onChange={handleResumeUpload} />
              </label>
              {resumeUrl && (
                <a
                  href={mediaUrl(resumeUrl)}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    textAlign: 'center',
                    color: '#92929B',
                    fontSize: '0.78rem',
                    textDecoration: 'underline',
                  }}
                >
                  View Uploaded Resume
                </a>
              )}
            </div>
          </ArchitecturalCard>

          {/* Right Main Content Area */}
          <div>
            {/* Navigation Tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {[
                { id: 'completed', label: `Completed Courses (${completedCourses.length})`, icon: CheckCircle2 },
                { id: 'enrolled', label: `Enrolled & History (${enrolledCourses.length})`, icon: BookOpen },
                { id: 'certificates', label: `Certificates (${certificates.length})`, icon: Award },
                { id: 'edit', label: 'Edit Profile & Skills', icon: Layers },
              ].map((t) => {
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
                      padding: '10px 15px',
                      borderRadius: 6,
                      border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                      background: active ? 'rgba(255, 23, 79, 0.14)' : '#0B0B10',
                      color: active ? '#FFFFFF' : '#92929B',
                      fontFamily: 'var(--aw-font-mono)',
                      fontSize: '0.7rem',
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

            {loading ? (
              <ArchitecturalCard style={{ padding: 40, textAlign: 'center', color: '#92929B' }}>
                Loading verified Academy records...
              </ArchitecturalCard>
            ) : (
              <>
                {/* TAB 1: COMPLETED COURSES */}
                {activeTab === 'completed' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <TechnicalTag tone="red">BACKEND-VERIFIED COMPLETIONS</TechnicalTag>
                        <h3 style={{ margin: '8px 0 0', fontSize: '1.35rem', color: '#fff' }}>
                          Completed Academy Courses
                        </h3>
                      </div>
                      <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
                        Only verified 100% completions or admin-verified records appear here
                      </span>
                    </div>

                    {completedCourses.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                        {completedCourses.map((c) => {
                          const cert = certificates.find((ct) => ct.courseId === c.courseId) || c.certificate;
                          const thumb = resolveCourseThumb(c);
                          return (
                            <ArchitecturalCard key={c.courseId} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                              <div style={{ aspectRatio: '16 / 9', background: '#0C0C12', position: 'relative' }}>
                                {thumb ? (
                                  <img src={thumb} alt={c.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#555562' }}>
                                    <CheckCircle2 size={34} color="#34D399" />
                                  </div>
                                )}
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: 10,
                                    left: 10,
                                    padding: '4px 10px',
                                    borderRadius: 5,
                                    background: 'rgba(10, 24, 18, 0.9)',
                                    border: '1px solid rgba(52, 211, 153, 0.45)',
                                    color: '#34D399',
                                    fontFamily: 'var(--aw-font-mono)',
                                    fontSize: '0.65rem',
                                  }}
                                >
                                  COMPLETED • 100%
                                </span>
                              </div>

                              <div style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column' }}>
                                <h4 style={{ margin: '0 0 6px', color: '#fff', fontSize: '1.1rem' }}>{c.title}</h4>
                                <div style={{ fontSize: '0.78rem', color: '#92929B', marginBottom: 8 }}>
                                  Instructor: <strong style={{ color: '#D4D4DC' }}>{c.instructor || 'Assets Weber Faculty'}</strong>
                                </div>
                                <p style={{ margin: '0 0 12px', color: '#92929B', fontSize: '0.84rem', lineHeight: 1.5, flex: 1 }}>
                                  {c.description?.slice(0, 120) || 'Completed practical coursework and lessons.'}
                                </p>
                                <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B', marginBottom: 12 }}>
                                  Completed: {c.completedAt ? new Date(c.completedAt).toLocaleDateString('en-IN') : 'Verified'}
                                </div>

                                <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                                  {cert ? (
                                    <button
                                      type="button"
                                      onClick={() => setActiveCertificate({ ...cert, courseTitle: c.title })}
                                      style={{
                                        flex: 1,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: 6,
                                        padding: '9px 12px',
                                        borderRadius: 6,
                                        border: 'none',
                                        background: '#FF174F',
                                        color: '#fff',
                                        fontWeight: 600,
                                        fontSize: '0.78rem',
                                        cursor: 'pointer',
                                      }}
                                    >
                                      <Award size={14} /> View Certificate
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: '0.76rem', color: '#34D399', fontFamily: 'var(--aw-font-mono)' }}>
                                      <ShieldCheck size={13} style={{ display: 'inline', verticalAlign: '-2px' }} /> Completion Verified
                                    </span>
                                  )}
                                </div>
                              </div>
                            </ArchitecturalCard>
                          );
                        })}
                      </div>
                    ) : (
                      <ArchitecturalCard style={{ padding: 36, textAlign: 'center' }}>
                        <Award size={36} color="#FF174F" style={{ margin: '0 auto 12px', opacity: 0.75 }} />
                        <h4 style={{ margin: '0 0 8px', color: '#FFFFFF', fontSize: '1.2rem' }}>No Completed Courses Yet</h4>
                        <p style={{ margin: '0 auto 18px', maxWidth: 480, color: '#92929B', fontSize: '0.9rem', lineHeight: 1.6 }}>
                          Courses only move to this section once every required lesson and verification step is recorded by the Academy backend.
                        </p>
                        <MagneticButton variant="primary" onClick={() => onNavigate('academy', '/academy')}>
                          <span>START LEARNING IN ACADEMY</span>
                          <ArrowRight size={15} />
                        </MagneticButton>
                      </ArchitecturalCard>
                    )}
                  </div>
                )}

                {/* TAB 2: ENROLLED COURSES & LEARNING HISTORY */}
                {activeTab === 'enrolled' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1.35rem', color: '#fff' }}>Enrolled Courses &amp; Learning History</h3>
                    {enrolledCourses.length > 0 ? (
                      enrolledCourses.map((c) => {
                        const pct = Math.min(100, Math.round(c.progressPct || 0));
                        return (
                          <ArchitecturalCard key={c.courseId} style={{ padding: 20 }}>
                            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                              <div style={{ flex: 1, minWidth: 240 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                  <TechnicalTag tone={pct >= 100 ? 'default' : 'red'}>
                                    {pct >= 100 ? 'COMPLETED' : 'IN PROGRESS'}
                                  </TechnicalTag>
                                  <span style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#92929B' }}>
                                    <Clock size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Last active:{' '}
                                    {c.lastAccessedAt ? new Date(c.lastAccessedAt).toLocaleDateString('en-IN') : 'Recently'}
                                  </span>
                                </div>
                                <h4 style={{ margin: '0 0 6px', color: '#FFFFFF', fontSize: '1.12rem' }}>{c.title}</h4>
                                <div style={{ color: '#92929B', fontSize: '0.82rem', marginBottom: 10 }}>
                                  Instructor: {c.instructor || 'Assets Weber Academy'} • {c.completedLessonsCount || 0} / {c.totalLessons || 0} lessons completed
                                </div>
                                <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', maxWidth: 420 }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: pct >= 100 ? '#34D399' : '#FF174F', transition: 'width 0.35s ease' }} />
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: pct >= 100 ? '#34D399' : '#FFFFFF', fontFamily: 'var(--aw-font-mono)' }}>
                                  {pct}%
                                </div>
                                <MagneticButton
                                  variant="secondary"
                                  onClick={() => (onOpenCourse ? onOpenCourse(c.courseId) : onNavigate('academy', '/academy'))}
                                >
                                  <span>{pct >= 100 ? 'REVIEW COURSE' : 'RESUME LEARNING'}</span>
                                  <ArrowRight size={14} />
                                </MagneticButton>
                              </div>
                            </div>
                          </ArchitecturalCard>
                        );
                      })
                    ) : (
                      <ArchitecturalCard style={{ padding: 34, textAlign: 'center', color: '#92929B' }}>
                        No active course enrolments found. Visit the Academy library to enrol in free or mentored courses.
                      </ArchitecturalCard>
                    )}
                  </div>
                )}

                {/* TAB 3: CERTIFICATES & PUBLIC VERIFICATION */}
                {activeTab === 'certificates' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    <ArchitecturalCard style={{ padding: 22 }}>
                      <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.7rem', color: '#FF174F', letterSpacing: '0.12em', marginBottom: 8 }}>
                        VERIFY ACADEMY CERTIFICATE
                      </div>
                      <form onSubmit={handleVerifyCertificate} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        <input
                          value={verifyCode}
                          onChange={(e) => setVerifyCode(e.target.value)}
                          placeholder="Enter certificate code (e.g. AW-CERT-2026-XXXXXX)"
                          style={{
                            flex: 1,
                            minWidth: 230,
                            padding: '10px 14px',
                            borderRadius: 6,
                            border: '1px solid rgba(255,255,255,0.12)',
                            background: '#08080B',
                            color: '#fff',
                            fontFamily: 'var(--aw-font-mono)',
                            fontSize: '0.84rem',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={verifying}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 7,
                            padding: '10px 18px',
                            borderRadius: 6,
                            border: 'none',
                            background: '#FF174F',
                            color: '#fff',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          <Search size={14} /> {verifying ? 'Checking...' : 'Verify Code'}
                        </button>
                      </form>
                      {verifyResult && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 12,
                            borderRadius: 6,
                            border: `1px solid ${verifyResult.valid ? 'rgba(52,211,153,0.4)' : 'rgba(255,23,79,0.4)'}`,
                            background: verifyResult.valid ? 'rgba(52,211,153,0.08)' : 'rgba(255,23,79,0.08)',
                            color: verifyResult.valid ? '#34D399' : '#FF7096',
                            fontSize: '0.86rem',
                          }}
                        >
                          {verifyResult.valid
                            ? `Verified: ${verifyResult.certificate?.studentName} — "${verifyResult.certificate?.courseTitle}" (Issued ${new Date(verifyResult.certificate?.issuedAt).toLocaleDateString('en-IN')})`
                            : verifyResult.message || 'Invalid certificate code.'}
                        </div>
                      )}
                    </ArchitecturalCard>

                    {certificates.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 16 }}>
                        {certificates.map((cert) => (
                          <ArchitecturalCard key={cert.id} style={{ padding: 20 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                              <TechnicalTag tone="red">{cert.certificateCode}</TechnicalTag>
                              <ShieldCheck size={16} color="#34D399" />
                            </div>
                            <h4 style={{ margin: '0 0 6px', color: '#FFFFFF', fontSize: '1.08rem' }}>{cert.courseTitle}</h4>
                            <div style={{ color: '#92929B', fontSize: '0.82rem', marginBottom: 14 }}>
                              Issued to {cert.studentName} on {new Date(cert.issuedAt).toLocaleDateString('en-IN')}
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveCertificate(cert)}
                              className="aw-btn-secondary"
                              style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                            >
                              <Printer size={14} /> Open / Print Certificate
                            </button>
                          </ArchitecturalCard>
                        ))}
                      </div>
                    ) : (
                      <ArchitecturalCard style={{ padding: 32, textAlign: 'center', color: '#92929B' }}>
                        No certificates issued yet. Complete an enrolled course to earn your verified Assets Weber certificate.
                      </ArchitecturalCard>
                    )}
                  </div>
                )}

                {/* TAB 4: EDIT PROFILE, SKILLS & LINKS */}
                {activeTab === 'edit' && (
                  <ArchitecturalCard style={{ padding: 26 }}>
                    <h3 style={{ margin: '0 0 18px', fontSize: '1.3rem', color: '#fff' }}>Update Bio, Skills &amp; External Profiles</h3>
                    <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                          BIO / LEARNING SUMMARY
                        </label>
                        <textarea
                          value={bio}
                          onChange={(e) => setBio(e.target.value)}
                          rows={4}
                          placeholder="Share your background, technical focus, and projects you are building..."
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: '1px solid rgba(255,255,255,0.12)',
                            background: '#08080B',
                            color: '#fff',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                          SKILLS (COMMA-SEPARATED)
                        </label>
                        <input
                          value={skillsText}
                          onChange={(e) => setSkillsText(e.target.value)}
                          placeholder="React, Node.js, Three.js, Python, Game Dev, Blender"
                          style={{
                            width: '100%',
                            padding: '10px 12px',
                            borderRadius: 6,
                            border: '1px solid rgba(255,255,255,0.12)',
                            background: '#08080B',
                            color: '#fff',
                            boxSizing: 'border-box',
                          }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                            AVAILABILITY
                          </label>
                          <select
                            value={availability}
                            onChange={(e) => setAvailability(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: '#08080B',
                              color: '#fff',
                              boxSizing: 'border-box',
                            }}
                          >
                            <option value="Available">Available</option>
                            <option value="Open for Internships">Open for Internships</option>
                            <option value="Currently Studying">Currently Studying</option>
                            <option value="Not Available">Not Available</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                            PORTFOLIO URL
                          </label>
                          <input
                            value={portfolio}
                            onChange={(e) => setPortfolio(e.target.value)}
                            placeholder="https://..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: '#08080B',
                              color: '#fff',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                            GITHUB URL
                          </label>
                          <input
                            value={github}
                            onChange={(e) => setGithub(e.target.value)}
                            placeholder="https://github.com/..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: '#08080B',
                              color: '#fff',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', marginBottom: 6, fontSize: '0.72rem', fontFamily: 'var(--aw-font-mono)', color: '#92929B' }}>
                            LINKEDIN URL
                          </label>
                          <input
                            value={linkedin}
                            onChange={(e) => setLinkedin(e.target.value)}
                            placeholder="https://linkedin.com/in/..."
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: 6,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: '#08080B',
                              color: '#fff',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <MagneticButton variant="primary" type="submit" disabled={saving}>
                          <Sparkles size={14} />
                          <span>{saving ? 'SAVING...' : 'SAVE PROFILE'}</span>
                        </MagneticButton>
                      </div>
                    </form>
                  </ArchitecturalCard>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Printable Certificate Modal */}
      {activeCertificate && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            background: 'rgba(3,3,6,0.9)',
            backdropFilter: 'blur(10px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCertificate(null);
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 740,
              borderRadius: 12,
              border: '2px solid rgba(255, 23, 79, 0.55)',
              background: 'linear-gradient(155deg, #0C0C12 0%, #060608 100%)',
              padding: '42px 36px',
              textAlign: 'center',
              position: 'relative',
            }}
          >
            <div style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.74rem', letterSpacing: '0.2em', color: '#FF174F', marginBottom: 14 }}>
              ASSETS WEBER ACADEMY // CERTIFICATE OF COMPLETION
            </div>
            <h2 className="aw-display-title" style={{ margin: '0 0 14px', fontSize: 'clamp(1.8rem, 4vw, 2.8rem)' }}>
              {activeCertificate.studentName || user?.name}
            </h2>
            <p style={{ color: '#B8B8C2', fontSize: '0.96rem', margin: '0 auto 14px', maxWidth: 520 }}>
              has successfully completed all backend-verified curriculum requirements for
            </p>
            <div style={{ fontSize: '1.45rem', fontWeight: 700, color: '#FFFFFF', marginBottom: 22 }}>
              {activeCertificate.courseTitle}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28, flexWrap: 'wrap', fontFamily: 'var(--aw-font-mono)', fontSize: '0.72rem', color: '#92929B', marginBottom: 26 }}>
              <span>CODE: {activeCertificate.certificateCode}</span>
              <span>ISSUED: {activeCertificate.issuedAt ? new Date(activeCertificate.issuedAt).toLocaleDateString('en-IN') : 'Verified'}</span>
              <span>ISSUER: {activeCertificate.issuer || 'Assets Weber Academy'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 18px',
                  borderRadius: 6,
                  border: 'none',
                  background: '#FF174F',
                  color: '#fff',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <Printer size={14} /> Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveCertificate(null)}
                className="aw-btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 900px) {
          .aw-student-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
