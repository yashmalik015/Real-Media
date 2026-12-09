import { lazy } from 'react';
import { Mail } from 'lucide-react';
import { TechnicalTag } from '../AWPrimitives.jsx';
import { ScrollShowcaseShell } from '../ScrollShowcaseShell.jsx';

const ContactScene3D = lazy(() => import('../../three/ContactScene3D.jsx'));

export function ContactPage({ children }) {
  return (
    <div className="aw-grid-bg" style={{ backgroundColor: '#050505', minHeight: '100dvh' }}>
      <ScrollShowcaseShell
        id="contact-hero"
        isPageHero={true}
        textSide="left"
        eyebrow="CONTACT US"
        introTitle="LET'S BUILD SOMETHING GREAT TOGETHER."
        introAccentWord="SOMETHING"
        pinEnd="+=105%"
        gradient="radial-gradient(ellipse 62% 60% at 52% 48%, rgba(0,213,255,0.1) 0%, rgba(52,120,246,0.05) 36%, transparent 74%)"
        SceneComponent={ContactScene3D}
        sceneProps={{ alignRight: true }}
      >
        <TechnicalTag tone="red">
          <Mail size={12} />
          <span>CONTACT US</span>
        </TechnicalTag>
        <h1
          className="aw-section-title"
          style={{ fontSize: 'clamp(2.8rem, 4.9vw, 4.6rem)' }}
        >
          LET&apos;S BUILD <span style={{ color: '#FF174F' }}>SOMETHING</span> GREAT TOGETHER.
        </h1>
        <p className="aw-section-body" style={{ marginBottom: 0 }}>
          Tell us what you want to create, your timeline, and your goals. We&apos;ll reply
          with a clear plan and transparent pricing.
        </p>
      </ScrollShowcaseShell>

      <div>{children}</div>
    </div>
  );
}

export default ContactPage;
