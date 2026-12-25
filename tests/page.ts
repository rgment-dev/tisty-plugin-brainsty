import { afterAll, afterEach, beforeAll, vi } from "vitest";

// What jsdom leaves out of a page, and a day that never changes.
beforeAll(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date(2026, 5, 10, 9, 0, 0));
});

window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

Element.prototype.scrollIntoView ??= () => {};

afterEach(() => {
  if (vi.isFakeTimers()) vi.advanceTimersByTime(50);
});

afterAll(() => {
  if (vi.isFakeTimers()) vi.clearAllTimers();
});
