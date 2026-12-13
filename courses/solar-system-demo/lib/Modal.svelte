<script>
  let {
    open = $bindable(false),
    label,
    maxWidth = '640px',
    centered = false,
    closable = true,
    onclose,
    children,
  } = $props();

  let dialog = $state();

  function show(node) {
    node.showModal();
  }

  function handleClose() {
    open = false;
    onclose?.();
  }

  // Not oncancel: Chrome lets a second Escape through a prevented cancel.
  function onKeydown(e) {
    if (e.key === 'Escape' && !closable) e.preventDefault();
  }
</script>

<svelte:window onkeydown={open ? onKeydown : undefined} />

{#if open}
  <dialog
    bind:this={dialog}
    {@attach show}
    class="modal"
    class:centered
    style="max-width: {maxWidth};"
    aria-label={label}
    onclose={handleClose}
  >
    {#if closable}
      <button class="close" onclick={() => dialog.close()} aria-label="Close">×</button>
    {/if}
    {@render children({ close: () => dialog.close() })}
  </dialog>
{/if}

<style>
  .modal {
    background: linear-gradient(160deg, #0c1130 0%, #060818 100%);
    border: 1px solid rgba(122, 162, 255, 0.25);
    border-radius: 18px;
    padding: 2.5rem 2.25rem 2rem;
    width: calc(100% - 3rem);
    max-height: calc(100vh - 3rem);
    overflow-y: auto;
    box-shadow: 0 20px 60px rgba(0,0,0,0.6), 0 0 80px rgba(122,162,255,0.08);
  }
  .modal::backdrop {
    background: rgba(2, 4, 16, 0.85);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
  }

  @media (prefers-reduced-motion: no-preference) {
    .modal, .modal::backdrop { animation: fade 0.25s ease-out; }
  }
  @keyframes fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .modal.centered {
    text-align: center;
  }

  .close {
    position: absolute;
    top: 0.75rem;
    right: 1rem;
    background: none;
    border: none;
    color: var(--tessera-text-light);
    font-size: 1.8rem;
    cursor: pointer;
    line-height: 1;
    padding: 0.25rem 0.5rem;
  }
  .close:hover { color: var(--tessera-text); }
  .close:focus-visible { outline: 2px solid var(--tessera-primary); outline-offset: 2px; border-radius: 4px; }
</style>
