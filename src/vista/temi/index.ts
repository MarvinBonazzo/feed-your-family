import type { Ambiente } from '../../gioco/livelli';
import type { Tema } from '../mondo/tipi';
import { vulcano } from './vulcano';

export const TEMI = { vulcano } as unknown as Record<Ambiente, Tema>;
