import type { CorsaId } from '../../gioco/livelli';
import type { Tema } from './tipi';
import { matrimonio } from './matrimonio';
export const TEMI: Partial<Record<CorsaId, Tema>> & { matrimonio: Tema } = { matrimonio };
