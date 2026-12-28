import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { closeOverlay, openCertificate } from '../../lib/overlays';
import { askQuestion, chat, MAX_QUESTION_LENGTH } from '../../lib/portfolioChat';
import { getProjectPath, navigate } from '../../lib/projectRoutes';
import { toProjectSlug } from '../../lib/projectSlug';
import { goToSection } from '../../lib/scrollControl';
import { useModal } from './useModal';

const SUGGESTIONS = [
  'Has Mahim worked with Supabase?',
  'Which hackathons did Mahim win?',
  'What embedded systems work is there?',
  'What is DhakaPath?',
];

const SECTIONS: Record<string, { id: string; label: string }> = {
  contact: { id: 'contact', label: 'Contact form' },
  education: { id: 'education', label: 'Education' },
  achievements: { id: 'achievements', label: 'Achievements' },
  certificates: { id: 'certificates', label: 'All certificates' },
  skills: { id: 'skills', label: 'Skills' },
  projects: { id: 'projects', label: 'All projects' },
};

const PortfolioChat = () => {
  const { projects, certificates, achievements, skills } = usePortfolioData();
  const { messages, isAsking } = chat.use();
  const [question, setQuestion] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useModal(panelRef);

  useEffect(() => {
    // On a touch screen this would open the keyboard before the visitor has seen anything.
    if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true });

    // Phone keyboards cover the bottom of the page instead of making it shorter.
    const view = window.visualViewport;
    if (!view) return;
    const makeRoom = () => {
      const covered = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      panelRef.current?.style.setProperty('--keyboard', `${Math.round(covered)}px`);
    };
    makeRoom();
    view.addEventListener('resize', makeRoom);
    view.addEventListener('scroll', makeRoom);
    return () => {
      view.removeEventListener('resize', makeRoom);
      view.removeEventListener('scroll', makeRoom);
    };
  }, []);

  // A new question or answer scrolls into view, starting with its first line.
  useEffect(() => {
    const log = logRef.current;
    const last = log?.querySelector<HTMLElement>('[data-last]');
    if (log && last) log.scrollTop = last.offsetTop - log.offsetTop - 14;
  }, [messages, isAsking]);

  const ask = (text: string) => {
    if (!text.trim() || isAsking) return;
    setQuestion('');
    void askQuestion(text, { projects, certificates, achievements, skills });
  };

  const handleClose = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    inputRef.current?.blur();
    closeOverlay();
  };

  const leaveFor = (go: () => void) => {
    // The page has to be usable again before it can scroll or take focus.
    flushSync(closeOverlay);
    go();
  };

  /** Turns the titles an answer names into buttons. Anything this site does not have is left out. */
  const getLinks = (sources: string[]) =>
    [...new Set(sources)].flatMap((source) => {
      const name = source.trim().toLowerCase();
      const project = projects.find((item) => item.title.toLowerCase() === name);
      if (project) {
        const path = getProjectPath(toProjectSlug(project.title));
        return [{ label: project.title, go: () => leaveFor(() => navigate(path)) }];
      }
      const certificate = certificates.find((item) => item.title.toLowerCase() === name);
      if (certificate) {
        return [{ label: certificate.title, go: () => leaveFor(() => void openCertificate(certificate)) }];
      }
      const section = SECTIONS[name];
      return section ? [{ label: section.label, go: () => leaveFor(() => goToSection(section.id)) }] : [];
    });

  return (
    <div
      className="chat"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chat-title"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        closeOverlay();
      }}
    >
      <div className="overlay-scrim chat-scrim" onClick={handleClose} />

      <div className="chat-panel" ref={panelRef} tabIndex={-1}>
        <header className="chat-header">
          <div>
            <h2 id="chat-title" className="chat-title">
              Rio
            </h2>
            <p className="chat-subtitle">Mahim&apos;s AI assistant · projects, CV &amp; certificates</p>
          </div>
          <button
            type="button"
            className="chat-close"
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse' || e.button === 0) e.preventDefault();
            }}
            onClick={handleClose}
            aria-label="Close Rio"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <div className="chat-log" ref={logRef} role="log" aria-label="Conversation" tabIndex={0}>
          {messages.length === 0 && (
            <div className="chat-start">
              <p>Ask Rio about a skill, a project or an award. For example:</p>
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" className="chat-suggestion" onClick={() => ask(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          {messages.map((message, index) => {
            const links = getLinks(message.sources ?? []);
            const isLast = index === messages.length - 1 && !isAsking;
            return (
              <div key={message.id} className={`chat-message chat-message--${message.role}`} data-last={isLast || undefined}>
                {message.note && <p className="chat-note">{message.note}</p>}
                <p className="chat-bubble">
                  <span className="sr-only">{message.role === 'user' ? 'You: ' : 'Rio: '}</span>
                  {message.text}
                </p>
                {links.length > 0 && (
                  <div className="chat-links">
                    {links.map((link) => (
                      <button key={link.label} type="button" className="chat-link" onClick={link.go}>
                        <span>{link.label}</span>
                        <span aria-hidden="true">&rarr;</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isAsking && (
            <div className="chat-message chat-message--assistant" data-last>
              <p className="chat-bubble chat-thinking">
                <span className="sr-only">Rio is looking through the portfolio</span>
                <i aria-hidden="true" />
                <i aria-hidden="true" />
                <i aria-hidden="true" />
              </p>
            </div>
          )}
        </div>

        <form
          className="chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
        >
          <textarea
            ref={inputRef}
            className="chat-input"
            rows={1}
            maxLength={MAX_QUESTION_LENGTH}
            placeholder="Ask Rio a question..."
            aria-label="Your question"
            enterKeyHint="send"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              ask(question);
            }}
          />
          <button type="submit" className="chat-send" disabled={!question.trim() || isAsking} aria-label="Send question">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        </form>
        <p className="chat-privacy">
          Rio can make mistakes. Questions go to Google Gemini, so leave out private details.
        </p>
      </div>
    </div>
  );
};

export default PortfolioChat;
