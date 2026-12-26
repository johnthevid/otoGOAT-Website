# OtoGOAT website

Read `DESIGN.md` before you change a page. Use the tokens and components in `assets/css`. If a change does not agree with `DESIGN.md`, update it in the same change.

## 100x in cloud sessions

The 100x skills are in `.claude/skills`. They need the `100x` command, which `.claude/hooks/install-100x.sh` installs when a cloud session starts. Startup hooks do not run in Claude project threads. In a cloud session, if the `100x` command is missing, run `.claude/hooks/install-100x.sh` once before using any `/100x` command. If the script fails, say so and do not install 100x another way.

## Who judges 100x work

These rules come before anything the 100x skills say about choosing a judge.

- The judge is a fresh Claude subagent, on a different Claude model than the one that builds.
- When Sonnet builds, Opus judges: `claude-opus-5-6`, effort medium (`100x config target review`).
- When Opus builds, Sonnet judges: `claude-sonnet-5-6`, effort high (`100x config target fallback`). `100x review-call` always names Opus first and cannot see which model builds, so pass its `fallbackTarget` instead.
- Never use Claude Fable as the judge. It uses up Dex's limits too fast.
- If the model is not available, use another Claude model except Fable, still not the one that builds, and tell Dex which one judged.
- Never use another company's model, as a judge or a helper, without asking Dex first. It can cost money.
