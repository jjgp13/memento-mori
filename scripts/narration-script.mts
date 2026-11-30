// Prints the text each wisdom entry is narrated with, as JSON lines ({id, text}), for generating
// assets/sounds/wisdom/<id>.mp3 with ElevenLabs (docs/sounds.md). Only the passage and, for quotes, who
// said it: questions and actions are personalized ({day}, {person}) and stay on screen.
import { AUTHORS, WISDOM } from '../src/lib/wisdom-data';

export function narrationText(id: string) {
  const w = WISDOM.find((x) => x.id === id);
  if (!w) throw new Error(`no wisdom entry ${id}`);
  const passage = (w.modern ?? w.text).trim();
  if (w.type !== 'quote') return passage;
  const a = AUTHORS[w.author];
  // "Ecclesiastes 3:1" on screen; spoken as where it's from, without chapter and verse.
  const who = a.workOnly ? `From ${w.work === 'Psalms' ? 'the Psalms' : w.work}` : a.name;
  return `${passage} … ${who}.`;
}

if (process.argv[1]?.endsWith('narration-script.mts')) {
  for (const w of WISDOM) console.log(JSON.stringify({ id: w.id, text: narrationText(w.id) }));
}
