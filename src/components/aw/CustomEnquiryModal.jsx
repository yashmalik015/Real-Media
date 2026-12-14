import { useEffect, useState } from 'react';
import {
  X, Code2, Cpu, Clapperboard, Upload, Link2, CheckCircle2, ArrowRight,
  Paperclip, Sparkles, Clock, DollarSign, ShieldCheck, Layers,
} from 'lucide-react';
import { api } from '../../api.js';

const SOFTWARE_TYPES = [
  'Website Development',
  'Web Application',
  'Mobile Application (Android/iOS)',
  'SaaS Product',
  'AI System / Agents',
  'LLM-Based Product',
  'Business Workflow Automation',
  'Enterprise Software',
  'Custom Software Solution',
  'Other',
];

const HARDWARE_CATEGORIES = [
  'Embedded Systems & Microcontrollers',
  'IoT & Sensor Networks',
  'Custom PCB & Electronics Design',
  'Robotics & Mechatronics',
  'Edge AI & Compute Hardware',
  'Smart Consumer / Industrial Device',
  'Hardware Prototype & R&D',
  'Other Hardware System',
];

const CREATIVE_CATEGORIES = [
  'PC Game',
  'Mobile Game',
  'Browser / WebGL Game',
  'Interactive Digital Experience',
  'Video Production & Editing',
  'Motion Graphics',
  'VFX & CGI',
  '3D Modelling & Animation',
  'Game Asset Creation',
  'Visual Workspace / Custom Tooling',
];

const BUDGET_HINTS = {
  software: ['₹50K – ₹1.5L / $600 – $2K', '₹1.5L – ₹5L / $2K – $6K', '₹5L – ₹15L / $6K – $18K', '₹15L+ / Enterprise Custom', 'Need Scoping Estimate'],
  hardware: ['₹1L – ₹3L / $1.2K – $3.5K', '₹3L – ₹10L / $3.5K – $12K', '₹10L+ / Production R&D', 'Need Engineering Estimate'],
  creative: ['₹30K – ₹1L / $400 – $1.2K', '₹1L – ₹4L / $1.2K – $5K', '₹4L – ₹12L / $5K – $15K', 'Need Production Estimate'],
};

const TIMELINE_OPTIONS = [
  '2–4 Weeks (Rapid Sprint)',
  '1–2 Months',
  '2–4 Months',
  '4–6 Months (Full Platform)',
  'Flexible / Phased Rollout',
];

const DIVISION_TABS = [
  { id: 'software', label: 'Software Project', short: 'Software', icon: Code2, desc: 'Websites, SaaS, Mobile Apps, AI & Automation' },
  { id: 'hardware', label: 'Hardware Project', short: 'Hardware', icon: Cpu, desc: 'Embedded systems, IoT, PCBs & physical tech R&D' },
  { id: 'creative', label: 'Creative Project', short: 'Creative', icon: Clapperboard, desc: 'Games, 3D, VFX, Motion Graphics & Interactive Media' },
];

const inputStyle = {
  width: '100%',
  padding: '11px 13px',
  borderRadius: 6,
  border: '1px solid rgba(255,255,255,0.12)',
  background: 'rgba(10,10,14,0.88)',
  color: '#FFFFFF',
  fontFamily: 'var(--aw-font-sans, inherit)',
  fontSize: '0.88rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  marginBottom: 6,
  fontFamily: 'var(--aw-font-mono, monospace)',
  fontSize: '0.67rem',
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: '#92929B',
};

export function CustomEnquiryForm({
  initialDivision = 'software',
  initialType = '',
  initialTitle = '',
  lockDivision = false,
  user = null,
  onSuccess,
  onOpenPortal,
}) {
  const [division, setDivision] = useState(
    ['software', 'hardware', 'creative'].includes(initialDivision) ? initialDivision : 'software'
  );
  const [projectType, setProjectType] = useState(initialType || SOFTWARE_TYPES[0]);
  const [clientName, setClientName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState(initialTitle || '');
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [preferredTech, setPreferredTech] = useState('');
  const [intendedApplication, setIntendedApplication] = useState('');
  const [specs, setSpecs] = useState('');
  const [componentsText, setComponentsText] = useState('');
  const [budget, setBudget] = useState('');
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]);
  const [referenceLinks, setReferenceLinks] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      if (['software', 'hardware', 'creative'].includes(initialDivision)) {
        setDivision(initialDivision);
      }
      if (user) {
        setClientName((prev) => prev || user.name || '');
        setEmail((prev) => prev || user.email || '');
        setPhone((prev) => prev || user.phone || '');
      }
      if (initialType) {
        setProjectType(initialType);
      } else if (division === 'software') {
        setProjectType(SOFTWARE_TYPES[0]);
      } else if (division === 'hardware') {
        setProjectType(HARDWARE_CATEGORIES[0]);
      } else {
        setProjectType(CREATIVE_CATEGORIES[0]);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [initialDivision, initialType, division, user]);

  const typeOptions =
    division === 'hardware'
      ? HARDWARE_CATEGORIES
      : division === 'creative'
        ? CREATIVE_CATEGORIES
        : SOFTWARE_TYPES;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!clientName.trim() || !email.trim()) {
      setError('Please provide your name and email address.');
      return;
    }
    if (!title.trim() || !description.trim()) {
      setError(
        division === 'hardware'
          ? 'Please enter a project concept title and intended description/scope.'
          : 'Please enter a project title and brief description.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('division', division);
      fd.append('projectType', projectType);
      fd.append('clientName', clientName.trim());
      fd.append('email', email.trim());
      fd.append('phone', phone.trim());
      fd.append('company', company.trim());
      fd.append('title', title.trim());
      fd.append('description', description.trim());
      fd.append('budget', budget.trim());
      fd.append('timeline', timeline);
      fd.append('additionalNotes', additionalNotes.trim());

      const featuresList = featuresText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      fd.append('features', JSON.stringify(featuresList));

      const linksList = referenceLinks
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      fd.append('referenceLinks', JSON.stringify(linksList));

      if (division === 'hardware') {
        fd.append('intendedApplication', intendedApplication.trim());
        fd.append('specs', specs.trim());
        const compList = componentsText
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        fd.append('components', JSON.stringify(compList));
      } else {
        fd.append('preferredTech', preferredTech.trim());
        if (specs.trim()) fd.append('specs', specs.trim());
      }

      files.forEach((f) => fd.append('attachments', f));

      const res = await api.submitEnquiry(fd);
      setSubmitted(res);
      if (onSuccess) onSuccess(res);
    } catch (err) {
      setError(err.message || 'Could not submit your project enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        style={{
          padding: '28px 24px',
          borderRadius: 10,
          border: '1px solid rgba(52, 211, 153, 0.35)',
          background: 'rgba(10, 18, 16, 0.72)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: '50%',
            background: 'rgba(52, 211, 153, 0.14)',
            border: '1px solid rgba(52, 211, 153, 0.45)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 16px',
            color: '#34D399',
          }}
        >
          <CheckCircle2 size={28} />
        </div>
        <div
          style={{
            fontFamily: 'var(--aw-font-mono, monospace)',
            fontSize: '0.72rem',
            letterSpacing: '0.16em',
            color: '#34D399',
            marginBottom: 8,
          }}
        >
          ENQUIRY LOGGED // {submitted.enquiryCode || submitted.id}
        </div>
        <h3 style={{ margin: '0 0 10px', fontSize: '1.65rem', color: '#FFFFFF', fontFamily: 'var(--aw-font-display, sans-serif)', letterSpacing: '0.04em' }}>
          PROJECT BRIEF RECEIVED
        </h3>
        <p style={{ margin: '0 auto 20px', maxWidth: 520, color: '#B8B8C2', fontSize: '0.92rem', lineHeight: 1.65 }}>
          Your <strong style={{ color: '#fff' }}>{division.toUpperCase()}</strong> quotation request ({projectType}) has been saved to our engineering queue. Our team will review your requirements and prepare a tailored quotation without generic packages.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 10,
            textAlign: 'left',
            marginBottom: 22,
            padding: 14,
            borderRadius: 8,
            background: 'rgba(5, 5, 8, 0.7)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.66rem', color: '#92929B', fontFamily: 'var(--aw-font-mono, monospace)' }}>ENQUIRY ID</div>
            <div style={{ color: '#FF174F', fontWeight: 700, marginTop: 4, fontFamily: 'var(--aw-font-mono, monospace)' }}>
              {submitted.enquiryCode || 'AW-ENQ'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.66rem', color: '#92929B', fontFamily: 'var(--aw-font-mono, monospace)' }}>PROJECT TITLE</div>
            <div style={{ color: '#fff', fontWeight: 600, marginTop: 4 }}>{submitted.title || title}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.66rem', color: '#92929B', fontFamily: 'var(--aw-font-mono, monospace)' }}>STATUS</div>
            <div style={{ color: '#34D399', fontWeight: 600, marginTop: 4 }}>{submitted.status || 'New Enquiry'}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
          {onOpenPortal && (
            <button
              type="button"
              onClick={onOpenPortal}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 20px',
                borderRadius: 6,
                border: 'none',
                background: '#FF174F',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
                fontSize: '0.84rem',
              }}
            >
              Track in Client Portal <ArrowRight size={15} />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSubmitted(null);
              setTitle('');
              setDescription('');
              setFeaturesText('');
              setSpecs('');
              setComponentsText('');
              setFiles([]);
            }}
            style={{
              padding: '11px 18px',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.18)',
              background: 'transparent',
              color: '#fff',
              cursor: 'pointer',
              fontSize: '0.84rem',
            }}
          >
            Submit Another Brief
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {!lockDivision && (
        <div>
          <label style={labelStyle}>Select Division / Project Scope</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
            {DIVISION_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = division === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDivision(tab.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 8,
                    border: active ? '1px solid #FF174F' : '1px solid rgba(255,255,255,0.1)',
                    background: active ? 'rgba(255, 23, 79, 0.12)' : 'rgba(17,17,22,0.85)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: active ? '#FF174F' : '#fff', fontWeight: 700, fontSize: '0.86rem' }}>
                    <Icon size={16} />
                    <span>{tab.label}</span>
                  </div>
                  <div style={{ color: '#92929B', fontSize: '0.72rem', marginTop: 4, lineHeight: 1.4 }}>
                    {tab.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Client Info Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div>
          <label style={labelStyle}>Client Name *</label>
          <input
            style={inputStyle}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Full name"
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Email Address *</label>
          <input
            type="email"
            style={inputStyle}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.com"
            required
          />
        </div>
        <div>
          <label style={labelStyle}>Phone / WhatsApp</label>
          <input
            style={inputStyle}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98..."
          />
        </div>
        <div>
          <label style={labelStyle}>Company or Brand</label>
          <input
            style={inputStyle}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Optional organization"
          />
        </div>
      </div>

      {/* Category & Project Title */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div>
          <label style={labelStyle}>
            {division === 'hardware' ? 'Hardware Project Category *' : division === 'creative' ? 'Creative Discipline *' : 'Project Type *'}
          </label>
          <select
            style={inputStyle}
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
          >
            {typeOptions.map((opt) => (
              <option key={opt} value={opt} style={{ background: '#0A0A0D', color: '#fff' }}>
                {opt}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label style={labelStyle}>
            {division === 'hardware' ? 'Project Concept Title *' : 'Project Title *'}
          </label>
          <input
            style={inputStyle}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              division === 'hardware'
                ? 'e.g. Smart Telemetry Sensor Node'
                : division === 'creative'
                  ? 'e.g. 3D Product Launch Film / WebGL Game'
                  : 'e.g. Custom Inventory & AI Order Platform'
            }
            required
          />
        </div>
      </div>

      {/* Core Description */}
      <div>
        <label style={labelStyle}>
          {division === 'hardware' ? 'Project Concept & Requirements *' : 'Project Description & Objectives *'}
        </label>
        <textarea
          style={{ ...inputStyle, minHeight: 96, resize: 'vertical' }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={
            division === 'hardware'
              ? 'Describe what the hardware system needs to accomplish, operating environment, and physical/digital interactions...'
              : 'Describe what you are building, target users, workflows to automate, and business goals...'
          }
          required
        />
      </div>

      {/* Division-specific technical fields */}
      {division === 'hardware' ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
            <div>
              <label style={labelStyle}>Intended Application</label>
              <input
                style={inputStyle}
                value={intendedApplication}
                onChange={(e) => setIntendedApplication(e.target.value)}
                placeholder="e.g. Industrial monitoring, consumer smart device, classroom lab"
              />
            </div>
            <div>
              <label style={labelStyle}>Required Components (Optional)</label>
              <input
                style={inputStyle}
                value={componentsText}
                onChange={(e) => setComponentsText(e.target.value)}
                placeholder="e.g. ESP32-S3, BLE, LoRa, OLED display (comma-separated)"
              />
            </div>
          </div>
          <div>
            <label style={labelStyle}>Technical Specifications</label>
            <textarea
              style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }}
              value={specs}
              onChange={(e) => setSpecs(e.target.value)}
              placeholder="Power constraints, enclosure size, connectivity, target sensor accuracy, interfaces..."
            />
          </div>
        </>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          <div>
            <label style={labelStyle}>
              {division === 'creative' ? 'Key Deliverables / Scenes' : 'Required Features (Comma or line separated)'}
            </label>
            <textarea
              style={{ ...inputStyle, minHeight: 74, resize: 'vertical' }}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              placeholder={
                division === 'creative'
                  ? 'e.g. 60s 4K 3D Reveal, Unreal Engine Scene, Interactive Controls'
                  : 'e.g. Auth, Role Dashboard, Razorpay Billing, WhatsApp AI Agent'
              }
            />
          </div>
          <div>
            <label style={labelStyle}>
              {division === 'creative' ? 'Target Engine / Format (Optional)' : 'Preferred Technology (Optional)'}
            </label>
            <textarea
              style={{ ...inputStyle, minHeight: 74, resize: 'vertical' }}
              value={preferredTech}
              onChange={(e) => setPreferredTech(e.target.value)}
              placeholder={
                division === 'creative'
                  ? 'e.g. Unreal Engine, Blender, WebGL/Three.js, PC / Android build'
                  : 'e.g. Next.js, React, Node.js, Python AI, MongoDB / PostgreSQL'
              }
            />
          </div>
        </div>
      )}

      {/* Budget & Timeline */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div>
          <label style={labelStyle}>
            <DollarSign size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Estimated Budget
          </label>
          <input
            style={inputStyle}
            list={`aw-budget-${division}`}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="Enter custom budget or choose range"
          />
          <datalist id={`aw-budget-${division}`}>
            {(BUDGET_HINTS[division] || BUDGET_HINTS.software).map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </div>
        <div>
          <label style={labelStyle}>
            <Clock size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Expected Timeline
          </label>
          <select style={inputStyle} value={timeline} onChange={(e) => setTimeline(e.target.value)}>
            {TIMELINE_OPTIONS.map((t) => (
              <option key={t} value={t} style={{ background: '#0A0A0D', color: '#fff' }}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reference links & file attachments */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div>
          <label style={labelStyle}>
            <Link2 size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> Reference Links
          </label>
          <input
            style={inputStyle}
            value={referenceLinks}
            onChange={(e) => setReferenceLinks(e.target.value)}
            placeholder="Figma, Drive, GitHub, benchmark sites (comma-separated)"
          />
        </div>
        <div>
          <label style={labelStyle}>
            <Paperclip size={11} style={{ display: 'inline', verticalAlign: '-1px' }} /> File Attachments
          </label>
          <label
            style={{
              ...inputStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              color: files.length ? '#FFFFFF' : '#92929B',
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {files.length > 0 ? `${files.length} file(s) attached` : 'Attach specs, PDFs, schematics or mockups'}
            </span>
            <Upload size={15} color="#FF174F" style={{ flexShrink: 0, marginLeft: 8 }} />
            <input
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 8))}
            />
          </label>
        </div>
      </div>

      <div>
        <label style={labelStyle}>Additional Requirements</label>
        <input
          style={inputStyle}
          value={additionalNotes}
          onChange={(e) => setAdditionalNotes(e.target.value)}
          placeholder="NDA needed, compliance constraints, integrations, or onboarding notes"
        />
      </div>

      {error && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 6,
            border: '1px solid rgba(255, 23, 79, 0.45)',
            background: 'rgba(255, 23, 79, 0.1)',
            color: '#FF7096',
            fontSize: '0.84rem',
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          paddingTop: 6,
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#92929B', fontSize: '0.78rem' }}>
          <ShieldCheck size={15} color="#FF174F" />
          <span>Custom engineering quotation • No fixed templates</span>
        </div>
        <button
          type="submit"
          disabled={submitting}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 24px',
            borderRadius: 6,
            border: 'none',
            background: '#FF174F',
            color: '#FFFFFF',
            fontFamily: 'var(--aw-font-mono, monospace)',
            fontSize: '0.76rem',
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            fontWeight: 700,
            cursor: submitting ? 'not-allowed' : 'pointer',
            opacity: submitting ? 0.65 : 1,
          }}
        >
          <Sparkles size={15} />
          {submitting ? 'Submitting Brief...' : 'Submit Project Enquiry'}
          <ArrowRight size={15} />
        </button>
      </div>
    </form>
  );
}

export function CustomEnquiryModal({
  open = true,
  onClose,
  initialDivision = 'software',
  initialType = '',
  initialTitle = '',
  user = null,
  onOpenPortal,
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Custom Project Enquiry"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        backgroundColor: 'rgba(3, 3, 6, 0.84)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 14px',
        overflowY: 'auto',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: 12,
          border: '1px solid rgba(255, 23, 79, 0.3)',
          background: '#09090D',
          boxShadow: '0 28px 90px rgba(0, 0, 0, 0.85)',
          padding: '26px 26px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 20,
            paddingBottom: 16,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontFamily: 'var(--aw-font-mono, monospace)',
                fontSize: '0.68rem',
                letterSpacing: '0.16em',
                color: '#FF174F',
                marginBottom: 6,
              }}
            >
              <Layers size={13} />
              ASSETS WEBER // CUSTOM PROJECT QUOTATION
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--aw-font-display, sans-serif)',
                fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
                letterSpacing: '0.05em',
                color: '#FFFFFF',
                lineHeight: 1.05,
              }}
            >
              TELL US WHAT YOU WANT TO BUILD
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            style={{
              width: 36,
              height: 36,
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.14)',
              background: 'rgba(17,17,22,0.9)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={18} />
          </button>
        </div>

        <CustomEnquiryForm
          initialDivision={initialDivision}
          initialType={initialType}
          initialTitle={initialTitle}
          user={user}
          onOpenPortal={() => {
            if (onClose) onClose();
            if (onOpenPortal) onOpenPortal();
          }}
        />
      </div>
    </div>
  );
}
