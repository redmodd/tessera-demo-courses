<script>
  import { useNavigation, useCompletion, usePersistence } from 'tessera-learn';
  import { onMount, onDestroy } from 'svelte';
  import { planets } from '../planets.js';
  import Starfield from '../Starfield.svelte';
  import Icon from '../Icon.svelte';

  let { planet, chapters, keyDates, revealedCount, children } = $props();

  const completion = useCompletion();
  const visitedStore = usePersistence('explorer:visited');

  $effect(() => {
    if (!planet?.slug || !chapters) return;
    const total = chapters.length;
    const opened = revealedCount ?? total;
    const { slugs = [], sections = {} } = visitedStore.get() ?? {};
    if (slugs.includes(planet.slug)) return;
    if (opened < total) {
      if (sections[planet.slug]?.[0] === opened) return;
      visitedStore.set({
        slugs,
        sections: { ...sections, [planet.slug]: [opened, total] },
      });
      return;
    }
    const { [planet.slug]: _, ...unfinished } = sections;
    visitedStore.set({ slugs: [...slugs, planet.slug], sections: unfinished });
    if (slugs.length + 1 === planets.length) {
      completion.markComplete();
    }
  });
  const totalRevealed = $derived(revealedCount ?? chapters.length);
  const completed = $derived(visitedStore.get()?.slugs ?? []);

  const nav = useNavigation();

  let activeId = $state('');
  $effect(() => {
    if (!activeId && chapters[0]?.id) activeId = chapters[0].id;
  });
  let dateRailOpen = $state(false);

  let activeDateIndex = $state(-1);

  let observer;
  let scrollFrame = 0;

  function updateActiveDate() {
    const triggerY = window.innerHeight * 0.3;
    let last = -1;
    for (let i = 0; i < keyDates.length; i++) {
      const el = document.getElementById(keyDates[i].anchor);
      if (!el) continue;
      const top = el.getBoundingClientRect().top;
      if (top < triggerY) last = i;
      else break;
    }
    activeDateIndex = last;
  }

  function onScroll() {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      updateActiveDate();
    });
  }

  onMount(() => {
    // IntersectionObserver drives the chapter pill highlight; scroll listener
    // drives the date rail. Observing keyDate anchors here would clobber
    // activeId with non-chapter ids and drop the pill highlight mid-scroll.
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) activeId = e.target.id;
        });
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0 },
    );
    chapters.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) observer.observe(el);
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    updateActiveDate();
  });

  onDestroy(() => {
    observer?.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
  });

  // Chapters are revealed progressively, so the observer set up in onMount only
  // sees the chapters present at mount. Re-observe whenever more are revealed,
  // otherwise the nav pill highlight never advances past the first chapter.
  // observe() is idempotent, so re-observing existing elements is harmless.
  $effect(() => {
    if (!observer) return;
    for (let i = 0; i < totalRevealed && i < chapters.length; i++) {
      const el = document.getElementById(chapters[i].id);
      if (el) observer.observe(el);
    }
  });

  // Without an href a locked link is not a tab stop.
  const linkTo = (id, locked) =>
    locked ? { role: 'link', 'aria-disabled': true } : { href: `#${id}` };

  function backToExplorer() {
    nav.goTo('explorer');
  }
</script>

<article
  class="history"
  style="--planet-color: {planet.color}; --planet-accent: {planet.accent};"
>
  <Starfield density="sparse" />

  <header
    class="hero"
    style="background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(5,6,14,0.7) 100%);"
  >
    <div class="hero-bg">
      <span class={['hero-planet', { rings: planet.hasRings }]}></span>
    </div>
    <div class="hero-content">
      <button class="back-link" onclick={backToExplorer}>← Solar system</button>
      <h1>{planet.name}</h1>
      <p class="hero-subtitle">{planet.subtitle}</p>

      <div class="hero-stats">
        {#each planet.stats as stat}
          <div class="hero-stat">
            <span class="hero-stat-value">{stat.value}</span>
            <span class="hero-stat-label">{stat.label}</span>
          </div>
        {/each}
      </div>
    </div>
  </header>

  <nav class="chapter-nav" aria-label="Chapters">
    <ol class="chapter-nav-inner">
      {#each chapters as c, i}
        {const locked = $derived(i >= totalRevealed)}
        <li>
          <a
            class={['pill', { active: activeId === c.id, locked }]}
            {...linkTo(c.id, locked)}
            aria-current={activeId === c.id ? 'location' : undefined}
            onclick={() => !locked && (activeId = c.id)}
          >
            <span class="pill-dot"></span>
            <span class="pill-text">{c.title}</span>
          </a>
        </li>
      {/each}
    </ol>
  </nav>

  <div class="layout">
    <div class="prose">
      {@render children()}
    </div>

    <nav class={['rail', { open: dateRailOpen }]} aria-label="Key dates">
      <button
        class="rail-toggle"
        aria-expanded={dateRailOpen}
        onclick={() => (dateRailOpen = !dateRailOpen)}
      >
        Key dates
        <span class={['rail-toggle-arrow', { rotated: dateRailOpen }]}>▾</span>
      </button>
      <ol class="rail-inner">
        {#each keyDates as d, i}
          {const locked = $derived(
            d.chapterIndex !== undefined && d.chapterIndex >= totalRevealed,
          )}
          <li>
            <a
              class={[
                'rail-item',
                {
                  passed: i <= activeDateIndex,
                  current: i === activeDateIndex,
                  locked,
                },
              ]}
              {...linkTo(d.anchor, locked)}
              aria-current={i === activeDateIndex ? 'location' : undefined}
            >
              <span class="rail-year">{d.year}</span>
              <span class="rail-event">{d.event}</span>
            </a>
          </li>
        {/each}
      </ol>
    </nav>
  </div>

  <footer class="footer">
    <div class="done" role="status">
      {#if completed.includes(planet.slug)}
        <p class="done-title">
          <span class="done-check" aria-hidden="true">✓</span>
          {planet.name} complete
        </p>
        <p>
          {#if completed.length === planets.length}
            All {planets.length} worlds completed. Select Module complete in the corner
            to finish.
          {:else}
            {completed.length} of {planets.length} worlds completed.
          {/if}
        </p>
      {/if}
    </div>
    <button class="back-primary" onclick={backToExplorer}>
      ← Back to the solar system
    </button>
    <p class="cta">
      <span class="rocket"><Icon name="rocket" /></span>
      Try the <strong>Cosmic Challenge</strong>, tap the button in the corner.
    </p>
  </footer>
</article>

<style>
  .history {
    position: relative;
    color: var(--tessera-text);
  }

  :global(.rail-anchor) {
    display: block;
    height: 0;
  }

  /* Clears the sticky chapter nav. */
  .prose :global([id]) {
    scroll-margin-top: 5rem;
  }

  /* :target limits this to in-page links, so changing page still jumps to the top. */
  @media (prefers-reduced-motion: no-preference) {
    :global(html:has(.history :target)) {
      scroll-behavior: smooth;
    }
  }

  :global(.history .name-grid) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 0.85rem;
    margin: 1.5rem 0 2rem;
  }

  .hero {
    position: relative;
    min-height: 60vh;
    padding: 4rem 1.5rem 3rem;
    display: flex;
    align-items: flex-end;
    overflow: hidden;
  }
  .hero-bg {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 8%;
    pointer-events: none;
    overflow: hidden;
  }
  .hero-planet {
    display: block;
    width: 360px;
    height: 360px;
    border-radius: 50%;
    background: radial-gradient(
      circle at 30% 30%,
      var(--planet-accent),
      var(--planet-color) 70%,
      #1a1a2e 110%
    );
    box-shadow:
      0 0 80px rgba(0, 0, 0, 0.5),
      0 0 120px rgba(122, 162, 255, 0.1);
    opacity: 0.7;
    position: relative;
    animation: hero-drift 30s ease-in-out infinite;
  }
  .hero-planet.rings::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: 220%;
    height: 32%;
    transform: translate(-50%, -50%) rotate(-18deg);
    border-radius: 50%;
    border-top: 4px solid rgba(243, 220, 160, 0.5);
    border-bottom: 4px solid rgba(243, 220, 160, 0.5);
  }
  @keyframes hero-drift {
    0%,
    100% {
      transform: translate(0, 0);
    }
    50% {
      transform: translate(-15px, 10px);
    }
  }

  @media (max-width: 800px) {
    .hero-planet {
      width: 220px;
      height: 220px;
      opacity: 0.4;
    }
    .hero-bg {
      padding-right: 0;
      justify-content: center;
    }
  }

  .hero-content {
    position: relative;
    z-index: 2;
    max-width: 1100px;
    margin: 0 auto;
    width: 100%;
  }

  .back-link {
    background: none;
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: var(--tessera-text-light);
    padding: 0.4rem 0.85rem;
    border-radius: 999px;
    font-family: inherit;
    font-size: 0.8rem;
    cursor: pointer;
    margin-bottom: 1.5rem;
    transition:
      color 0.15s,
      border-color 0.15s;
  }
  .back-link:hover {
    color: var(--tessera-text);
    border-color: rgba(122, 162, 255, 0.4);
  }

  .hero h1 {
    font-size: clamp(3rem, 9vw, 6rem);
    font-weight: 200;
    letter-spacing: -0.02em;
    line-height: 1;
    margin: 0 0 0.75rem;
    background: linear-gradient(180deg, #ffffff 0%, var(--planet-accent) 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .hero-subtitle {
    font-size: clamp(1rem, 2vw, 1.25rem);
    color: var(--tessera-text-light);
    font-style: italic;
    margin: 0 0 2rem;
    max-width: 600px;
  }
  .hero-stats {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1.25rem;
    max-width: 900px;
  }
  .hero-stat {
    padding: 0.75rem 0;
    border-top: 1px solid rgba(122, 162, 255, 0.2);
  }
  .hero-stat-value {
    display: block;
    font-size: clamp(1.1rem, 2.4vw, 1.5rem);
    font-weight: 500;
    color: var(--tessera-text);
    line-height: 1.2;
  }
  .hero-stat-label {
    display: block;
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.15em;
    color: var(--tessera-text-light);
    margin-top: 0.25rem;
  }

  .chapter-nav {
    position: sticky;
    top: 0;
    z-index: 500;
    background: rgba(5, 6, 14, 0.85);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid rgba(122, 162, 255, 0.12);
  }
  .chapter-nav-inner {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0.7rem 1.5rem;
    list-style: none;
    display: flex;
    gap: 0.5rem;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .chapter-nav-inner::-webkit-scrollbar {
    display: none;
  }

  .chapter-nav li,
  .rail li {
    margin: 0;
  }

  .pill {
    position: relative;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: transparent;
    border: 1px solid rgba(122, 162, 255, 0.18);
    color: var(--tessera-text-light);
    padding: 0.4rem 0.85rem;
    border-radius: 999px;
    font-family: inherit;
    font-size: 0.85rem;
    cursor: pointer;
    white-space: nowrap;
    transition:
      color 0.15s,
      border-color 0.15s,
      background 0.15s;
  }
  .pill:hover {
    color: var(--tessera-text);
    border-color: rgba(122, 162, 255, 0.4);
  }
  .pill.active {
    color: var(--tessera-text);
    border-color: var(--planet-accent);
    background: rgba(255, 255, 255, 0.04);
  }
  .pill-dot {
    width: 0.4rem;
    height: 0.4rem;
    border-radius: 50%;
    background: var(--planet-accent);
    opacity: 0.4;
  }
  .pill.active .pill-dot {
    opacity: 1;
    box-shadow: 0 0 8px var(--planet-accent);
  }
  .pill.locked {
    opacity: 0.35;
    cursor: not-allowed;
    border-color: rgba(122, 162, 255, 0.08);
  }
  .pill.locked:hover {
    color: var(--tessera-text-light);
    border-color: rgba(122, 162, 255, 0.08);
  }
  .pill.locked .pill-dot {
    opacity: 0.2;
  }

  @media (max-width: 540px) {
    .pill-text {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .pill {
      padding: 0.5rem;
    }
    .pill-dot {
      width: 0.55rem;
      height: 0.55rem;
    }
  }

  .layout {
    max-width: 1100px;
    margin: 0 auto;
    padding: 3rem 1.5rem 2rem;
    display: grid;
    grid-template-columns: 1fr 220px;
    gap: 3rem;
  }

  .prose {
    font-size: 1.08rem;
    line-height: 1.85;
    min-width: 0;
  }
  .prose :global(p) {
    max-width: 60ch;
  }

  .rail {
    position: sticky;
    top: 4.5rem;
    align-self: flex-start;
    max-height: calc(100vh - 6rem);
    overflow-y: auto;
    padding: 0.5rem 0.75rem;
  }
  .rail-toggle {
    display: none;
    width: 100%;
    background: rgba(122, 162, 255, 0.05);
    border: 1px solid rgba(122, 162, 255, 0.2);
    color: var(--tessera-text);
    padding: 0.65rem 0.9rem;
    border-radius: 8px;
    font-family: inherit;
    font-size: 0.85rem;
    cursor: pointer;
    justify-content: space-between;
    align-items: center;
    text-align: left;
  }
  .rail-toggle-arrow {
    transition: transform 0.2s;
  }
  .rail-toggle-arrow.rotated {
    transform: rotate(180deg);
  }

  .rail-inner {
    position: relative;
    margin: 0;
    padding: 0 0 0 1.5rem;
    list-style: none;
  }
  .rail-inner::before {
    content: '';
    position: absolute;
    top: 0.5rem;
    bottom: 0.5rem;
    left: 0.4rem;
    width: 1px;
    background: linear-gradient(
      180deg,
      transparent,
      rgba(122, 162, 255, 0.35),
      transparent
    );
  }
  .rail-item {
    text-decoration: none;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    background: none;
    border: none;
    color: var(--tessera-text-light);
    cursor: pointer;
    text-align: left;
    padding: 0.5rem 0;
    margin-bottom: 0.25rem;
    font-family: inherit;
    position: relative;
    opacity: 0.5;
    transition:
      color 0.2s,
      opacity 0.2s;
  }
  .rail-item::before {
    content: '';
    position: absolute;
    left: -1.32rem;
    top: 0.85rem;
    width: 0.6rem;
    height: 0.6rem;
    border-radius: 50%;
    background: var(--planet-accent);
    opacity: 0.4;
    transition:
      opacity 0.2s,
      transform 0.2s,
      box-shadow 0.2s,
      background 0.2s;
  }
  .rail-item:hover {
    color: var(--tessera-text);
    opacity: 1;
  }
  .rail-item:hover::before {
    opacity: 1;
    transform: scale(1.3);
  }

  .rail-item.passed {
    opacity: 1;
    color: var(--tessera-text);
  }
  .rail-item.passed::before {
    opacity: 1;
  }

  .rail-item.current::before {
    transform: scale(1.5);
    box-shadow:
      0 0 0 4px rgba(255, 255, 255, 0.08),
      0 0 12px var(--planet-accent);
  }
  .rail-item.current .rail-year {
    color: #fff;
  }
  .rail-item.locked {
    opacity: 0.25;
    cursor: not-allowed;
  }
  .rail-item.locked:hover {
    opacity: 0.25;
    color: var(--tessera-text-light);
  }
  .rail-item.locked:hover::before {
    transform: none;
  }

  .rail-year {
    font-size: 0.8rem;
    color: var(--planet-accent);
    font-weight: 500;
    transition: color 0.2s;
  }
  .rail-event {
    font-size: 0.8rem;
    line-height: 1.35;
  }

  @media (max-width: 900px) {
    .layout {
      grid-template-columns: 1fr;
      gap: 1rem;
    }
    .rail {
      position: relative;
      top: auto;
      max-height: none;
      overflow: visible;
    }
    .rail-toggle {
      display: flex;
    }
    .rail-inner {
      max-height: 0;
      padding-right: 0.5rem;
      overflow: hidden;
      visibility: hidden;
      transition:
        max-height 0.3s ease,
        visibility 0.3s;
    }
    .rail.open .rail-inner {
      max-height: 1000px;
      padding-top: 0.75rem;
      visibility: visible;
    }
  }

  .footer {
    max-width: 1100px;
    margin: 0 auto;
    padding: 3rem 1.5rem 5rem;
    text-align: center;
    border-top: 1px solid rgba(122, 162, 255, 0.1);
  }
  .done p {
    margin: 0 0 2rem;
    font-size: 0.9rem;
    color: var(--tessera-text-light);
  }
  .done .done-title {
    margin-bottom: 0.25rem;
    font-size: 1.25rem;
    color: var(--tessera-text);
  }
  .done-check {
    color: #4ade80;
    font-weight: 700;
  }
  .back-primary {
    background: var(--planet-color);
    color: #050a1c;
    border: none;
    padding: 0.95rem 2rem;
    border-radius: 999px;
    font-family: inherit;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      transform 0.2s,
      box-shadow 0.2s;
  }
  .back-primary:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  }
  .cta {
    margin: 1.5rem 0 0;
    font-size: 0.9rem;
    color: var(--tessera-text-light);
  }
  .cta strong {
    color: var(--solar-primary-light);
  }
  .cta .rocket {
    margin-right: 0.4rem;
  }
</style>
