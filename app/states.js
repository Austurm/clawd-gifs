// Maps a Claude Code hook event to a Clawd animation state. Pure function: easy to test.
const path = require('path');
const LABEL = {
  hello: 'Starting a session', resume: 'Resuming a session', clear: 'Fresh context', thinking: 'Thinking…',
  'effort-ultrathink': 'Ultrathinking…', 'night-owl': 'Coding late at night', bash: 'Running commands',
  git: 'Using git', 'git-commit': 'Committing', 'git-push': 'Pushing', 'git-pr': 'Opening a pull request',
  'merge-conflict': 'Resolving merge conflicts', testing: 'Running tests', 'tests-pass': 'Tests passing',
  lint: 'Linting', build: 'Building', container: 'Wrangling containers', deploy: 'Deploying',
  'friday-deploy': 'Deploying on a Friday', 'api-request': 'Calling an API', database: 'Querying a database',
  download: 'Downloading', 'ci-pipeline': 'Checking CI', 'background-task': 'Running a background task',
  reading: 'Reading files', 'docs-read': 'Reading docs', pdf: 'Reading a PDF', excel: 'Reading a spreadsheet',
  powerpoint: 'Reading slides', 'paste-image': 'Looking at an image', search: 'Searching the codebase',
  writing: 'Writing code', 'memory-write': 'Updating memory', 'web-fetch': 'Fetching the web', browser: 'Browsing',
  screenshot: 'Taking a screenshot', 'agent-spawn': 'Spawning a subagent', 'agent-report': 'Subagent reporting back',
  'todo-list': 'Planning tasks', skills: 'Using a skill', ask: 'Asking you a question', 'mode-plan': 'Planning',
  'scheduled-task': 'Scheduling a task', tools: 'Using tools', permission: 'Waiting for permission',
  'tool-failure': 'Tool failed', compacting: 'Compacting context', 'auto-compact': 'Auto-compacting context',
  'model-switch': 'Switching models', 'code-review': 'Reviewing code', rewind: 'Rewinding', 'security': 'Security review',
  done: 'Finished a task', 'stop-failure': 'Hit an error', overloaded: 'API overloaded', 'limit-5h': 'Hit the usage limit',
  'session-end': 'Signing off', idle: 'Idle',
};
const MODE = { plan: 'mode-plan', acceptEdits: 'mode-edit', bypassPermissions: 'mode-auto', auto: 'mode-auto', default: 'mode-default' };

function bashState(cmd, bg) {
  const c = ' ' + cmd;
  if (/\bgit\s+commit\b/.test(c)) return 'git-commit';
  if (/\bgit\s+push\b/.test(c)) return 'git-push';
  if (/\bgh\s+pr\b/.test(c)) return 'git-pr';
  if (/\bgh\s+(run|workflow)\b/.test(c)) return 'ci-pipeline';
  if (/\bgit\s+(merge|rebase)\b/.test(c)) return 'merge-conflict';
  if (/\bgit\b/.test(c)) return 'git';
  if (/\b(pytest|jest|vitest|mocha|go test|cargo test|npm (run )?test|pnpm (run )?test|yarn test|bun test|phpunit|rspec)\b/.test(c)) return 'testing';
  if (/\b(eslint|prettier|ruff|flake8|pylint|clippy|biome|lint)\b/.test(c)) return 'lint';
  if (/\b(docker|podman|kubectl|compose)\b/.test(c)) return 'container';
  if (/\b(deploy|vercel|netlify|fly deploy|wrangler)\b/.test(c)) return new Date().getDay() === 5 ? 'friday-deploy' : 'deploy';
  if (/\b(build|tsc|webpack|vite build|cargo build|make|gradle|mvn|msbuild|dotnet build)\b/.test(c)) return 'build';
  if (/\b(psql|mysql|sqlite3?|mongosh|redis-cli|prisma)\b/.test(c)) return 'database';
  if (/\b(npm|pnpm|yarn|pip|uv|cargo|winget|brew|apt)\s+(i|install|add)\b|\b(wget|git clone)\b/.test(c)) return 'download';
  if (/\bcurl\b|Invoke-RestMethod|Invoke-WebRequest/.test(c)) return 'api-request';
  return bg ? 'background-task' : 'bash';
}

function fileState(p, writing) {
  const f = (p || '').toLowerCase(), base = path.basename(f);
  if (writing) return /claude\.md$|[\\/]memory[\\/]/.test(f) ? 'memory-write' : 'writing';
  if (f.endsWith('.pdf')) return 'pdf';
  if (/\.(xlsx?|csv|tsv)$/.test(f)) return 'excel';
  if (/\.(pptx?|key)$/.test(f)) return 'powerpoint';
  if (/\.(png|jpe?g|gif|webp|bmp)$/.test(f)) return 'paste-image';
  if (/\.(md|mdx|rst|txt)$/.test(f) || /readme/.test(base)) return 'docs-read';
  return 'reading';
}

function toolState(name, input = {}) {
  switch (name) {
    case 'Bash': case 'PowerShell': return bashState(input.command || '', input.run_in_background);
    case 'Read': case 'NotebookRead': return fileState(input.file_path);
    case 'Write': case 'Edit': case 'MultiEdit': case 'NotebookEdit': return fileState(input.file_path || input.notebook_path, true);
    case 'Grep': case 'Glob': case 'LS': case 'WebSearch': return 'search';
    case 'WebFetch': return 'web-fetch';
    case 'Task': case 'Agent': return 'agent-spawn';
    case 'TodoWrite': return 'todo-list';
    case 'Skill': return 'skills';
    case 'AskUserQuestion': return 'ask';
    case 'EnterPlanMode': case 'ExitPlanMode': return 'mode-plan';
    case 'CronCreate': case 'ScheduleWakeup': case 'RemoteTrigger': return 'scheduled-task';
  }
  if (/screenshot/i.test(name) || /screenshot/.test(input.action || '')) return 'screenshot';
  if (/browser|chrome|playwright|puppeteer/i.test(name)) return 'browser';
  return 'tools';
}

function promptState(p = '') {
  const cmd = (p.trim().match(/^\/([\w:-]+)/) || [])[1];
  const SLASH = { compact: 'compacting', clear: 'clear', model: 'model-switch', review: 'code-review', 'code-review': 'code-review',
    rewind: 'rewind', 'security-review': 'security', resume: 'resume', init: 'docs-read', fast: 'model-switch', effort: 'model-switch' };
  if (cmd && SLASH[cmd]) return SLASH[cmd];
  if (/ultrathink/i.test(p)) return 'effort-ultrathink';
  const h = new Date().getHours(); if (h < 5) return 'night-owl';
  return 'thinking';
}

// "0 failed" is a pass; "2 failed", "FAIL src/x", "FAILED" or "Tests: 1 failed" are not.
function testsFailed(r) {
  const out = typeof r === 'string' ? r : [r?.stdout, r?.stderr, r?.output].filter(Boolean).join('\n') || JSON.stringify(r || '');
  return /\b[1-9]\d*\s+(failed|failing|failures?|errors?)\b/i.test(out) || /\bFAIL(ED)?\b/.test(out) || r?.interrupted === true;
}

function stateFor(e) {
  switch (e.hook_event_name) {
    case 'SessionStart': return { resume: 'resume', clear: 'clear', compact: 'compacting' }[e.source] || 'hello';
    case 'UserPromptSubmit': return promptState(e.prompt);
    case 'PreToolUse': return toolState(e.tool_name, e.tool_input);
    case 'PostToolUse':
      if (bashState(e.tool_input?.command || '') === 'testing' && !testsFailed(e.tool_response)) return 'tests-pass';
      return 'thinking';
    case 'PostToolUseFailure': return 'tool-failure';
    case 'SubagentStop': return 'agent-report';
    case 'Notification': return /permission/i.test((e.notification_type || '') + (e.message || '')) ? 'permission'
      : /idle|waiting for your input/i.test((e.notification_type || '') + (e.message || '')) ? 'idle' : 'ask';
    case 'PreCompact': return e.trigger === 'auto' ? 'auto-compact' : 'compacting';
    case 'Stop': return 'done';
    case 'StopFailure': { const s = JSON.stringify(e); return /overload/i.test(s) ? 'overloaded' : /limit/i.test(s) ? 'limit-5h' : 'stop-failure'; }
    case 'SessionEnd': return 'quit';
  }
}
module.exports = { stateFor, LABEL, MODE };
