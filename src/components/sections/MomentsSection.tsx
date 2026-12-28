import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import ScrollTrigger from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Reveal from '../animations/Reveal';
import RevealHeading from '../animations/RevealHeading';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { MOMENTS, type Moment } from '../../data/moments';
import { SECTION_TITLES } from '../../data/sectionTitles';
import { preloadCaseStudy } from '../../lib/caseStudies';
import { getCertificateThumb } from '../../lib/certificateImages';
import { openCertificate, preloadCertificateViewer } from '../../lib/overlays';
import { getProjectPath } from '../../lib/projectRoutes';

const COUNT = MOMENTS.length;
/** Prints that can be seen under the top one. */
const VISIBLE_UNDER = 3;
/** How far a print must be pulled, in pixels, to leave the pile. */
const PULL = 70;

/** Where a print lies: on top, under it, at the bottom, or already dealt off to the left. */
const getPlace = (depth: number): string => {
  if (depth === 0) return 'is-top';
  if (depth === COUNT - 1) return 'is-dealt';
  return depth <= VISIBLE_UNDER ? 'is-under' : 'is-bottom';
};

/** A pile of prints to deal through by dragging, with the story beside it and a line of dates below. */
const MomentsSection = () => {
  const { certificates } = usePortfolioData();
  const [active, setActive] = useState(0);
  const [isFanned, setIsFanned] = useState(false);
  const [pull, setPull] = useState<number | null>(null);
  const startRef = useRef<{ x: number; pointer: number } | null>(null);
  const wasPulledRef = useRef(false);
  const pileRef = useRef<HTMLDivElement>(null);

  // The pile lies square and fans out once it is well on the screen.
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: pileRef.current,
      start: 'top 65%',
      once: true,
      onEnter: () => setIsFanned(true),
    });
  });

  const step = (by: number) => setActive((current) => (current + by + COUNT) % COUNT);

  const findCertificate = (moment: Moment) =>
    certificates.find((item) => item.image && moment.certificate.test(item.title));

  const showCertificate = (moment: Moment) => {
    const certificate = findCertificate(moment);
    const image = pileRef.current?.querySelector<HTMLElement>('.moment-print.is-top img') ?? null;
    // A photo is another picture than the certificate, so the viewer cannot grow out of it.
    if (certificate) void openCertificate(certificate, moment.photo ? null : image);
  };

  const onPointerDown = (e: PointerEvent) => {
    wasPulledRef.current = false;
    if (e.button !== 0) return;
    startRef.current = { x: e.clientX, pointer: e.pointerId };
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const start = startRef.current;
    if (!start || start.pointer !== e.pointerId) return;
    const distance = e.clientX - start.x;
    if (!wasPulledRef.current) {
      if (Math.abs(distance) < 6) return;
      wasPulledRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setPull(distance);
  };
  const release = (isCancelled: boolean) => {
    startRef.current = null;
    if (pull === null) return;
    if (!isCancelled && Math.abs(pull) > PULL) step(pull < 0 ? 1 : -1);
    setPull(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
  };

  return (
    <section id="moments" className="content-section">
      <RevealHeading title={SECTION_TITLES.moments} className="section-title" />

      <Reveal>
        <div className="moments">
          <div className="moments-stories">
            {MOMENTS.map((moment, index) => (
              <article
                key={moment.id}
                className={`moment-story ${index === active ? 'is-on' : ''}`}
                inert={index !== active}
              >
                <p className="moment-date">
                  <strong>{moment.day}</strong> {moment.month}
                </p>
                <h3>{moment.title}</h3>
                <p>{moment.text}</p>
                <p className="moment-host">Hosted by {moment.host}</p>
                <div className="moment-actions">
                  {findCertificate(moment) && (
                    <button
                      type="button"
                      onPointerEnter={preloadCertificateViewer}
                      onFocus={preloadCertificateViewer}
                      onClick={() => showCertificate(moment)}
                    >
                      See the certificate
                    </button>
                  )}
                  {moment.project && (
                    <a
                      href={getProjectPath(moment.project.slug)}
                      data-cursor-label="Open"
                      onPointerEnter={() => preloadCaseStudy(moment.project!.slug)}
                      onFocus={() => preloadCaseStudy(moment.project!.slug)}
                    >
                      {moment.project.title} <span aria-hidden="true">→</span>
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="moments-table">
            <div
              ref={pileRef}
              className={`moments-pile ${isFanned ? 'is-fanned' : ''} ${pull !== null ? 'is-pulled' : ''}`}
              style={{ '--pull': `${pull ?? 0}px`, '--lean': `${(pull ?? 0) / 28}deg` } as CSSProperties}
              onKeyDown={onKeyDown}
            >
              {MOMENTS.map((moment, index) => {
                const depth = (index - active + COUNT) % COUNT;
                const isTop = depth === 0;
                return (
                  <button
                    key={moment.id}
                    type="button"
                    className={`moment-print ${getPlace(depth)}`}
                    style={{ '--depth': depth, zIndex: depth === COUNT - 1 ? COUNT + 1 : COUNT - depth } as CSSProperties}
                    tabIndex={isTop ? 0 : -1}
                    aria-hidden={!isTop}
                    aria-label={`${moment.title}: ${moment.result}. Show the next moment`}
                    data-cursor-label="Drag"
                    onPointerDown={isTop ? onPointerDown : undefined}
                    onPointerMove={isTop ? onPointerMove : undefined}
                    onPointerUp={isTop ? () => release(false) : undefined}
                    onPointerCancel={isTop ? () => release(true) : undefined}
                    onClick={() => {
                      if (!wasPulledRef.current) step(1);
                      wasPulledRef.current = false;
                    }}
                  >
                    <img
                      src={
                        moment.photo
                          ? `${import.meta.env.BASE_URL}${moment.photo}`
                          : getCertificateThumb(moment.certificateImage)
                      }
                      alt=""
                      width={1000}
                      height={707}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <span className="moment-caption">{moment.result}</span>
                  </button>
                );
              })}
            </div>
            <p className="moments-hint" aria-hidden="true">Drag the top print, or click it</p>
          </div>

          <div className="moments-line" role="group" aria-label="Choose a moment">
            {MOMENTS.map((moment, index) => (
              <button
                key={moment.id}
                type="button"
                className={index === active ? 'is-on' : ''}
                aria-pressed={index === active}
                aria-label={`${moment.title}, ${moment.day} ${moment.month}`}
                onClick={() => setActive(index)}
              >
                <i aria-hidden="true" />
                <span>{moment.short}</span>
              </button>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
};

export default MomentsSection;
