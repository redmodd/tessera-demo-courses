// Safari rings whatever showModal() focuses, and the opener again on close, even
// for mouse users. Keep the ring only when the keyboard opened or tabbed the dialog.
export function showModal(dialog) {
  const opener = document.activeElement;
  let focusVisible = opener.matches(':focus-visible');

  dialog.showModal();
  dialog.focus({ focusVisible });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') focusVisible = true;
  });
  dialog.addEventListener('close', () => {
    if (focusVisible || document.activeElement !== opener) return;
    // Safari ignores focusVisible on an element that already has focus.
    opener.blur();
    opener.focus({ focusVisible: false });
  });
}
