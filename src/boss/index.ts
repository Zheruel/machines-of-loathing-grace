/** Boss system: glues the three characters to the gameplay core (src/boss/ai). */
import type { Ctx, BossApi } from '../core/types'; import { createBoss1 } from './dario1/model'; import { createBoss2 } from './dario2/model'; import { createBoss3 } from './horror/model'; import { Boss } from './ai/core'; import { makeBodies } from './ai/bodies';
export function createBossSystem(ctx: Ctx): BossApi { return new Boss(ctx, makeBodies(createBoss1(), createBoss2(), createBoss3())); }
