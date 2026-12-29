// A click on a picture that can also be turned by hand: the pointer has hardly moved in it, and was not held.

/** what is to be done with one: where on the page it was, and how many points about there still count as hit (more for a finger) */
export function onClick(canvas: HTMLElement, then: (x: number, y: number, about: number) => void) {
  let at: [number, number, number] | null = null;
  canvas.addEventListener('pointerdown', (e) => { at = e.isPrimary && !e.button ? [e.clientX, e.clientY, e.timeStamp] : null; });
  canvas.addEventListener('pointerup', (e) => { const was = at; at = null; if (was && e.isPrimary && Math.hypot(e.clientX - was[0], e.clientY - was[1]) <= 6 && e.timeStamp - was[2] <= 500) then(e.clientX, e.clientY, e.pointerType === 'touch' ? 24 : 14); });
}
