// Adds Clawd RPC hooks to ~/.claude/settings.json (idempotent). Run: node setup.js
const fs = require('fs'), os = require('os'), path = require('path');
const f = path.join(os.homedir(), '.claude', 'settings.json');
let s = {};
if (fs.existsSync(f)) try { s = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {
  console.error(`${f} isn't valid JSON (${e.message}). Fix it first; nothing was changed.`); process.exit(1);
}
const cmd = `node "${path.join(__dirname, 'clawd-rpc.js')}" hook`;
const fresh = !JSON.stringify(s.hooks ?? {}).includes('clawd-rpc.js'); // back up only the settings from before Clawd
s.hooks ??= {};
for (const ev of ['SessionStart','UserPromptSubmit','PreToolUse','PostToolUse','PostToolUseFailure','Notification','PreCompact','Stop','StopFailure','SubagentStop','Interrupt','SessionEnd','CwdChanged','PostModelSwitch']) {
  const list = s.hooks[ev] ??= [];
  // async: Claude doesn't wait for the hook. Entries from an older setup get upgraded in place.
  const mine = list.flatMap(g => g.hooks || []).filter(h => (h.command || '').includes('clawd-rpc.js'));
  if (mine.length) mine.forEach(h => { h.command = cmd; h.async = true; });
  else list.push({ hooks: [{ type: 'command', command: cmd, async: true }] });
}
fs.mkdirSync(path.dirname(f), { recursive: true });
if (fresh && fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); // a rerun must not overwrite the pre-Clawd backup
fs.writeFileSync(f, JSON.stringify(s, null, 2));
console.log('hooks added to', f, fresh ? '(previous version saved as settings.json.bak)' : '(updated; settings.json.bak still has your settings from before Clawd)');
