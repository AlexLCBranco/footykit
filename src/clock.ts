/** The time now. Tests fix it with window.__FK_NOW__ (an ISO instant). */
export const nowMs = () => {
  const t = (globalThis as { __FK_NOW__?: string }).__FK_NOW__;
  return t ? Date.parse(t) : Date.now();
};
