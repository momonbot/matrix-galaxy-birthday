// MATRIX RAIN – matrix.js
const canvas  = document.getElementById('matrixCanvas');
const ctx     = canvas.getContext('2d');

let fontSize, columns, drops;
const text    = "HAPPYBIRTHDAY";
const runtime = 3000;               // hide after 3 seconds
const start   = performance.now();  // record start time

// initialize sizes and drops
function resize() {
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  fontSize = 24;
  ctx.font = `${fontSize}px monospace`;
  columns = Math.floor(canvas.width / fontSize);
  drops   = new Array(columns).fill(0);
}

window.addEventListener('resize', resize);
resize();

// draw one frame
function draw() {
  // fade old chars
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // draw new
  ctx.fillStyle = 'rgba(255, 150, 200, 0.8)';
  drops.forEach((y, i) => {
    const x    = i * fontSize;
    const char = text.charAt(Math.floor(Math.random() * text.length));
    ctx.fillText(char, x, y * fontSize);

    // reset or advance
    if (y * fontSize > canvas.height || Math.random() > 0.975) {
      drops[i] = 0;
    } else {
      drops[i]++;
    }
  });
}

// animation loop with 3s auto-hide
function loop() {
  const elapsed = performance.now() - start;
  if (elapsed < runtime) {
    draw();
    requestAnimationFrame(loop);
  } else {
    canvas.style.display = 'none';
  }
}

loop();