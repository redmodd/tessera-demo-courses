<script module>
  export const pageConfig = {
    title: 'Road Sign Match',
    quiz: {
      graded: true,
      maxAttempts: Infinity,
      retryMode: 'full',
      feedbackMode: 'immediate',
      draw: 15,
      shuffle: true,
    },
  };
</script>

<script>
  import { SIGNS } from '../../../components/road-signs.js';
  import SignRound from '../../../components/SignRound.svelte';

  // Every sign registers as a question and `quiz.draw` picks each attempt's 15. The custom
  // quiz.svelte shell renders the active one via q.render; these instances live under its
  // display:none child slot.
</script>

{#each SIGNS as sign (sign.id)}
  <SignRound {sign} />
{/each}
