# Sounds

Every sound in the app is a bundled file made once with ElevenLabs (flow "Memento Mori: app sounds",
2026-11-28). The app never calls ElevenLabs or any other audio service: it stays free to run, works
offline and sends nothing anywhere. Where each file comes from (model, prompt, the take we kept) is in
`assets/sounds/manifest.json`. Code: `src/lib/sounds.ts`, `src/hooks/use-clock-tick.ts`,
`src/components/listen-button.tsx`.

## 1. What plays, and when

| Sound | Where | Default | Switch |
|---|---|---|---|
| Clock tick and tock (3 ticks, 2 tocks, rotated) | 15 beats when the birth-date seconds start; the Life countdown | Onboarding on, Life off | Speaker buttons next to each |
| Singing bowl (`reveal`) | When an onboarding chapter ends on its reveal, going forward only | On | You → Sounds for moments that matter |
| Two rising chime notes (`talked`) | "We talked" on Loves and Today | On | same |
| Knock on wood (`plan`) | Saving a plan | On | same |
| Quiet felt piano, 30 s loop (`opening`) | Under the opening sequence, fading in over 1.5 s and out over 0.6 s | **Off** | You → Music when the app opens |
| Narration of the passage | "Listen" on the wisdom card (opening and Today), English only | Only when tapped | none needed |

Rules (in the spirit of docs/nudges.md):

- Few and quiet. A sound marks a moment the person made happen or reached; nothing plays on its own
  to get attention, and nothing plays on a death reminder by itself.
- Effects and music follow the phone's silent switch and mix with other audio. Narration is started by a
  tap, so it plays through the silent switch and ducks other audio while it lasts, then the app goes back
  to quiet mode.
- The opening music steps back to 0.1 volume while a passage is read.
- The narration is a computer-generated voice, and the You screen says so.

## 2. Making or changing a sound

1. Generate takes with the ElevenLabs connector on the same flow (`flow` in the manifest). Sound effects:
   `eleven_text_to_sound_v3`, a one-sentence prompt naming the sound, its texture and the space, 4 takes.
   Music: `eleven_music_v2_5`, instrumental, describing the sound and its energy across the clip.
2. Download the takes to a folder outside the repo, named after the `take` in the manifest
   (e.g. `tick1.mp3`).
3. Pick takes by listening. Without ears, measure: one clean strike (one onset), the pitch you asked for,
   a smooth decay, steady loudness for music. That is how the first set was picked.
4. Update `take`, `generation` and `prompt` in the manifest, then
   `python scripts/process-sounds.py <folder>`: it trims each effect to its strike, fades the tail,
   levels it to `peakDb`, and turns the music into a seamless loop (its last 1.5 s fade over its start).

Short effects stay WAV (no decoder delay on the first tick); longer ones are MP3.

`scripts/make-clock-sounds.py` is the old synthesized tick and tock, kept as a fallback that needs no
account. It writes `tick.wav`/`tock.wav`, which the app no longer loads.

## 3. Narration

- What is read: the passage as shown (`modern` if there is one, else `text`) and, for quotes, who said
  it ("… Marcus Aurelius."; Ecclesiastes and the Psalms are named by book, without chapter and verse).
  Questions and actions are not recorded: they are personalized ({day}, {person}) and stay on screen.
  `npx tsx scripts/narration-script.mts` prints the exact text for every entry.
- Voice: "Victor - Documentary Voice" (ElevenLabs library, calm American baritone), model `eleven_v3`,
  no audio tags, 2 takes per entry. The manifest records which take each clip uses.
- `python scripts/process-sounds.py <folder> --wisdom` trims silence, levels each clip and writes
  `assets/sounds/wisdom/<id>.mp3` (mono, 24 kHz, 40 kbps) and the index `src/lib/wisdom-audio.ts`
  (Metro needs a literal `require()` per file). An entry with no clip has no Listen button.
- When a wisdom entry's English text changes, its clip must be made again; so must a new entry's.
- Other languages: not recorded yet. Spanish is next (its quotes are verified or our own translation,
  docs/wisdom.md §5), ideally with a native voice; the other nine wait for their libraries.

## 4. Licence and cost

Generated on the account's paid (Creator) plan, whose terms cover using the output in a product; check
ElevenLabs' current terms before launch and keep this note in step. The first set cost about 38,300
credits of the monthly allowance: effects about 85, music about 1,920 (4 takes of 32 s), narration
36,214 (one credit per character, 2 takes of every entry).
