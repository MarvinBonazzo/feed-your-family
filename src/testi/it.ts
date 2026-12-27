import type { Mossa, Capo } from '../gioco/regole';
import type { CorsaId } from '../gioco/livelli';
/** Tutti i testi del gioco in italiano. Le battute parlate stanno in battute.ts, i nomi dei vestiti nei cataloghi. */
export const it = {
  gioca: 'Corri', continua: 'Continua', indietro: 'Indietro', livelli: 'Livelli', negozio: 'Armadio', classifica: 'Classifica', combo: 'Combo', opzioni: 'Impostazioni', chiudi: 'Chiudi',
  carico: 'Sto disegnando', prontoTocca: 'Tocca per correre',
  motto: 'Sessanta secondi, mille ostacoli, un bacio.',
  // prima volta
  chiSei: 'Tu sei', chiAmi: 'Vuoi baciare', lui: 'Lui', lei: 'Lei', lingua: 'Lingua', andiamo: 'Andiamo',
  // livelli
  corsa: { matrimonio: 'Matrimonio in autostrada', ufficio: 'Ufficio in fondo al mare', supermercato: 'Supermercato sulla luna', condominio: 'Riunione nel vulcano', fattoria: 'Discoteca in fattoria', aeroporto: 'Aeroporto medievale', infinita: 'Finché dura' } as Record<CorsaId, string>,
  sotto: { matrimonio: 'Gli invitati sono in seconda corsia.', ufficio: 'Riunione alle nove, a novemila metri.', supermercato: 'Offerte che non pesano niente.', condominio: 'Ordine del giorno: la lava.', fattoria: 'Le galline ballano dalle quattro.', aeroporto: 'Il drago parte dal cancello sette.', infinita: 'Non finisce. Quasi.' } as Record<CorsaId, string>,
  chiuso: 'Finisci prima il livello precedente', chiusoInfinita: 'Si apre dopo il primo bacio', record: 'Record', maiFatto: 'Mai corso', difficolta: 'Difficoltà',
  // in corsa
  mosse: { schivata: 'Schivata', parkour: 'Parkour', tetto: 'Sul tetto', rimbalzo: 'Rimbalzo', scivolata: 'Scivolata', spinta: 'Spinta', laterale: 'Calcio laterale', volante: 'Calcio volante', atterramento: 'Sgambetto', picchiata: 'Picchiata', trampolino: 'Trampolino', involo: 'Cambio in volo' } as Record<Mossa, string>,
  pelo: 'Per un pelo', capi: { giacca: 'giacca', scarpe: 'scarpe', maglia: 'maglia', pantaloni: 'pantaloni', mutande: 'mutande' } as Record<Capo, string>,
  capiF: { giacca: 'giacca', scarpe: 'scarpe', maglia: 'maglia', pantaloni: 'gonna', mutande: 'mutande' } as Record<Capo, string>,
  perso: 'Via: {x}', ripreso: 'Di nuovo addosso: {x}', metri: 'm', pausa: 'Pausa', riprendi: 'Riprendi', ricomincia: 'Ricomincia', esci: 'Torna al menu',
  // tutorial
  lez: { lato: 'Spostati', su: 'Salta', giu: 'Scivola', calcio: 'Salta addosso' }, lezDito: { lato: 'Trascina di lato', su: 'Trascina in su', giu: 'Trascina in giù', calcio: 'In su, adesso' }, spazio: 'SPAZIO',
  // fine
  bacio: 'Bacio', nudo: 'Senza più niente addosso', punti: 'Punti', comboMax: 'Combo massima', vestiti: 'Vestiti rimasti', distanza: 'Distanza', nuovoRecord: 'Nuovo record', alPortafoglio: 'Nel portafoglio',
  nick: 'Il tuo nickname', carica: 'Carica', caricato: 'Sei in classifica: {n}°', caricatoFuori: 'Caricato', inAttesa: 'Niente rete: parte da solo appena torna', nickCorto: 'Servono almeno 2 lettere', nickNo: 'Questo nickname non va bene, scegline un altro', carico2: 'Carico…', nonCaricato: 'Non sono riuscito a caricarlo. Riprova.',
  riprova: 'Riprova', prossimo: 'Prossimo livello', condividi: 'Condividi', copiato: 'Copiato', invito: 'Ho fatto {p} punti in “{l}”. Fai di meglio, se hai il coraggio di restare in mutande.', sbloccato: 'Aperto: {x}', comboNuove: 'Combo scoperte', menuC: 'Menu', provaNo: 'Questa partita non si può caricare',
  // classifica
  mondiale: 'Classifica mondiale', vuota: 'Nessuno ha ancora corso qui. Il primo posto è tuo.', attendi: 'Chiedo in giro…', nonRaggiungo: 'La classifica non risponde. I tuoi punti restano qui e partono dopo.', tu: 'tu', cancella: 'Cancella i miei punteggi', cancellaSicuro: 'Cancello tutti i tuoi punteggi, qui e online?', cancellati: 'Cancellati', si: 'Sì, cancella', no: 'No', tuoPosto: 'Il tuo posto', comboC: 'Combo', vestitiC: 'Vestiti', cancellaDopo: 'Tolti da qui. Online spariscono appena torna la rete.',
  // negozio
  io: 'Io', amata: 'Chi amo', compra: 'Compra', indossa: 'Indossa', togli: 'Togli', addosso: 'Addosso', tuo: 'Tuo', mancano: 'Mancano {n}', completi: 'Completi', salvaCompleto: 'Salva questo completo', completo: 'Completo {n}', nessuno: 'Niente', prova: 'In prova', base: 'I vestiti di partenza', butta: 'Butta via', cambia: 'Cambia',
  parti: { cappello: 'Cappelli', giacca: 'Giacche', maglia: 'Maglie', pantaloni: 'Pantaloni', scarpe: 'Scarpe', mutande: 'Mutande', gadget: 'Gadget' }, partiF: { cappello: 'Cappelli', giacca: 'Giacche', maglia: 'Maglie', pantaloni: 'Gonne e pantaloni', scarpe: 'Scarpe', mutande: 'Mutande', gadget: 'Gadget' },
  // combo
  scoperte: '{a} scoperte su {b}', segreta: 'Ancora da scoprire', unaVolta: 'fatta una volta', volte: 'fatta {n} volte',
  nomi: { primoAppuntamento: 'Primo appuntamento', cuoreInGola: 'Cuore in gola', scusiPermesso: 'Scusi, permesso', senzaRancore: 'Senza rancore', colpoDiFulmine: 'Colpo di fulmine', gambeMolli: 'Gambe molli', divanoLetto: 'Divano letto', farfalleNelloStomaco: 'Farfalle nello stomaco', amoreAPrimaVista: 'Amore a prima vista', tettoCheScotta: 'Tetto che scotta', serenata: 'Serenata', sottoLeCoperte: 'Sotto le coperte', bacioRubato: 'Bacio rubato', gelosia: 'Gelosia', lettereMaiSpedite: 'Lettere mai spedite', traslocoInsieme: 'Trasloco insieme', cenaDaiSuoi: 'Cena dai suoi', testimoneDiNozze: 'Testimone di nozze', lunaDiMiele: 'Luna di miele', crisiDelSettimoAnno: 'Crisi del settimo anno', cadereInPiedi: 'Cadere in piedi', lancioDelBouquet: 'Lancio del bouquet', finoAllaFine: 'Fino alla fine', tuttaColpaMia: 'Tutta colpa mia', nonTiMeriti: 'Non ti merito', sposamiDomani: 'Sposami domani', perSempre: 'Per sempre', unSoloBacio: 'Un solo bacio' } as Record<string, string>,
  // impostazioni
  musica: 'Musica', voci: 'Voci', effetti: 'Effetti', qualita: 'Grafica', auto: 'Automatica', bassa: 'Leggera', media: 'Media', alta: 'Alta', ridotto: 'Meno scosse e lampi', sottotitoli: 'Sottotitoli', acceso: 'Sì', spento: 'No', rifaiLezione: 'Rivedi la lezione', personaggi: 'Personaggi', crediti: 'Crediti', aiuto: 'Come si gioca',
  comandi: [['A  D  o frecce', 'cambi corsia'], ['Spazio', 'salti: davanti a un mobile è parkour, all’ultimo contro una persona è un calcio volante'], ['S o freccia giù', 'scivoli; in aria torni giù di colpo'], ['Di lato, contro chi ti affianca', 'lo spingi']] as [string, string][],
  comandiDito: [['Dito a sinistra o a destra', 'cambi corsia, anche senza mai staccarlo'], ['Dito in su', 'salti: davanti a un mobile è parkour, all’ultimo contro una persona è un calcio volante'], ['Dito in giù', 'scivoli; in aria torni giù di colpo'], ['Di lato, contro chi ti affianca', 'lo spingi']] as [string, string][],
  creditiTesto: 'Le persone e gli oggetti veri vengono da librerie libere. Musica, disegni e parole sono fatti apposta. L’elenco completo è nel codice del gioco.',
  creditiRighe: [['Persone', 'fatte con MPFB e MakeHuman, mosse con i movimenti registrati dalla Carnegie Mellon University.'], ['Oggetti', 'modelli di Poly Haven, di pubblico dominio.'], ['Rumori', 'raccolte di pubblico dominio da OpenGameArt.'], ['Voci', 'generate al computer con Chatterbox: nessuna imita una persona vera.'], ['Classifica', 'archivi pubblici della rete Nostr. Ci finiscono il nickname, i punti e i comandi della partita. Nient’altro.']] as [string, string][],
  codice: 'Codice e crediti completi', gira: 'Meglio in verticale o in orizzontale: scegli tu.', errore: 'Questo browser non riesce a disegnare in 3D. Prova con Chrome, Edge o Safari aggiornati.',
};
export type Testi = typeof it;
