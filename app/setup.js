// Adds Clawd RPC hooks to ~/.claude/settings.json (idempotent). Run: node setup.js
const fs = require('fs'), os = require('os'), path = require('path');
const f = path.join(os.homedir(), '.claude', 'settings.json');
const s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
const cmd = `node "${path.join(__dirname, 'clawd-rpc.js')}" hook`;
s.hooks ??= {};
for (const ev of ['SessionStart','UserPromptSubmit','PreToolUse','PostToolUse','PostToolUseFailure','Notification','PreCompact','Stop','StopFailure','SubagentStop','Interrupt','SessionEnd']) {
  const list = s.hooks[ev] ??= [];
  // async: Claude doesn't wait for the hook. Entries from an older setup get upgraded in place.
  const mine = list.flatMap(g => g.hooks || []).filter(h => (h.command || '').includes('clawd-rpc.js'));
  if (mine.length) mine.forEach(h => { h.command = cmd; h.async = true; });
  else list.push({ hooks: [{ type: 'command', command: cmd, async: true }] });
}
fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(s, null, 2));
console.log('hooks added to', f);
