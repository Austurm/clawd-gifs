# Clawd on your Discord status

Shows what Claude Code is doing on your Discord profile, with one of 129 pixel animations of Clawd.

![A Discord status card cycling through Thinking, Reading files, Running tests, Tests passing, Pushing and Finished a task](assets/banner.gif)

[Set it up](#set-it-up) or [see every animation and when it shows](https://austurm.github.io/clawd-gifs/).

## How it works

Claude Code runs a small hook on each action. The hook tells a background Node program what happened, and that program sets your Discord status: an animation from [`v3/`](v3/) plus a line like "Running tests". After a minute without activity it shuffles idle animations, and it clears when you close Claude Code. No dependencies, nothing to keep running yourself.

## Set it up

### What you need
- The Discord desktop app (the browser version can't show this status).
- Node.js from [nodejs.org](https://nodejs.org), LTS version.
- Claude Code installed and working.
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

## Files

- [`app/`](app/): the program, hooks installer and tests.
- [`v3/`](v3/): the animations, named `<state>-<n>.gif`, 512×512 with a transparent background. [`v3/still/`](v3/still/) has the first frame of each as a PNG, for visitors who turn off motion.
- [`index.html`](index.html): the animation page, built by `node app/make-page.js`. Its fonts are in [`fonts/`](fonts/), under the SIL Open Font License.

## Credits

The animations come from [MyClawd](https://codechrisb.github.io/MyClawd/) by codechrisb, which describes them as free to use for fun and non-commercial projects.

Clawd, Claude and Claude Code are trademarks of Anthropic. This repository is a fan project and is not affiliated with, endorsed or sponsored by Anthropic.
