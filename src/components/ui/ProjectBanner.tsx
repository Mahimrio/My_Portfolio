import { useEffect, useRef } from 'react';

interface ProjectBannerProps {
  slug: string;
  image: string;
  title: string;
}

/** A project card's picture, with a layer on top that moves and follows the mouse. */
const ProjectBanner = ({ slug, image, title }: ProjectBannerProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isGone = false;
    let remove: (() => void) | undefined;
    // Without this code the picture simply stays still.
    import('../../lib/bannerStage').then(
      ({ addBanner }) => {
        if (!isGone && canvasRef.current) remove = addBanner(canvasRef.current, slug);
      },
      () => undefined
    );
    return () => {
      isGone = true;
      remove?.();
    };
  }, [slug]);

  return (
    <div className="project-card-banner">
      <img
        src={image}
        alt={`${title} visual illustration`}
        className="project-card-banner-img"
        loading="lazy"
      />
      <canvas ref={canvasRef} className="project-card-banner-live" width={0} height={0} aria-hidden="true" />
    </div>
  );
};

export default ProjectBanner;
