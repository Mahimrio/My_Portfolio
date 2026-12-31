import { useState } from 'react';

/** A switch in a browser window that lights a real-looking LED: the web and the hardware side in one click. */
const WireDemo = () => {
  const [isOn, setIsOn] = useState(true);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label="LED on the circuit board, switched from the browser"
      className={`wire-demo ${isOn ? 'is-on' : ''}`}
      data-cursor-label={isOn ? 'Switch off' : 'Switch on'}
      onClick={() => setIsOn((current) => !current)}
    >
      <span className="wire-scene" aria-hidden="true">
        <span className="wire-browser">
          <span className="wire-browser-bar">
            <i />
            <i />
            <i />
          </span>
          <span className="wire-browser-page">
            <b>LED</b>
            <span className="wire-switch">
              <i />
            </span>
          </span>
        </span>

        <span className="wire-line">
          {[0, 1, 2].map((i) => (
            <span key={i} className="wire-signal" style={{ animationDelay: `${i * -0.5}s` }} />
          ))}
        </span>

        <span className="wire-board">
          <svg viewBox="0 0 112 84">
            <rect x="1" y="7" width="110" height="70" rx="8" fill="#0d7a63" />
            <rect x="1" y="7" width="110" height="70" rx="8" fill="none" stroke="#5eead4" strokeOpacity="0.45" />
            <path d="M0 42h22l8-10h14M44 54H30l-6 10M72 32h10l6-8M72 46h20" fill="none" stroke="#5eead4" strokeOpacity="0.55" strokeWidth="1.6" />
            <g fill="#f4c95d">
              {Array.from({ length: 9 }, (_, i) => (
                <g key={i}>
                  <rect x={11 + i * 10.6} y="9.5" width="5" height="5" rx="1" />
                  <rect x={11 + i * 10.6} y="69.5" width="5" height="5" rx="1" />
                </g>
              ))}
            </g>
            <g stroke="#cbd5e1" strokeWidth="2">
              <path d="M47 24v36M54 24v36M61 24v36M68 24v36M40 31h36M40 38h36M40 45h36M40 52h36" />
            </g>
            <rect x="43" y="27" width="30" height="30" rx="3" fill="#111a2c" />
            <text x="58" y="45.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#cbd5e1" fontFamily="var(--font-mono)">
              MCU
            </text>
            <circle cx="95" cy="46" r="7.5" fill="#3b1220" stroke="#fda4af" strokeOpacity="0.6" />
            <g className="wire-led">
              <circle cx="95" cy="46" r="7" fill="#ff4d6d" />
              <circle cx="93" cy="43.5" r="2.2" fill="#ffe4e9" />
            </g>
          </svg>
          <span className="wire-glow" />
        </span>
      </span>

      <span className="wire-log" aria-hidden="true">
        <span>POST /led</span>
        <span>digitalWrite(13, {isOn ? 'HIGH' : 'LOW'})</span>
      </span>
    </button>
  );
};

export default WireDemo;
