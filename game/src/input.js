// Comet Courier — keyboard and mouse input, kept as plain state the game reads each frame.
// Movement keys, action keys (Space deliver, P pause, M mute, R restart) and the mouse
// position in logical canvas coordinates.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    mouseX: 640,
    mouseY: 640,
    mouseActive: false,
    mouseClicked: false,
    clickedDock: null,   // 'amber' | 'teal' | 'violet' when a dock was clicked
    pressed: new Set(),  // edge-triggered keys, consumed by the game each frame
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (event) => {
    if (event.code in KEYMAP) {
      input[KEYMAP[event.code]] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') {
      input.pressed.add('Space');
      event.preventDefault();
    }
    for (const code of ['KeyP', 'KeyM', 'KeyR', 'Enter']) {
      if (event.code === code) input.pressed.add(code);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code in KEYMAP) input[KEYMAP[event.code]] = false;
  });

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });

  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
    input.mouseClicked = true;
  });

  return input;
}

// Dock hit-test used by the click handler: returns the dock colour when the point
// lands on a dock pad, otherwise null.
export function dockAtPoint(docks, x, y) {
  for (const dock of docks) {
    const padX = dock.side === 'left' ? 0 : 1280 - 46;
    if (x >= padX && x <= padX + 46 && Math.abs(y - dock.y) <= 52) return dock.colour;
  }
  return null;
}
