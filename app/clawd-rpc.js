#!/usr/bin/env node
// Claude Code -> Discord Rich Presence with Clawd GIFs. Zero deps.
//   node clawd-rpc.js hook     (Claude Code hook: reads event JSON on stdin)
//   node clawd-rpc.js daemon   (started automatically by the first hook)
const net = require('net'), http = require('http'), path = require('path'), { spawn } = require('child_process');
const cfg = require('./config.json');
const PORT = +process.env.CLAWD_PORT || 47123, IDLE_AFTER = +process.env.CLAWD_IDLE_AFTER || 60000, MIN_GAP = +(process.env.CLAWD_GAP ?? 4000); // Discord allows ~5 updates / 20s

const { stateFor, LABEL, IDLE, isHidden } = require('./states');
const MANIFEST = require('./manifest.json');
const IDLE_POOL = IDLE.filter(s => MANIFEST[s]);
// Closing Claude doesn't always send SessionEnd, so quit after this long with no hook events at all.
const QUIT_AFTER = +(process.env.CLAWD_QUIT_AFTER ?? 0); // 0 = off: stay until Claude closes
const IDLE_SHUFFLE = +process.env.CLAWD_SHUFFLE || 30000;
const pick = a => a[Math.floor(Math.random() * a.length)];

// Requests must carry this header: browsers can't add it without a CORS preflight, which the daemon never grants.
const HEADERS = { 'x-clawd': '1', 'content-type': 'application/json' };
function post(body, cb) {
  const r = http.request({ host: '127.0.0.1', port: PORT, method: 'POST', headers: HEADERS, timeout: 1500 }, res => { res.resume(); cb(res.statusCode === 204); });
  r.on('error', () => cb(false)).on('timeout', () => r.destroy()); r.end(body);
}

if (process.argv[2] === 'hook') {
  const t = Date.now(); // event time: async hooks can finish out of order
  let raw = ''; process.stdin.on('data', d => raw += d).on('end', () => {
    let e = {}; try { e = JSON.parse(raw); } catch {}
    const state = stateFor(e); if (!state) return;
    const body = JSON.stringify({ state, t, mode: e.permission_mode, project: path.basename(e.cwd || ''), session: e.session_id, ev: e.hook_event_name, aid: e.agent_id });
    post(body, ok => { if (ok || state === 'quit') return;
      // No daemon yet: start one and hand it this event directly, so nothing waits.
      spawn(process.execPath, [__filename, 'daemon', body], { detached: true, stdio: 'ignore', windowsHide: true }).unref(); });
  });
} else if (process.argv[2] === 'daemon') daemon();

function daemon() {
  let sock = null, ready = false, cur = { state: 'session-start', project: '' }, img = 'session-start-1', lastSent = 0, timer, idleTimer;
  const sessions = new Set(), start = Date.now(); let lastEvent = Date.now();
  if (QUIT_AFTER) setInterval(() => { if (Date.now() - lastEvent > QUIT_AFTER) shutdown(); }, Math.min(60000, QUIT_AFTER));
  // Fast path: poll known claude.exe PIDs with signal 0 every 1ms (microseconds each).
  // tasklist (~100ms) only runs every 0.2s, or when no PIDs are left, so it never runs back-to-back.
  let sawClaude = false, pids = new Set(), scanning = false, lastScan = 0;
  const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
  const scan = cb => { scanning = true;
    require('child_process').exec('tasklist /FI "IMAGENAME eq claude.exe" /FO CSV /NH', { windowsHide: true }, (err, out) => {
      scanning = false;
      if (!err) for (const m of out.matchAll(/"claude\.exe","(\d+)"/gi)) pids.add(+m[1]);
      if (pids.size) sawClaude = true;
      cb();
    });
  };
  const loop = () => {
    for (const p of pids) if (!alive(p)) pids.delete(p);
    const now = Date.now();
    if (scanning) return setTimeout(loop, 1);
    if (now - lastScan > 200 || (pids.size === 0 && sawClaude)) {
      lastScan = now;
      return scan(() => { if (sawClaude && pids.size === 0) return shutdown(); setTimeout(loop, 1); });
    }
    setTimeout(loop, 1);
  };
  const frame = (op, d) => { const j = Buffer.from(JSON.stringify(d)); const h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(j.length, 4); return Buffer.concat([h, j]); };
  const pipe = i => process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${i}` : `${process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || '/tmp'}/discord-ipc-${i}`;

  function connect(i = +process.env.CLAWD_PIPE || 0) {
    if (i > 9) return setTimeout(connect, 1000);
    const s = net.connect(pipe(i));
    let buf = Buffer.alloc(0), opened = false;
    s.on('connect', () => { opened = true; s.write(frame(0, { v: 1, client_id: cfg.clientId })); });
    s.on('data', d => { buf = Buffer.concat([buf, d]);
      while (buf.length >= 8 && buf.length >= 8 + buf.readInt32LE(4)) {
        const len = buf.readInt32LE(4); let m = {};
        try { m = JSON.parse(buf.subarray(8, 8 + len)); } catch {} buf = buf.subarray(8 + len);
        if (m.evt === 'READY') { sock = s; ready = true; push(true); }
      } });
    s.on('error', () => { if (!opened) connect(i + 1); });
    s.on('close', () => { if (sock === s) { sock = null; ready = false; } if (opened) setTimeout(connect, 1000); });
  }

  function push(force) {
    if (!ready) return;
    const wait = MIN_GAP - (Date.now() - lastSent);
    if (wait > 0 && !force) { clearTimeout(timer); timer = setTimeout(() => push(true), wait); return; }
    lastSent = Date.now();
    sock.write(frame(1, { cmd: 'SET_ACTIVITY', nonce: String(lastSent), args: { pid: process.pid, activity: {
      details: LABEL[cur.state] || 'Idle', timestamps: { start },
      assets: { large_image: `${cfg.baseUrl}/${img}.gif`, large_text: 'Clawd · Claude Code' } } } }));
  }

  let lastT = 0;
  // Subagents by agent_id: one busy shows 'agent', two or more 'agents', and when the last of several stops, 'agent-merge'.
  const subagents = new Set(); let peak = 0;
  function track(m) {
    if (m.ev === 'Stop') { subagents.clear(); peak = 0; return m.state; } // reset every reply so nothing gets stuck
    if (m.ev === 'SubagentStop') {
      if (m.aid) subagents.delete(m.aid);
      if (!subagents.size && peak >= 2) { peak = 0; return 'agent-merge'; }
      return m.state;
    }
    if (m.aid) { subagents.add(m.aid); peak = Math.max(peak, subagents.size); return subagents.size >= 2 ? 'agents' : 'agent'; }
    return m.state;
  }
  function handle(m) {
    if (!m || typeof m.state !== 'string') return;
    lastEvent = Date.now();
    m.state = track(m);
    if (m.t) { if (m.t < lastT) return; lastT = m.t; } // a slower hook from an earlier event
    if (m.state === 'quit') { sessions.delete(m.session); clearTimeout(idleTimer); return goIdle(); } // other sessions may still be open
    sessions.add(m.session); set(m.state, m); clearTimeout(idleTimer);
    // Nothing more is coming (turn finished, an error, or a session just opened): go idle after IDLE_AFTER.
    if (['done', 'idle', 'stop-failure', 'overloaded', 'session-start', 'resume', 'clear'].includes(m.state)) idleTimer = setTimeout(goIdle, m.state === 'idle' ? 0 : IDLE_AFTER);
  }

  http.createServer((req, res) => {
    if (req.method !== 'POST' || req.headers.origin || req.headers['x-clawd'] !== '1') { res.writeHead(403); return res.end(); }
    let b = ''; req.on('data', d => { b += d; if (b.length > 4096) req.destroy(); }).on('end', () => {
      res.writeHead(204); res.end(); let m; try { m = JSON.parse(b); } catch { return; } handle(m);
    });
  }).on('error', () => { // port taken = another daemon won the race: pass our first event to it, then quit
    if (process.argv[3]) post(process.argv[3], () => process.exit(0)); else process.exit(0);
  }).listen(PORT, '127.0.0.1', () => { // we're the only daemon: now it's safe to talk to Discord
    try { handle(JSON.parse(process.argv[3] || 'null')); } catch {}
    connect(); if (process.platform === 'win32') loop();
  });

  // New state -> random loop variant of it, unless the same state is already showing.
  function set(state, m = {}) {
    const n = MANIFEST[state]; if (!n || isHidden(state)) return; // unknown or hidden art: ignore entirely
    const prev = cur.state; cur = { state, project: m.project ?? cur.project, mode: m.mode ?? cur.mode };
    if (state !== prev || !img.startsWith(state + '-')) img = `${state}-${1 + Math.floor(Math.random() * n)}`;
    push();
  }
  function goIdle() { const s = pick(IDLE_POOL); cur.state = 'idle'; img = `${s}-${1 + Math.floor(Math.random() * MANIFEST[s])}`; push(); idleTimer = setTimeout(goIdle, IDLE_SHUFFLE); }

  function shutdown() { if (ready) sock.write(frame(1, { cmd: 'SET_ACTIVITY', nonce: 'x', args: { pid: process.pid } })); setTimeout(() => process.exit(0), 300); }
}
