const http = require('http');
const env = require('./config/env');
const connectDB = require('./config/db');
const app = require('./app');
const { initSocket } = require('./socket');
const { refreshDemo } = require('../scripts/demoData');

async function start() {
  await connectDB(env.mongoUri);
  // shortcut: only checked at startup. The free Render plan restarts the API after every quiet spell;
  // use a daily job if it ever runs without restarts.
  await refreshDemo().catch((err) => console.error('Could not refresh the demo:', err.message));
  const server = http.createServer(app);
  initSocket(server); // real-time kitchen display + diner order updates
  server.listen(env.port, () => console.log(`API running on http://localhost:${env.port}`));
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
