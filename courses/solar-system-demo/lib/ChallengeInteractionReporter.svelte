<script>
  import { untrack } from 'svelte';
  import { useQuestion } from 'tessera-learn';

  let { question, getAnswer, submitNow } = $props();

  // Tessera's Interaction type wants raw structured data — it does the
  // SCORM 2004 / xAPI string serialization itself. Pre-formatting here
  // breaks formatResponse, which expects e.g. `choice.response` to be a
  // `string[]` and calls `.join('[,]')` on it.
  function buildInteraction(q, a) {
    const kind = q.kind ?? 'mc';

    // Labels must never be ids: a space ("William Lassell") fails SCORM 2004
    // validation (406). Each option carries its label as `text` for reports.
    if (kind === 'mc') {
      const options = q.options.map(slugId);
      const selected = typeof a === 'number' ? options[a] : undefined;
      const correctOpt = Number.isInteger(q.correct) ? options[q.correct] : undefined;
      return {
        type: 'choice',
        response: selected != null ? [selected] : [],
        ...(correctOpt != null ? { correct: [correctOpt] } : {}),
        options: q.options.map(toOption),
      };
    }

    if (kind === 'sequencing') {
      const order = Array.isArray(a) ? a : [];
      return {
        type: 'sequencing',
        response: order.map(slugId),
        correct: q.items.map(slugId),
        options: q.items.map(toOption),
      };
    }

    if (kind === 'matching') {
      const responsePairs =
        a && typeof a === 'object'
          ? Object.entries(a).map(([l, r]) => [slugId(l), slugId(r)])
          : [];
      return {
        type: 'matching',
        response: responsePairs,
        correct: q.pairs.map((p) => [slugId(p.left), slugId(p.right)]),
        optionPairs: {
          left: q.pairs.map((p) => toOption(p.left)),
          right: q.pairs.map((p) => toOption(p.right)),
        },
      };
    }

    if (kind === 'slider') {
      const tol = q.tolerance ?? 0;
      return {
        type: 'numeric',
        response: typeof a === 'number' ? a : 0,
        correct: { min: q.correct - tol, max: q.correct + tol },
      };
    }

    if (kind === 'hotspot') {
      // No clean xAPI cmi.interaction type for 2D click targets; use
      // 'other' with the same coordinate encoding the rest of the
      // challenge uses for display.
      const respStr =
        a && typeof a === 'object' && typeof a.x === 'number'
          ? `${Math.round(a.x)},${Math.round(a.y)}`
          : '';
      const targets = Array.isArray(q.target) ? q.target : [q.target];
      const corrStr = targets.map((t) => `${t.cx},${t.cy}`).join('|');
      return { type: 'other', response: respStr, correct: corrStr };
    }

    return { type: 'other', response: String(a ?? ''), correct: '' };
  }

  function slugId(label) {
    return (
      String(label)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'opt'
    );
  }

  function toOption(label) {
    return { id: slugId(label), text: label };
  }

  function stableId(q) {
    const k = q.kind ?? 'mc';
    const slug = q.question
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 60)
      .replace(/^_+|_+$/g, '');
    const planet = q.planet ? `${q.planet}_` : '';
    return `cosmic_${planet}${k}_${slug}`;
  }

  // The reporter is mounted via `{#key index}` in the parent, so `question`
  // does not change for the lifetime of this instance. `useQuestion` also
  // pins its id at registration. `untrack` makes that intent explicit and
  // silences the prop-read-outside-closure warning.
  // No `restore`: the challenge draws fresh questions and renders its own UI, so a
  // saved answer has nothing to show.
  const qHook = useQuestion({
    id: untrack(() => stableId(question)),
    text: untrack(() => question.question),
    response: () => buildInteraction(question, getAnswer()),
  });

  // A question drawn again comes back submitted from the earlier play. Retry it so
  // this answer is reported; one already answered correctly stays locked.
  $effect(() => {
    if (!submitNow) return;
    untrack(() => {
      if (qHook.submitted && qHook.canRetry) qHook.retry();
      if (!qHook.submitted) qHook.submit();
    });
  });
</script>
