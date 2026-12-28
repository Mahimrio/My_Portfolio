import React, { useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import { SECTION_TITLES } from '../../data/sectionTitles';
import Card from '../ui/Card';
import Input from '../ui/Input';
import FoldSend, { type FoldSendHandle } from '../ui/FoldSend';

// ─── Icon Components ──────────────────────────────────────────────────────────
const EmailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

const PhoneIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.11 12 19.79 19.79 0 0 1 1.04 3.34 2 2 0 0 1 3 1.22h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);

const LocationIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const UniversityIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
    <path d="M6 12v5c3 3 9 3 12 0v-5" />
  </svg>
);

// ─── Data ─────────────────────────────────────────────────────────────────────
const contactInfo = [
  { icon: <EmailIcon />, label: 'Email', value: 'rockrianto231@gmail.com', href: 'mailto:rockrianto231@gmail.com' },
  { icon: <PhoneIcon />, label: 'Phone', value: '+880 1609302952', href: 'tel:+8801609302952' },
  { icon: <LocationIcon />, label: 'Location', value: 'Dhaka, Bangladesh', href: null },
  { icon: <UniversityIcon />, label: 'University Email', value: <>mahim.cse.20230104015@<wbr />aust.edu</>, href: 'mailto:mahim.cse.20230104015@aust.edu' },
];

// ─── Component ────────────────────────────────────────────────────────────────
const ContactSection = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const foldSendRef = useRef<FoldSendHandle>(null);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [formData, setFormData] = useState({
    user_name: '',
    user_email: '',
    user_phone: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    };
  }, []);

  const scheduleStatusReset = (ms: number) => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    statusTimerRef.current = setTimeout(() => setStatus('idle'), ms);
  };

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));

  const validateForm = () => {
    if (!formRef.current) return false;
    return formRef.current.reportValidity();
  };

  const sendEmail = async (): Promise<void> => {
    if (!formRef.current) throw new Error('Contact form unavailable.');
    setStatus('sending');

    const serviceID  = import.meta.env.VITE_EMAILJS_SERVICE_ID  || '';
    const templateID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
    const publicKey  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY  || '';

    if (!serviceID || !templateID || !publicKey) {
      if (import.meta.env.DEV) console.warn('EmailJS keys missing. Configure your .env file.');
      throw new Error('EmailJS configuration missing.');
    }

    await emailjs.sendForm(serviceID, templateID, formRef.current, publicKey);
  };

  const handleSendSuccess = () => {
    setStatus('success');
    setFormData({ user_name: '', user_email: '', user_phone: '', subject: '', message: '' });
    scheduleStatusReset(5000);
  };

  const handleSendError = (err: unknown) => {
    if (import.meta.env.DEV) console.error('EmailJS Error:', err);
    setStatus('error');
    scheduleStatusReset(5000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    foldSendRef.current?.trigger();
  };

  return (
    <section id="contact" className="content-section">
      <RevealHeading title={SECTION_TITLES.contact} className="section-title" align="center" />

      <div className="contact-layout">

        {/* ── Left panel: Contact Info ── */}
        <Reveal direction="right" fullHeight>
          <div className="contact-left-panel" data-glow>
            <h3 className="contact-left-heading">Contact Information</h3>
            <p className="contact-left-sub">
              Fill up the form and I'll get back to you within 24 hours. Or reach me directly below.
            </p>

            <div className="contact-left-items">
              {contactInfo.map((item, i) => (
                <div key={i} className="contact-left-item">
                  <div className="contact-left-icon-box">{item.icon}</div>
                  <div>
                    <p className="contact-left-text-label">{item.label}</p>
                    <p className="contact-left-text-value">
                      {item.href ? (
                        <a href={item.href}>{item.value}</a>
                      ) : (
                        item.value
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* ── Right panel: Form ── */}
        <Reveal direction="left" delay={0.1} fullHeight>
          <Card className="contact-form-card">
            <h3 style={{ marginBottom: '1.25rem', color: 'var(--primary-accent)', fontSize: '1.1rem' }}>
              Send me a message
            </h3>

            <form ref={formRef} onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>

              {/* Row 1: Name + Email */}
              <div className="contact-form-row">
                <Input
                  name="user_name"
                  label="Name"
                  placeholder="Your name"
                  required
                  value={formData.user_name}
                  onChange={handleChange('user_name')}
                />
                <Input
                  name="user_email"
                  type="email"
                  label="Email"
                  placeholder="your@email.com"
                  required
                  value={formData.user_email}
                  onChange={handleChange('user_email')}
                />
              </div>

              {/* Row 2: Phone + Subject */}
              <div className="contact-form-row">
                <Input
                  name="user_phone"
                  label="Phone (optional)"
                  placeholder="+880..."
                  value={formData.user_phone}
                  onChange={handleChange('user_phone')}
                />
                <Input
                  name="subject"
                  label="Subject"
                  placeholder="Project inquiry..."
                  value={formData.subject}
                  onChange={handleChange('subject')}
                />
              </div>

              {/* Message */}
              <div className="ui-input-wrapper">
                <label className="ui-label" htmlFor="message">Message</label>
                <textarea
                  name="message"
                  id="message"
                  className="ui-input"
                  rows={5}
                  placeholder="Hello, I'd like to work with you..."
                  required
                  value={formData.message}
                  style={{ resize: 'vertical' }}
                  onChange={handleChange('message')}
                />
              </div>

              {/* Submit */}
              <div className="contact-submit-row" aria-live="polite">
                <FoldSend
                  ref={foldSendRef}
                  onBeforeSend={validateForm}
                  onSend={sendEmail}
                  onSuccess={handleSendSuccess}
                  onError={handleSendError}
                  label="Send message"
                  pendingLabel="Sending"
                  successLabel="Sent"
                  retryLabel="Try again"
                  background="#152238"
                  color="#fafafa"
                  successColor="#8cd8b6"
                  errorColor="#f29b91"
                  width={184}
                  height={50}
                  radius={14}
                  foldDuration={480}
                  flightDuration={570}
                  resetDelay={1700}
                />

                {status === 'success' && (
                  <p className="form-status-success">
                    ✅ Message sent! I'll reply soon.
                  </p>
                )}
                {status === 'error' && (
                  <p className="form-status-error">
                    ⚠️ Something went wrong. Please email me directly.
                  </p>
                )}
              </div>
            </form>
          </Card>
        </Reveal>

      </div>
    </section>
  );
};

export default ContactSection;
