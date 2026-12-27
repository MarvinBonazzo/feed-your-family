import { App } from './app/app';
import { PROVE } from './classifica/archivio';
import { suono } from './audio/suono';

const app = new App();
// le prove guardano dentro, ma giocano con gli stessi tasti e le stesse dita di tutti
if (PROVE) Object.assign(window, { app, suono });
void app.parti();
