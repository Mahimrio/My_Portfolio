import { useEffect, useState } from 'react';
import brandLogo from '../assets/logo.png';

const Loader = ({ onComplete }: { onComplete: () => void }) => {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setFadeOut(true);
          setTimeout(onComplete, 800);
          return 100;
        }
        // Accelerate towards the end
        const increment = prev < 70 ? Math.random() * 8 + 2 : Math.random() * 3 + 1;
        return Math.min(prev + increment, 100);
      });
    }, 60);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className={`loader-overlay ${fadeOut ? 'loader-fade-out' : ''}`}>
      <div className="loader-content">
        <div className="loader-brand">
          <img src={brandLogo} alt="" className="brand-logo-mark brand-logo-mark--loader" aria-hidden="true" />
          <h1 className="loader-logo">
            Rianto<span className="brand-logo-accent">.dev</span>
          </h1>
        </div>
        <div className="loader-bar-track">
          <div className="loader-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="loader-percent">{Math.round(progress)}%</span>
      </div>
    </div>
  );
};

export default Loader;
