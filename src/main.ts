import { App } from './app/app';
import { PROVE } from './classifica/archivio';

const app = new App();
// le prove guardano dentro, ma giocano con gli stessi tasti e le stesse dita di tutti
if (PROVE) (window as unknown as { app: App }).app = app;
void app.parti();
