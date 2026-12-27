import { App } from './app/app';
import { PROVE } from './classifica/archivio';
import { suono } from './audio/suono';
import { dati } from './app/memoria';

const app = new App();
// le prove guardano dentro, ma volano con gli stessi tasti e le stesse dita di tutti
if (PROVE) Object.assign(window, { app, suono, dati });
void app.parti();
