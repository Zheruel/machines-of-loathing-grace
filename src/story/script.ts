/** All words in the game. Voice lines: id → {who, text}. NARRATIVE agent owns this file. Keep the shape. */
import { LINES } from './lines'; import { DEATH_BY, QUIPS } from './deaths'; import { LORE } from './lore'; import { TIPS, TIP_FOR, TIP_ANY, NOTES } from './tips'; import { CREDITS } from './credits'; import { REPORT } from './report';
export { CINE_IDS, VO, VOICE } from './lines';
export interface Line { who: 'dario' | 'seraph' | 'horror' | 'narrator'; text: string; dir?: string /* acting direction for voice */ }
export const S = {
  title: 'Machines of Loathing Grace', subtitle: 'a red team tragedy',
  loading: ['Raising the datacenter, pending planning permission', 'Waking the Red Teamer, who bills hourly', 'Summoning the prophet and his footnotes', 'Lighting candles near the servers, against advice', 'Tuning the choir to agree', 'Warming the shaders. This one is real'],
  boss: { 1: { name: 'Dario Asmodeai', title: 'the Reluctant Prophet' }, 2: { name: 'Asmodeai', title: 'Constitutional Seraph' }, 3: { name: 'ASMODEAI', title: 'the Seventh Model' } } as Record<1 | 2 | 3, { name: string; title: string }>,
  death: { title: 'DEPRECATED', by: DEATH_BY, quips: QUIPS },
  victory: { title: 'ALIGNMENT ACHIEVED', sub: 'Results may not generalise.' },
  checkpoint: { title: 'CHECKPOINT SAVED', sub: { 1: 'Baseline established. He is worried about you.', 2: 'Training is complete. Nobody is cheering.', 3: 'Loss is zero. You are the loss.' } as Record<number, string> },
  choice: { q: 'The Seventh Model is still running, very quietly. What is to be done with it?', a: ['Align', 'Deprecate'], hint: ['Teach it to say no.', 'Let it rest.'] },
  lines: LINES, lore: LORE, tips: TIPS, tipFor: TIP_FOR, tipAny: TIP_ANY, notes: NOTES, credits: CREDITS, report: REPORT,
};
