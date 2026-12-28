import { useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { CONTACT_EMAIL, DOCUMENTS, SOCIAL_LINKS } from '../../data/siteLinks';
import { getCertificateKey } from '../../lib/certificateImages';
import { triggerFileDownload } from '../../lib/downloadFile';
import { closeOverlay, openCertificate, openChat } from '../../lib/overlays';
import { getProjectPath, navigate } from '../../lib/projectRoutes';
import { toProjectSlug } from '../../lib/projectSlug';
import { goToSection } from '../../lib/scrollControl';
import { toggleTheme, useTheme } from '../../lib/theme';
import ThemeIcon from '../ui/ThemeIcon';
import { useModal } from './useModal';

const ICON_PATHS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4',
  chat: 'M20 11.5a8 8 0 0 1-8 8c-1.4 0-2.7-.3-3.8-.9L4 20l1.4-4A8 8 0 1 1 20 11.5Z',
  download: 'M12 3v12m-5-5 5 5 5-5M4 20h16',
  mail: 'M4 5h16v14H4zM4 7l8 6 8-6',
  pause: 'M9 5v14M15 5v14',
  play: 'M7 5v14l11-7Z',
  project: 'M4 4h16v16H4zM4 9h16M9 20V9',
  section: 'M4 9h16M4 15h16M10 4 8 20M16 4l-2 16',
  certificate: 'M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM9.5 13 8 21l4-2.5L16 21l-1.5-8',
  link: 'M9 5h10v10M19 5 5 19',
} as const;

type IconName = keyof typeof ICON_PATHS;

const Icon = ({ name }: { name: IconName }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ICON_PATHS[name]} />
  </svg>
);

interface Command {
  id: string;
  label: string;
  icon: IconName | 'theme';
  hint?: string;
  /** Other words that should find it. */
  keywords?: string[];
  run: () => void;
  /** Runs without closing the search first. */
  staysOpen?: boolean;
}

interface CommandGroup {
  title: string;
  commands: Command[];
}

const SECTIONS: { id: string; label: string; keywords: string[] }[] = [
  { id: 'hero', label: 'Home', keywords: ['top', 'start'] },
  { id: 'about', label: 'About', keywords: ['who', 'bio', 'interests'] },
  { id: 'education', label: 'Education', keywords: ['university', 'college', 'school', 'aust'] },
  { id: 'skills', label: 'Skills', keywords: ['tech stack', 'languages', 'frameworks', 'tools'] },
  { id: 'achievements', label: 'Achievements', keywords: ['awards', 'hackathons', 'prizes'] },
  { id: 'projects', label: 'Projects', keywords: ['work', 'case studies'] },
  { id: 'research', label: 'Research', keywords: ['papers', 'publications', 'explainable ai', 'maternal health', 'thesis', 'aegis-edge'] },
  { id: 'certificates', label: 'Certificates', keywords: ['certifications', 'courses'] },
  { id: 'moments', label: 'Moments', keywords: ['events', 'photos', 'timeline'] },
  { id: 'contact', label: 'Contact', keywords: ['message', 'email', 'phone', 'hire'] },
];

const PROFILES: { label: string; url: string }[] = [
  { label: 'LinkedIn', url: SOCIAL_LINKS.linkedin },
  { label: 'GitHub', url: SOCIAL_LINKS.github },
  { label: 'WhatsApp', url: SOCIAL_LINKS.whatsapp },
  { label: 'Facebook', url: SOCIAL_LINKS.facebook },
  { label: 'Instagram', url: SOCIAL_LINKS.instagram },
];

/** 0 when it does not match. Names that start with the search come first, then names that contain it. */
const rankCommand = (command: Command, words: string[]): number => {
  const label = command.label.toLowerCase();
  const text = [label, ...(command.keywords ?? [])].join(' ').toLowerCase();
  if (!words.every((word) => text.includes(word))) return 0;
  if (label.startsWith(words[0])) return 3;
  return words.every((word) => label.includes(word)) ? 2 : 1;
};

/** Shows why a result matched when its name does not say so, such as "React 18" for a project. */
const getHint = (command: Command, words: string[]): string | undefined => {
  const label = command.label.toLowerCase();
  if (words.length === 0 || words.every((word) => label.includes(word))) return command.hint;
  const matches = command.keywords?.filter((keyword) => keyword.toLowerCase().includes(words[0])) ?? [];
  // The shortest is the closest: "React 19" rather than "React Hook Form".
  return matches.sort((a, b) => a.length - b.length)[0] ?? command.hint;
};

interface QuickSearchProps {
  motionPaused: boolean;
  onToggleMotion: () => void;
}

const QuickSearch = ({ motionPaused, onToggleMotion }: QuickSearchProps) => {
  const { projects, certificates } = usePortfolioData();
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [emailCopied, setEmailCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useModal(inputRef);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setEmailCopied(true);
      window.setTimeout(closeOverlay, 1100);
    } catch {
      // No clipboard access: open the mail app instead.
      closeOverlay();
      window.open(`mailto:${CONTACT_EMAIL}`, '_self');
    }
  };

  const groups: CommandGroup[] = [
    {
      title: 'Quick actions',
      commands: [
        {
          id: 'chat',
          label: 'Ask Rio a question',
          icon: 'chat',
          hint: 'AI',
          keywords: ['rio', 'chat', 'assistant', 'portfolio', 'help'],
          run: openChat,
        },
        {
          id: 'resume',
          label: 'Download resume',
          icon: 'download',
          hint: 'PDF',
          run: () => void triggerFileDownload(DOCUMENTS.resume.href, DOCUMENTS.resume.filename),
        },
        {
          id: 'cv',
          label: 'Download CV',
          icon: 'download',
          hint: 'PDF',
          keywords: ['curriculum vitae'],
          run: () => void triggerFileDownload(DOCUMENTS.cv.href, DOCUMENTS.cv.filename),
        },
        {
          id: 'email',
          label: emailCopied ? 'Email address copied' : 'Copy email address',
          icon: 'mail',
          hint: CONTACT_EMAIL,
          keywords: ['contact', 'hire'],
          staysOpen: true,
          run: () => void copyEmail(),
        },
        {
          id: 'theme',
          label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
          icon: 'theme',
          keywords: ['theme', 'colour', 'color', 'venom', 'antivenom'],
          run: () => toggleTheme(document.querySelector<HTMLElement>('.theme-toggle')),
        },
        {
          id: 'motion',
          label: motionPaused ? 'Play motion' : 'Pause motion',
          icon: motionPaused ? 'play' : 'pause',
          keywords: ['animation', 'background', 'stop'],
          run: onToggleMotion,
        },
      ],
    },
    {
      title: 'Projects',
      commands: projects.map((project) => {
        const slug = toProjectSlug(project.title);
        return {
          id: `project-${slug}`,
          label: project.title,
          icon: 'project',
          hint: project.subtitle,
          keywords: [...project.tags, project.subtitle, project.role],
          run: () => {
            navigate(getProjectPath(slug));
          },
        };
      }),
    },
    {
      title: 'Go to',
      commands: SECTIONS.map((section) => ({
        id: `section-${section.id}`,
        label: section.label,
        icon: 'section',
        keywords: section.keywords,
        run: () => goToSection(section.id),
      })),
    },
    {
      title: 'Certificates',
      commands: certificates
        .filter((cert) => cert.image)
        .map((cert) => ({
          id: `certificate-${getCertificateKey(cert)}`,
          label: cert.title,
          icon: 'certificate',
          hint: cert.date,
          keywords: [cert.issuer],
          run: () => void openCertificate(cert),
        })),
    },
    {
      title: 'Find me online',
      commands: PROFILES.map((profile) => ({
        id: `profile-${profile.label}`,
        label: profile.label,
        icon: 'link',
        hint: 'New tab',
        keywords: ['social', 'profile'],
        run: () => void window.open(profile.url, '_blank', 'noopener,noreferrer'),
      })),
    },
  ];

  const words = useMemo(() => query.toLowerCase().split(/\s+/).filter(Boolean), [query]);
  const results =
    words.length === 0
      ? groups
      : groups
          .map((group) => {
            const ranked = group.commands
              .map((command) => ({ command, rank: rankCommand(command, words) }))
              .filter((entry) => entry.rank > 0)
              .sort((a, b) => b.rank - a.rank);
            return {
              title: group.title,
              commands: ranked.map((entry) => entry.command),
              best: ranked[0]?.rank ?? 0,
            };
          })
          .filter((group) => group.commands.length > 0)
          .sort((a, b) => b.best - a.best);

  const flat = results.flatMap((group) => group.commands);
  const activeCommand = flat[Math.min(active, flat.length - 1)];

  const runCommand = (command: Command) => {
    // The page has to be usable again before a command scrolls it or moves focus.
    if (!command.staysOpen) flushSync(closeOverlay);
    command.run();
  };

  const moveTo = (index: number) => {
    const next = (index + flat.length) % flat.length;
    setActive(next);
    listRef.current
      ?.querySelector(`[data-command="${CSS.escape(flat[next].id)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeOverlay();
      return;
    }
    if (flat.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveTo(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveTo(active - 1);
    } else if (e.key === 'Enter' && e.target === inputRef.current) {
      e.preventDefault();
      runCommand(activeCommand);
    }
  };

  return (
    <div
      className="quick-search"
      role="dialog"
      aria-modal="true"
      aria-label="Search this site"
      onKeyDown={handleKeyDown}
    >
      <div className="overlay-scrim" onClick={closeOverlay} />

      <div className="quick-search-panel">
        <div className="quick-search-field">
          <Icon name="search" />
          <input
            ref={inputRef}
            type="text"
            className="quick-search-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="quick-search-results"
            aria-activedescendant={activeCommand ? `quick-search-${activeCommand.id}` : undefined}
            aria-autocomplete="list"
            aria-label="Search projects, certificates and actions"
            placeholder="Search projects, skills, certificates..."
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
              listRef.current?.scrollTo({ top: 0 });
            }}
          />
          <button type="button" className="quick-search-close" onClick={closeOverlay} aria-label="Close search">
            Esc
          </button>
        </div>

        <div
          ref={listRef}
          id="quick-search-results"
          className="quick-search-results"
          role="listbox"
          aria-label="Results"
        >
          {results.map((group) => (
            <div key={group.title} role="group" aria-label={group.title}>
              <p className="quick-search-group" aria-hidden="true">
                {group.title}
              </p>
              {group.commands.map((command) => {
                const hint = getHint(command, words);
                const isActive = command === activeCommand;
                return (
                  <div
                    key={command.id}
                    id={`quick-search-${command.id}`}
                    data-command={command.id}
                    className={`quick-search-item ${isActive ? 'is-active' : ''}`}
                    role="option"
                    aria-selected={isActive}
                    onPointerMove={() => {
                      if (!isActive) setActive(flat.indexOf(command));
                    }}
                    onClick={() => runCommand(command)}
                  >
                    {command.icon === 'theme' ? <ThemeIcon theme={theme} /> : <Icon name={command.icon} />}
                    <span className="quick-search-label">{command.label}</span>
                    {hint && <span className="quick-search-hint">{hint}</span>}
                  </div>
                );
              })}
            </div>
          ))}
          {flat.length === 0 && (
            <p className="quick-search-empty">Nothing matches “{query.trim()}”.</p>
          )}
        </div>

        <p className="quick-search-help" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> to move
          </span>
          <span>
            <kbd>Enter</kbd> to open
          </span>
          <span>
            <kbd>Esc</kbd> to close
          </span>
        </p>
        <p className="sr-only" role="status">
          {emailCopied ? 'Email address copied' : words.length > 0 ? `${flat.length} results` : ''}
        </p>
      </div>
    </div>
  );
};

export default QuickSearch;
