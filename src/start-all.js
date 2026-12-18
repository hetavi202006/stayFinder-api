const { spawn, spawnSync } = require('child_process');

const init = spawnSync(process.execPath, ['src/init-db.js'], {
  stdio: 'inherit',
  env: process.env,
});

if (init.error) {
  console.error('Could not start database initialization:', init.error);
  process.exit(1);
}
if (init.status !== 0) {
  process.exit(init.status || 1);
}

const children = [];
let shuttingDown = false;

function stopAll(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(exitCode), 5000).unref();
}

function start(script, extraEnv = {}) {
  const child = spawn(process.execPath, [script], {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(`Failed to start ${script}:`, error);
    stopAll(1);
  });
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`${script} exited unexpectedly with code ${code}`);
      stopAll(code || 1);
    }
  });
}

start('src/services/inventory/server.js', {
  PORT: '3001',
  SKIP_DB_INIT: 'true',
});
start('src/services/booking/server.js', {
  PORT: '3002',
  SKIP_DB_INIT: 'true',
});
start('src/gateway/server.js', {
  PORT: process.env.PORT || '3000',
  INVENTORY_SERVICE_URL: 'http://127.0.0.1:3001',
  BOOKING_SERVICE_URL: 'http://127.0.0.1:3002',
});

process.on('SIGTERM', () => stopAll(0));
process.on('SIGINT', () => stopAll(0));
