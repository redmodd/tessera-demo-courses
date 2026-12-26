<figure class="diagram">
  <svg viewBox="0 0 360 230" role="img" aria-labelledby="jup-title jup-desc">
    <title id="jup-title">Jupiter's distance as the area of a trapezoid</title>
    <desc id="jup-desc">
      A graph with time along the bottom, from day 0 to day 60, and Jupiter's
      daily speed up the side. The speed falls in a straight line. The shaded
      trapezoid beneath that line is the distance Jupiter travels.
    </desc>

    <path class="area" d="M 45 55 L 325 100 L 325 200 L 45 200 Z" />
    <line class="speed" x1="45" y1="55" x2="325" y2="100" />
    <path class="axes" d="M 45 20 L 45 200 L 345 200" />

    <text x="215" y="58" text-anchor="middle" class="speed-label">
      Jupiter slows down
    </text>
    <text x="185" y="150" text-anchor="middle" class="area-label">
      Area = distance
    </text>
    <text x="45" y="220" text-anchor="middle">Day 0</text>
    <text x="325" y="220" text-anchor="middle">Day 60</text>
    <text x="185" y="220" text-anchor="middle">Time</text>
    <text transform="translate(28 128) rotate(-90)" text-anchor="middle">
      Speed
    </text>
  </svg>

  <figcaption>
    <strong>Speed against time makes a trapezoid</strong>, and its area is how
    far Jupiter moves.
    <span class="note">A modern sketch of the calculation, not to scale.</span>
  </figcaption>
</figure>

<style>
  .diagram {
    margin: 2rem 0;
    padding: 1.5rem;
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(122, 162, 255, 0.18);
    border-radius: 14px;
  }
  svg {
    display: block;
    width: 100%;
    max-width: 480px;
    height: auto;
    margin: 0 auto;
  }
  text {
    fill: var(--tessera-text-light);
    font-size: 14px;
  }
  .area {
    fill: var(--planet-accent);
    opacity: 0.22;
  }
  .speed {
    stroke: var(--planet-accent);
    stroke-width: 3;
  }
  .axes {
    fill: none;
    stroke: rgba(255, 255, 255, 0.5);
    stroke-width: 1.5;
  }
  .speed-label {
    fill: var(--planet-accent);
  }
  .area-label {
    fill: var(--tessera-text);
    font-size: 16px;
    font-weight: 500;
  }

  figcaption {
    margin-top: 1rem;
    font-size: 0.9rem;
    color: var(--tessera-text-light);
    line-height: 1.55;
  }
  figcaption strong {
    color: var(--tessera-text);
    font-weight: 500;
  }
  .note {
    font-style: italic;
  }
</style>
