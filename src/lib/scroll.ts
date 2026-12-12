/**
 * Scrolls the view an element lives in back to the top: the demo phone frame when it is the
 * one scrolling, otherwise the page.
 */
export function scrollViewToTop(element: Element | null): void {
  const frame = element?.closest("[data-phone-frame]");
  if (frame && frame.scrollHeight > frame.clientHeight) frame.scrollTo({ top: 0 });
  else window.scrollTo({ top: 0 });
}
