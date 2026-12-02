import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createHistory } from './agents/history.mjs';
import { createAgents } from './agents/index.mjs';
import { createReplyReader } from './agents/reply.mjs';
import { resolveRoots } from './config.mjs';
import { createGuard } from './http/guard.mjs';
import { createHandler } from './http/handler.mjs';
import { createUpgradeHandler } from './http/proxy.mjs';
import { createRouter } from './http/router.mjs';
import { createStaticServer, loadStaticFiles } from './http/static.mjs';
import { createMachines } from './machines.mjs';
import { createPaths } from './paths.mjs';
import { loadNotifyPrefs } from './push/prefs.mjs';
import { loadVapidKeys } from './push/vapid.mjs';
import { createIncidents } from './push/incidents.mjs';
import { createWatcher } from './push/watcher.mjs';
import { CI_WATCH_MS, createCiWatcher } from './push/ci-watch.mjs';
import { createPusher } from './push/webpush.mjs';
import { createLiveFeed } from './live.mjs';
import { createLogRotator, launchdLogFiles } from './log-rotate.mjs';
import { createRepoFinder } from './repos.mjs';
import { createCi } from './ci/index.mjs';
import { ciRoutes } from './routes/ci.mjs';
import { fileOpRoutes } from './routes/file-ops.mjs';
import { createTrash } from './trash.mjs';
import { scriptRoutes } from './routes/scripts.mjs';
import { fileRoutes } from './routes/files.mjs';
import { gitRoutes } from './routes/git.mjs';
import { notifyRoutes } from './routes/notify.mjs';
import { projectRoutes } from './routes/projects.mjs';
import { sessionRoutes } from './routes/sessions.mjs';
import { settingsRoutes } from './routes/settings.mjs';
import { terminalRoutes } from './routes/terminal.mjs';
import { usageRoutes } from './routes/usage.mjs';
import { createSessions } from './sessions.mjs';
import { createRunMarker } from './run-marker.mjs';
import { createSnapshots } from './snapshot.mjs';
import { createStore } from './store.mjs';
import { machineUsage } from './system.mjs';
import { createTtydWatchdog } from './ttyd-watchdog.mjs';
import { RUN_SWEEP_MS, sweepRunSessions } from './run-sessions.mjs';

const PRIVATE_DIR = 0o700;
const WATCH_MS = 3000;
const SNAPSHOT_MS = 30_000;
const FIRST_SNAPSHOT_MS = 5000;
const WATCHDOG_MS = 120_000;
const LOG_ROTATE_MS = 3_600_000;
const MACHINE_CHECK_MS = 60_000;
const DISK_CHECK_MS = 600_000;

async function prepareDataDir(dataDir) {
  const uploadDir = path.join(dataDir, 'uploads');
  await fs.mkdir(uploadDir, { recursive: true, mode: PRIVATE_DIR });
  await fs.chmod(dataDir, PRIVATE_DIR);
  return uploadDir;
}

export async function init(config) {
  const paths = createPaths(await resolveRoots(config.roots));
  const uploadDir = await prepareDataDir(config.dataDir);
  const store = createStore(config.dataDir);
  const agents = createAgents({ home: config.home, dataDir: config.dataDir });
  const sessions = createSessions({ agents, lastReply: createReplyReader(), paths });
  const machines = createMachines({ tailscale: config.tailscale, allowedUsers: config.allowedUsers });
  const pusher = await createPusher({ store, keys: await loadVapidKeys(store) });
  const prefs = await loadNotifyPrefs(store);
  const watcher = createWatcher({ sessions, machines, agents, pusher, prefs });
  const statics = createStaticServer(config.publicDir, await loadStaticFiles(config.publicDir));
  const incidents = createIncidents({
    pusher, prefs, machines, record: watcher.record, usage: () => machineUsage(config.home),
  });
  const ci = createCi();
  const ciWatcher = createCiWatcher({ sessions, ci, pusher, prefs, record: watcher.record });
  return {
    incidents,
    ci,
    ciWatcher,
    runMarker: createRunMarker(store),
    config, paths, uploadDir, store, agents, sessions, machines, pusher, prefs, watcher, statics,
    home: config.home,
    trash: createTrash({ home: config.home }),
    history: createHistory(agents),
    repos: createRepoFinder(paths.roots),
    snapshots: createSnapshots({ store, sessions }),
    checkTtyd: createTtydWatchdog(config.ttydPort, incidents.ttydRestarted),
    rotateLogs: createLogRotator({ files: launchdLogFiles(process.platform, config.home) }),
    live: createLiveFeed({ list: () => sessions.list() }),
  };
}

const ROUTE_TABLES = [
  sessionRoutes, terminalRoutes, projectRoutes, fileRoutes, gitRoutes, notifyRoutes, usageRoutes, settingsRoutes,
  ciRoutes, fileOpRoutes, scriptRoutes,
];

function createServer(context) {
  const guard = createGuard(context.machines.allowedUsers, context.config.token);
  const dispatch = createRouter(ROUTE_TABLES.map(routes => routes(context)), context.statics.buildId);
  const { machines, statics } = context;
  const ttydPort = context.config.ttydPort;
  const server = http.createServer(createHandler({ guard, machines, statics, dispatch, ttydPort }));
  server.on('upgrade', createUpgradeHandler({ guard, machines, ttydPort }));
  return server;
}

const logged = (name, task) => () => task().catch(error => console.error(name, error.message));

function startTimers({ watcher, ciWatcher, snapshots, checkTtyd, rotateLogs, incidents }) {
  return [
    setInterval(logged('machines', incidents.checkMachines), MACHINE_CHECK_MS),
    setInterval(logged('disk', incidents.checkDisk), DISK_CHECK_MS),
    setTimeout(logged('disk', incidents.checkDisk), FIRST_SNAPSHOT_MS),
    setInterval(logged('log', rotateLogs), LOG_ROTATE_MS),
    setTimeout(logged('log', rotateLogs), FIRST_SNAPSHOT_MS),
    setInterval(logged('watch', watcher.tick), WATCH_MS),
    setInterval(logged('ci-watch', ciWatcher.tick), CI_WATCH_MS),
    setInterval(logged('snapshot', snapshots.save), SNAPSHOT_MS),
    setInterval(logged('watchdog', checkTtyd), WATCHDOG_MS),
    setInterval(logged('run-sweep', () => sweepRunSessions()), RUN_SWEEP_MS),
    setTimeout(logged('snapshot', snapshots.save), FIRST_SNAPSHOT_MS),
  ];
}

export async function start(config) {
  const context = await init(config);
  const server = createServer(context);
  await new Promise((resolve, reject) => server.once('error', reject).listen(config.port, config.host, resolve));
  console.log(`termi: http://${config.host}:${config.port}  roots=${context.paths.roots.join(', ')}`);
  const timers = startTimers(context);
  if (await context.runMarker.begin()) logged('crash', context.incidents.crashed)();
  return {
    server,
    close: () => {
      timers.forEach(clearTimeout);
      context.live.stop();
      const marked = context.runMarker.end().catch(error => console.error('run marker', error.message));
      server.closeAllConnections();
      return Promise.all([marked, new Promise(resolve => server.close(resolve))]);
    },
  };
}
