import type { CorsaId } from '../../gioco/livelli';
import type { Tema } from './tipi';
import { matrimonio } from './matrimonio';
import { ufficio } from './ufficio';
import { supermercato } from './supermercato';
import { condominio } from './condominio';
import { fattoria } from './fattoria';
import { aeroporto } from './aeroporto';
/** l'infinita non ha un mondo suo: prende in prestito quelli dei livelli già finiti */
export const TEMI: Partial<Record<CorsaId, Tema>> & { matrimonio: Tema } = { matrimonio, ufficio, supermercato, condominio, fattoria, aeroporto };
