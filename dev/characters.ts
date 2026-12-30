/** Registry for the viewer. Lazy imports: one broken module never breaks another agent's page. */
import type { Character } from '../src/kit/Character';
export const CHARACTERS: Record<string, () => Promise<Character>> = {
  player: async () => (await import('../src/player/model')).createPlayer(),
  boss1: async () => (await import('../src/boss/dario1/model')).createBoss1(),
  boss2: async () => (await import('../src/boss/dario2/model')).createBoss2(),
  boss3: async () => (await import('../src/boss/horror/model')).createBoss3(),
};
