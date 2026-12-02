// Keyboard and pointer input for a 1280x720 logical stage scaled to the
// window. One-shot presses and clicks are queued and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// Pointer positions are reported in logical stage coordinates.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, logicalWidth, logicalHeight) {
  const keys = [];
  const clicks = [];
  const pointer = { x: -1, y: -1, inside: false };
  let actions = 0;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / logicalWidth, rect.height / logicalHeight);
    const offsetX = (rect.width - logicalWidth * scale) / 2;
    const offsetY = (rect.height - logicalHeight * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
    else keys.push(event.code);
    if (CONFIRM.has(event.code) || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('blur', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const at = toLogical(event);
    pointer.x = at.x;
    pointer.y = at.y;
    pointer.inside = at.x >= 0 && at.x < logicalWidth && at.y >= 0 && at.y < logicalHeight;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const at = toLogical(event);
    if (at.x >= 0 && at.x < logicalWidth && at.y >= 0 && at.y < logicalHeight) {
      clicks.push({ x: at.x, y: at.y });
    }
  });

  return {
    pointer,
    /** Key codes pressed since the last call, in order. */
    takeKeys() {
      const taken = keys.splice(0, keys.length);
      return taken;
    },
    /** Click positions since the last call, in logical coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** One-shot action flags since the last call. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
