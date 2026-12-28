import { useId, useState } from 'react';
import { EXAMPLE_LIMIT, EXAMPLE_SLIP } from '../../data/research';

/** The idea of Aegis-Edge to try: a rule decides, the model words it, and a check catches a changed number. */
const CheckFigure = () => {
  const id = useId();
  const [reading, setReading] = useState(62);
  const [slips, setSlips] = useState(false);

  const isDanger = reading > EXAMPLE_LIMIT;
  const isCaught = isDanger && slips;

  return (
    <div className="research-figure check-figure">
      <div className="research-switch" data-second={slips} role="group" aria-label="What the AI does">
        <button type="button" aria-pressed={!slips} onClick={() => setSlips(false)}>
          AI copies right
        </button>
        <button type="button" aria-pressed={slips} onClick={() => setSlips(true)}>
          AI slips
        </button>
      </div>

      <div className="check-slider">
        <label htmlFor={id}>Gas sensor</label>
        <output htmlFor={id}>{reading} ppm</output>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={reading}
          aria-valuetext={`${reading} ppm`}
          onChange={(e) => setReading(Number(e.target.value))}
        />
      </div>

      <ol className="check-steps">
        <li>
          <span>Rule</span>
          <p>
            {reading} {isDanger ? 'is over' : 'is within'} {EXAMPLE_LIMIT} ppm: <strong>{isDanger ? 'danger' : 'safe'}</strong>
          </p>
        </li>
        <li>
          <span>AI draft</span>
          <p>
            {isDanger ? (
              <>
                “Leave now. Gas is over the{' '}
                <mark className={isCaught ? 'is-wrong' : ''}>{slips ? EXAMPLE_SLIP : EXAMPLE_LIMIT} ppm</mark> limit.”
              </>
            ) : (
              'Not needed'
            )}
          </p>
        </li>
        <li>
          <span>Number check</span>
          <p>
            {!isDanger ? (
              'Not needed'
            ) : isCaught ? (
              <strong className="is-wrong">
                Stopped: {EXAMPLE_SLIP} is not {EXAMPLE_LIMIT}
              </strong>
            ) : (
              <strong>Passed</strong>
            )}
          </p>
        </li>
      </ol>

      <p className="check-output" role="status">
        <small>{isCaught ? 'Worker sees the approved template' : 'Worker sees'}</small>
        {!isDanger
          ? 'All clear.'
          : isCaught
            ? `DANGER: GAS ABOVE ${EXAMPLE_LIMIT} PPM. EVACUATE.`
            : `Leave now. Gas is over the ${EXAMPLE_LIMIT} ppm limit.`}
      </p>

      <p className="research-note">Made-up limit and wording that show the idea, not real safety advice.</p>
    </div>
  );
};

export default CheckFigure;
