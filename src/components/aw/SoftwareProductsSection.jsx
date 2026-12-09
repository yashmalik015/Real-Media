import { lazy, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { MagneticButton, TechnicalTag } from './AWPrimitives.jsx';
import { ScrollShowcaseShell } from './ScrollShowcaseShell.jsx';

const ProductsScene3D = lazy(() => import('../three/ProductsScene3D.jsx'));

const PROPRIETARY_PRODUCTS = [
  {
    id: 'aw-crm',
    name: 'Assets Weber CRM',
    category: 'Customer Operations',
    status: 'In Development',
    description:
      'Manage client leads, automated WhatsApp follow-ups, quotes, and billing in one place.',
    features: ['Lead & Quote Tracking', 'Automated Follow-ups', 'Client Portal'],
  },
  {
    id: 'aw-ai-suite',
    name: 'Weber AI Studio',
    category: 'AI Assistant',
    status: 'In Development',
    description:
      'Set up reliable customer support bots and automated internal tasks without complex coding.',
    features: ['WhatsApp AI Agents', 'Document Search', 'Team Alerts'],
  },
  {
    id: 'aw-biz-os',
    name: 'Unified Business OS',
    category: 'Operations Suite',
    status: 'Planned',
    description:
      'All-in-one software connecting team tasks, invoicing, and client project updates.',
    features: ['Task & Team Hub', 'Invoice Tracking', 'Live Project Status'],
  },
  {
    id: 'aw-campus',
    name: 'Campus Manager',
    category: 'Education Software',
    status: 'In Design',
    description:
      'Complete system for schools covering admissions, attendance, classes, and parent updates.',
    features: ['Student Records', 'Attendance & Fees', 'Course Delivery'],
  },
];

export function SoftwareProductsSection({ onOpenProductsPage }) {
  const [selectedId, setSelectedId] = useState('aw-crm');
  const active = PROPRIETARY_PRODUCTS.find((p) => p.id === selectedId) || PROPRIETARY_PRODUCTS[0];

  return (
    <ScrollShowcaseShell
      id="products"
      gradient="radial-gradient(ellipse 62% 60% at 52% 50%, rgba(69, 212, 131, 0.09) 0%, rgba(52, 120, 246, 0.05) 36%, transparent 74%)"
      textSide="left"
      eyebrow="03 // PRODUCTS"
      introTitle="SOFTWARE BUILT IN-HOUSE."
      introAccentWord="IN-HOUSE."
      pinEnd="+=120%"
      SceneComponent={ProductsScene3D}
      sceneProps={{ alignRight: true }}
    >
      <TechnicalTag tone="red">03 // PRODUCTS</TechnicalTag>

      <h2 className="aw-section-title">
        SOFTWARE BUILT <span style={{ color: '#FF174F' }}>IN-HOUSE.</span>
      </h2>

      <p className="aw-section-body">
        Our own software products built by the Assets Weber team—helping companies track leads,
        run teams, and save time every day.
      </p>

      {/* Clean Product Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {PROPRIETARY_PRODUCTS.map((p) => {
          const selected = p.id === active.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              style={{
                padding: '8px 13px',
                borderRadius: 5,
                fontFamily: 'var(--aw-font-mono)',
                fontSize: '0.7rem',
                fontWeight: 600,
                backgroundColor: selected ? '#FF174F' : 'rgba(17, 17, 22, 0.55)',
                border: `1px solid ${selected ? '#FF174F' : 'rgba(255,255,255,0.1)'}`,
                color: selected ? '#FFFFFF' : '#92929B',
                cursor: 'pointer',
              }}
            >
              {p.name}
            </button>
          );
        })}
      </div>

      {/* Single Product Summary Card */}
      <div
        className="aw-card"
        style={{
          padding: '18px 20px',
          marginBottom: 22,
          maxWidth: 490,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
            gap: 8,
          }}
        >
          <span
            style={{
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.68rem',
              color: '#92929B',
            }}
          >
            {active.category.toUpperCase()}
          </span>
          <span
            style={{
              padding: '3px 8px',
              borderRadius: 3,
              fontFamily: 'var(--aw-font-mono)',
              fontSize: '0.64rem',
              color: active.status === 'In Development' ? '#FF174F' : '#92929B',
              backgroundColor:
                active.status === 'In Development'
                  ? 'rgba(255,23,79,0.14)'
                  : 'rgba(255,255,255,0.04)',
              border: `1px solid ${
                active.status === 'In Development'
                  ? 'rgba(255,23,79,0.38)'
                  : 'rgba(255,255,255,0.12)'
              }`,
            }}
          >
            {active.status}
          </span>
        </div>

        <h3
          style={{
            fontFamily: 'var(--aw-font-display)',
            fontSize: '1.75rem',
            color: '#FFFFFF',
            margin: '0 0 8px',
          }}
        >
          {active.name}
        </h3>
        <p
          style={{
            margin: '0 0 12px',
            fontSize: '0.88rem',
            lineHeight: 1.52,
            color: '#B4B4BE',
          }}
        >
          {active.description}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {active.features.map((f) => (
            <span
              key={f}
              style={{ fontFamily: 'var(--aw-font-mono)', fontSize: '0.68rem', color: '#FFFFFF' }}
            >
              • {f}
            </span>
          ))}
        </div>
      </div>

      <div>
        <MagneticButton variant="primary" onClick={onOpenProductsPage}>
          <span>VIEW ALL PRODUCTS</span>
          <ArrowUpRight size={15} />
        </MagneticButton>
      </div>
    </ScrollShowcaseShell>
  );
}

export default SoftwareProductsSection;
