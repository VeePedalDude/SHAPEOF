# The Shape It Wants Us In: project rules

Start with `docs/MASTER.md`: what the game is, where things are, how to run it, and the rules for several chats at once.
Then read `docs/STATUS.md`, `docs/DESIGN.md` and `docs/DECISIONS.md` before starting work.
`reference/` holds old material: look, but treat none of it as decided.

## Design belongs to KC
- Don't design ahead of KC. Story, look, sound, characters and mechanics come from him.
- If something needed isn't in the docs, ask. Don't fill the gap with an invention.
- Tooling and test benches are fine to propose. Label any stand-in content PLACEHOLDER.
- This is a fresh start (2026-12-21). Nothing from The Veiled Order or earlier builds
  carries over unless KC brings it back.

## Keeping the docs true
- Log a decision in `docs/DECISIONS.md` only once KC has made it. Suggestions are not decisions.
- Open questions go in the "Open" list there.

## Files
- Never edit or overwrite anything in `assets/source/`. Write converted copies to
  `assets/art/` or `assets/audio/`, using a script in `tools/` so they can be remade.
- Engines and libraries are installed as pinned dependencies, not copied into the repo.
- Record the source and license of any third-party code, font, sound or art in
  `docs/THIRD_PARTY.md` when it is added. Ask KC before adding anything GPL.
- Never commit passwords, keys or tokens.

## Working
- Run the game and check a change before calling it done. Say what was tested and what wasn't.
