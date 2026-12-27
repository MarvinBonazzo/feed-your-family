import type { Ambiente } from '../../gioco/livelli';
import type { Tema } from '../mondo/tipi';
import { cielo } from './cielo';
import { ghiaccio } from './ghiaccio';
import { mare } from './mare';
import { spazio } from './spazio';
import { terra } from './terra';
import { vulcano } from './vulcano';

export const TEMI: Record<Ambiente, Tema> = { terra, mare, vulcano, ghiaccio, cielo, spazio };
