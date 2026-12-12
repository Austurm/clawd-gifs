# Clawd GIFs for Discord Rich Presence

Animated Clawd pictures used as the large image in a Discord status while using [Claude Code](https://claude.com/claude-code). Every state has one or more animation versions, stored in [`v2/`](v2/).

| Thinking | Running commands | Writing code | Finished |
|:---:|:---:|:---:|:---:|
| ![Thinking](v2/thinking-1.gif) | ![Running commands](v2/bash-1.gif) | ![Writing code](v2/writing-1.gif) | ![Finished](v2/done-1.gif) |

## File names

`<state>-<n>.gif`, for example `thinking-1.gif` or `bash-2.gif`. Each state name matches a Claude Code action, and `n` is one of the variants for that state. Every file is 512×512 with a transparent background.

## Usage

Point Discord Rich Presence at a file's raw URL:

```
https://raw.githubusercontent.com/Austurm/clawd-gifs/main/v2/thinking-1.gif
```

## Credits

The animations come from [MyClawd](https://codechrisb.github.io/MyClawd/) by codechrisb, which describes them as free to use for fun and non-commercial projects.

Clawd, Claude and Claude Code are trademarks of Anthropic. This repository is a fan project and is not affiliated with, endorsed or sponsored by Anthropic.
