const secretSequence = [
  'ArrowUp',
  'ArrowDown',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'a',
  'b',
];

const bumpers = [
  { x: 118, y: 205, radius: 32, color: '#00d4aa' },
  { x: 270, y: 205, radius: 32, color: '#06b6d4' },
  { x: 194, y: 310, radius: 36, color: '#a855f7' },
];

export function initSecretPinball() {
  const dialog = document.querySelector('[data-pinball-dialog]');
  const canvas = dialog?.querySelector('[data-pinball-canvas]');
  const context = canvas?.getContext('2d');
  const scoreElement = dialog?.querySelector('[data-pinball-score]');
  const statusElement = dialog?.querySelector('[data-pinball-status]');
  const closeButton = dialog?.querySelector('[data-pinball-close]');

  if (!(dialog instanceof HTMLDialogElement)
    || !(canvas instanceof HTMLCanvasElement)
    || !context
    || !(scoreElement instanceof HTMLElement)
    || !(statusElement instanceof HTMLElement)
    || !(closeButton instanceof HTMLButtonElement)) return;

  let sequenceIndex = 0;
  let sequenceTimer = 0;
  let frame = 0;
  let lastFrameTime = 0;
  let score = 0;
  let leftHeld = false;
  let rightHeld = false;
  let previousFocus = null;
  let scale = 1;
  let ball = makeBall();

  function makeBall() {
    return { x: 342, y: 580, vx: 0, vy: 0, radius: 9, active: false };
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width) return;
    scale = bounds.width / 420;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * pixelRatio);
    canvas.height = Math.round(bounds.width * (680 / 420) * pixelRatio);
    context.setTransform(pixelRatio * scale, 0, 0, pixelRatio * scale, 0, 0);
    draw();
  }

  function paintTable() {
    const gradient = context.createLinearGradient(0, 0, 420, 680);
    gradient.addColorStop(0, '#101e2c');
    gradient.addColorStop(0.55, '#11152c');
    gradient.addColorStop(1, '#1b102c');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 420, 680);

    context.strokeStyle = 'rgba(255,255,255,.075)';
    context.lineWidth = 1;
    for (let x = 20; x < 420; x += 28) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, 680);
      context.stroke();
    }

    context.strokeStyle = 'rgba(103,232,249,.42)';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(20, 660);
    context.lineTo(20, 85);
    context.quadraticCurveTo(20, 35, 75, 35);
    context.lineTo(345, 35);
    context.quadraticCurveTo(400, 35, 400, 85);
    context.lineTo(400, 660);
    context.stroke();

    context.fillStyle = 'rgba(6,182,212,.08)';
    context.fillRect(32, 90, 356, 540);

    context.strokeStyle = 'rgba(236,72,153,.5)';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(34, 490);
    context.lineTo(168, 628);
    context.moveTo(386, 490);
    context.lineTo(252, 628);
    context.stroke();
  }

  function drawBumpers(time) {
    bumpers.forEach((bumper, index) => {
      const pulse = 1 + Math.sin(time / 180 + index) * 0.06;
      const radius = bumper.radius * pulse;
      const glow = context.createRadialGradient(bumper.x, bumper.y, radius * 0.2, bumper.x, bumper.y, radius * 1.7);
      glow.addColorStop(0, `${bumper.color}aa`);
      glow.addColorStop(1, `${bumper.color}00`);
      context.fillStyle = glow;
      context.beginPath();
      context.arc(bumper.x, bumper.y, radius * 1.7, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = '#172d3a';
      context.strokeStyle = bumper.color;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(bumper.x, bumper.y, radius, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.fillStyle = '#fff';
      context.font = '800 14px Nunito, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('AERO', bumper.x, bumper.y);
    });
  }

  function drawFlipper(x, y, angle, color, direction) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.scale(direction, 1);
    context.shadowBlur = 16;
    context.shadowColor = color;
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(0, -8);
    context.quadraticCurveTo(12, -15, 78, -6);
    context.quadraticCurveTo(92, 0, 78, 6);
    context.quadraticCurveTo(12, 14, 0, 8);
    context.closePath();
    context.fill();

    context.fillStyle = '#eaffff';
    context.beginPath();
    context.arc(4, 0, 5, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function draw(time = 0) {
    context.clearRect(0, 0, 420, 680);
    paintTable();
    drawBumpers(time);
    drawFlipper(116, 585, leftHeld ? -0.5 : 0.08, '#55efc8', 1);
    drawFlipper(304, 585, rightHeld ? 0.5 : -0.08, '#67e8f9', -1);

    context.save();
    context.shadowBlur = 18;
    context.shadowColor = '#fff';
    const ballGradient = context.createRadialGradient(ball.x - 3, ball.y - 4, 1, ball.x, ball.y, ball.radius);
    ballGradient.addColorStop(0, '#fff');
    ballGradient.addColorStop(0.55, '#dffcff');
    ballGradient.addColorStop(1, '#45c9e8');
    context.fillStyle = ballGradient;
    context.beginPath();
    context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = 'rgba(255,255,255,.5)';
    context.font = '700 11px Nunito Sans, sans-serif';
    context.textAlign = 'center';
    context.fillText('JINSU · AERO ARCADE', 210, 665);
  }

  function setStatus(message) {
    statusElement.textContent = message;
  }

  function launch() {
    if (ball.active) return;
    ball.active = true;
    ball.x = 342;
    ball.y = 580;
    ball.vx = -2.7;
    ball.vy = -9.8;
    setStatus('Keep it in play!');
  }

  function hitBumper(bumper) {
    const dx = ball.x - bumper.x;
    const dy = ball.y - bumper.y;
    const distance = Math.hypot(dx, dy);
    const minDistance = ball.radius + bumper.radius;
    if (distance >= minDistance || distance === 0) return;

    const normalX = dx / distance;
    const normalY = dy / distance;
    ball.x = bumper.x + normalX * minDistance;
    ball.y = bumper.y + normalY * minDistance;
    const speed = Math.max(Math.hypot(ball.vx, ball.vy), 7);
    ball.vx = normalX * speed * 1.15;
    ball.vy = normalY * speed * 1.15;
    score += 100;
    scoreElement.textContent = String(score).padStart(5, '0');
  }

  function collideWithRail(x1, y1, x2, y2) {
    const railX = x2 - x1;
    const railY = y2 - y1;
    const lengthSquared = railX * railX + railY * railY;
    const projection = Math.max(0, Math.min(1, ((ball.x - x1) * railX + (ball.y - y1) * railY) / lengthSquared));
    const nearestX = x1 + projection * railX;
    const nearestY = y1 + projection * railY;
    let normalX = ball.x - nearestX;
    let normalY = ball.y - nearestY;
    let distance = Math.hypot(normalX, normalY);
    const railRadius = ball.radius + 2;

    if (distance >= railRadius) return;

    if (distance === 0) {
      normalX = -railY;
      normalY = railX;
      distance = Math.hypot(normalX, normalY);
    }

    normalX /= distance;
    normalY /= distance;

    const towardPlayfieldX = 210 - nearestX;
    const towardPlayfieldY = 540 - nearestY;
    if (normalX * towardPlayfieldX + normalY * towardPlayfieldY < 0) {
      normalX *= -1;
      normalY *= -1;
    }

    ball.x = nearestX + normalX * railRadius;
    ball.y = nearestY + normalY * railRadius;

    const velocityIntoRail = ball.vx * normalX + ball.vy * normalY;
    if (velocityIntoRail < 0) {
      ball.vx -= 1.75 * velocityIntoRail * normalX;
      ball.vy -= 1.75 * velocityIntoRail * normalY;
    }
  }

  function update(delta) {
    if (!ball.active) return;
    const step = Math.min(delta / 16.67, 2);
    ball.vy += 0.22 * step;
    ball.x += ball.vx * step;
    ball.y += ball.vy * step;

    if (ball.x < 34 + ball.radius) {
      ball.x = 34 + ball.radius;
      ball.vx = Math.abs(ball.vx) * 0.82;
    } else if (ball.x > 386 - ball.radius) {
      ball.x = 386 - ball.radius;
      ball.vx = -Math.abs(ball.vx) * 0.82;
    }

    if (ball.y < 85 + ball.radius) {
      ball.y = 85 + ball.radius;
      ball.vy = Math.abs(ball.vy) * 0.82;
    }

    bumpers.forEach(hitBumper);
    collideWithRail(34, 490, 168, 628);
    collideWithRail(386, 490, 252, 628);

    if (ball.y > 552 && ball.y < 595 && ball.vy > 0) {
      const leftFlipperHit = leftHeld && ball.x > 108 && ball.x < 210;
      const rightFlipperHit = rightHeld && ball.x > 210 && ball.x < 312;
      if (leftFlipperHit || rightFlipperHit) {
        ball.vy = -Math.max(Math.abs(ball.vy) * 1.35, 8);
        ball.vx += leftFlipperHit ? 1.7 : -1.7;
        score += 10;
        scoreElement.textContent = String(score).padStart(5, '0');
      }
    }

    if (ball.y > 660) {
      ball.active = false;
      setStatus(`Ball drained · score ${score} · press space to replay`);
    }
  }

  function animate(time) {
    if (!dialog.open) return;
    update(lastFrameTime ? time - lastFrameTime : 16.67);
    lastFrameTime = time;
    draw(time);
    frame = requestAnimationFrame(animate);
  }

  function openGame() {
    if (dialog.open) return;
    previousFocus = document.activeElement;
    dialog.showModal();
    closeButton.focus();
    lastFrameTime = 0;
    resizeCanvas();
    frame = requestAnimationFrame(animate);
  }

  function closeGame() {
    cancelAnimationFrame(frame);
    lastFrameTime = 0;
    leftHeld = false;
    rightHeld = false;
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }

  function handleSecretSequence(event) {
    if (dialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) {
      sequenceIndex = 0;
      return;
    }

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === secretSequence[sequenceIndex]) {
      sequenceIndex += 1;
      window.clearTimeout(sequenceTimer);
      sequenceTimer = window.setTimeout(() => { sequenceIndex = 0; }, 2500);
      if (sequenceIndex === secretSequence.length) {
        sequenceIndex = 0;
        openGame();
      }
    } else {
      sequenceIndex = key === secretSequence[0] ? 1 : 0;
      window.clearTimeout(sequenceTimer);
    }
  }

  function handleGameKeys(event) {
    if (!dialog.open) return;
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') {
      event.preventDefault();
      leftHeld = true;
    } else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') {
      event.preventDefault();
      rightHeld = true;
    } else if (event.code === 'Space') {
      event.preventDefault();
      launch();
    }
  }

  function releaseFlippers(event) {
    if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') leftHeld = false;
    if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') rightHeld = false;
  }

  document.addEventListener('keydown', event => {
    handleSecretSequence(event);
    handleGameKeys(event);
  });
  document.addEventListener('keyup', releaseFlippers);
  dialog.addEventListener('close', closeGame);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  closeButton.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-pinball-launch]')?.addEventListener('click', launch);
  dialog.querySelectorAll('[data-flipper]').forEach(button => {
    const side = button.getAttribute('data-flipper');
    const setHeld = held => {
      if (side === 'left') leftHeld = held;
      if (side === 'right') rightHeld = held;
    };
    button.addEventListener('pointerdown', () => setHeld(true));
    button.addEventListener('pointerup', () => setHeld(false));
    button.addEventListener('pointerleave', () => setHeld(false));
    button.addEventListener('pointercancel', () => setHeld(false));
  });
  window.addEventListener('resize', () => {
    if (dialog.open) resizeCanvas();
  });
  draw();
}
