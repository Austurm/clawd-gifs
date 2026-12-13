# Clawd GIFs for Discord Rich Presence

Animated Clawd pictures for your Discord status while using [Claude Code](https://claude.com/claude-code). Every state has one or more animation versions, stored in [`v3/`](v3/). The program that shows them is in [`app/`](app/).

**[See every animation and when it shows →](https://austurm.github.io/clawd-gifs/)**

| Thinking | Running commands | Writing code | Finished |
|:---:|:---:|:---:|:---:|
| ![Thinking](v3/thinking-1.gif) | ![Running commands](v3/bash-1.gif) | ![Writing code](v3/writing-1.gif) | ![Finished](v3/done-1.gif) |

## File names

`<state>-<n>.gif`, for example `thinking-1.gif` or `bash-2.gif`. The state matches a Claude Code action, and `n` is one of its variants. Every file is 512×512 with a transparent background, and the whole scene fits inside the frame.

## Tutorial: show Clawd on your Discord status

### What you need
- The **Discord desktop app** (the browser version can't show this status).
- **Node.js** from [nodejs.org](https://nodejs.org), LTS version.
- **Claude Code** installed and working.
- Your own Discord application (free, takes about a minute, see step 1).

### 1. Create a Discord application
1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) and click **New Application**.
2. Name it something like `Clawd`. Discord shows this name after "Playing", so the status reads "Playing Clawd".
3. On the **General Information** page, copy the **Application ID**.

### 2. Download the program
1. On this page, click **Code → Download ZIP** and unzip it.
2. Move the `app` folder somewhere permanent, for example `Documents\clawd-rpc`. Claude Code runs it from there, so don't delete or move it later.

### 3. Add your Application ID
Open `app/config.json` and replace `YOUR_APPLICATION_ID` with the ID from step 1:

```json
{
  "clientId": "YOUR_APPLICATION_ID",
  "baseUrl": "https://raw.githubusercontent.com/Austurm/clawd-gifs/main/v3"
}
```

Leave `baseUrl` as it is to use the GIFs from this repo.

### 4. Install the hooks
Open a terminal in the `app` folder and run:

```powershell
node setup.js
```

This adds Clawd's hooks to your Claude Code settings (`~/.claude/settings.json`) and saves the previous version as `settings.json.bak`. Running it again is safe and won't add duplicates.

### 5. Turn on activity sharing in Discord
Go to **Settings → Activity Privacy** and turn on **Share your detected activities**.

### 6. Use Claude Code
Start a Claude Code session. Clawd appears on your status within a few seconds. It changes with what Claude is doing:
- Reading, writing or searching code
- Running commands, tests, git or installs
- Subagents, tool failures, permission prompts
- Thinking and finishing, then random idle animations after about a minute

When you close Claude Code, the status clears within a few seconds.

## Troubleshooting

- **Nothing shows:** make sure the Discord desktop app is open and activity sharing is on.
- **Blank picture:** Discord loads each GIF the first time it's needed, so a state can look blank briefly. It should fill in after a moment.
- **Status stays after closing Claude:** Discord can take a few seconds to clear. On Windows, the Claude desktop app sitting in the tray counts as open. On Mac and Linux, or if Claude Code was installed through npm, the status clears after 10 minutes without Claude activity, because the closed-Claude check only finds the Windows app.
- **Want to undo:** remove the Clawd entries from `~/.claude/settings.json`, or restore `settings.json.bak`.

## Credits

The animations come from [MyClawd](https://codechrisb.github.io/MyClawd/) by codechrisb, which describes them as free to use for fun and non-commercial projects.

Clawd, Claude and Claude Code are trademarks of Anthropic. This repository is a fan project and is not affiliated with, endorsed or sponsored by Anthropic.
