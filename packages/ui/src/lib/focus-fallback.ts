type CloseAutoFocus = (event: Event) => void;

export function withFocusFallback(
  onCloseAutoFocus?: CloseAutoFocus,
  getFallbackFocus?: () => HTMLElement | null
): CloseAutoFocus | undefined {
  if (!getFallbackFocus) return onCloseAutoFocus;

  return (event) => {
    onCloseAutoFocus?.(event);
    if (event.defaultPrevented) return;

    // Radix attempts to focus its trigger after this handler returns.
    queueMicrotask(() => {
      const target = getFallbackFocus();
      if (!target?.isConnected) return;

      const { activeElement, body } = target.ownerDocument;
      if (activeElement === body || !activeElement?.isConnected) {
        target.focus({ preventScroll: true });
      }
    });
  };
}
