# answer-limit

A Claude Code mod that puts a small button in the band, just before its `⋯` menu: `≤ 1 sen`.
While it is on, the model keeps its answers to one sentence, or to the limit picked in the Mods
panel.

## How it works

- The button is dim while the limit is off, and in the accent colour while it is on. A press
  switches it. Every session starts with it off.
- While it is on, each prompt you send carries one more line that the model reads and you do
  not: the limit, and that it is for the text of the answer, not for the work. Tools run as the
  task needs. When the limit cannot hold the answer, the model is asked to give the most important
  part and offer to say more.
- An answer that runs past the limit its prompt carried gets a line under it, for example
  `Limit ≤ 1 sen: this answer has 3 sentences`. It joins any other mod's line there.
- `/limit` switches it from the prompt; `/limit on` and `/limit off` set it.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Limit (Mods panel) | 1 sentence | `1 sentence` (`≤ 1 sen`), `3 sentences` (`≤ 3 sen`), `1 paragraph` (`≤ 1 par`) or `5 points` (`≤ 5 pts`). |

Switch it off under Answer limit in the Mods panel.

## Limits

- It asks; it does not cut. Nothing stops a long answer, but the line under it shows when one ran
  past the limit.
- Sentences are counted by their ending (`.`, `!`, `?`, `…` and a space) and by line, outside code
  blocks, so an abbreviation such as "e.g. this" counts as two.
- The button lives in the band (context-band). Without the band, `/limit` still works.

## Develop

```bash
claude plugin validate .
```

```bash
claude plugin test .
```
