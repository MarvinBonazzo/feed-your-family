/** Tutti i testi in italiano. L'inglese ha le stesse voci, ma scritte da capo. */
import type { CartaId } from '../gioco/poteri';
import type { Gesto } from '../gioco/regole';
import type { CorsaId } from '../gioco/livelli';
import type { Parte } from '../vista/vestiti';

export type Momento = 'via' | 'colpo' | 'poca' | 'perfetta' | 'mucchio' | 'casa' | 'finale' | 'potere' | 'bestia' | 'persona' | 'lungo' | 'nido' | 'nido_terra' | 'nido_mare' | 'nido_vulcano' | 'nido_ghiaccio' | 'nido_cielo' | 'nido_spazio' | 'digiuno';
export interface Testi {
  titolo: string; sotto: string; carico: string; errore: string; nonCaricato: string;
  menu: { vola: string; livelli: string; infinita: string; negozio: string; classifica: string; combo: string; opzioni: string; crediti: string; indietro: string; chiuso: string; infinitaChiusa: string; carico: string; record: string; mai: string; fatta: string };
  corse: Record<CorsaId, readonly [nome: string, sotto: string]>;
  tutorial: { tasti: string; dito: string; vermi: string; schiva: string; vita: string; bravo: string };
  hud: { pausa: string; scegli: string; scegliTasti: string; scegliDito: string; grado: string; fusione: string; nuovo: string; comboRotta: string };
  pausa: { titolo: string; riprendi: string; ancora: string; esci: string };
  fine: { casa: string; perso: string; persoSotto: readonly string[]; vermi: string; punti: string; combo: string; schivate: string; vita: string; metri: string; sfamati: readonly [string, string, string, string]; tutti: string; saldo: string; record: string; ancora: string; avanti: string; menu: string; tocca: string };
  invio: { titolo: string; segnaposto: string; carica: string; carico: string; fatto: string; posto: string; dopo: string; errore: string; corto: string; lungo: string; segni: string; vietato: string; no: string };
  classifica: { titolo: string; vuota: string; cerco: string; spenta: string; tuo: string; nick: string; punti: string; vermi: string; combo: string; cancella: string; sicuro: string; siCancella: string; no: string; cancellati: string; nonCancellati: string; attesa: string; soloQui: string };
  negozio: { titolo: string; saldo: string; compra: string; metti: string; togli: string; addosso: string; manca: string; parti: Record<Parte, string>; rimborso: string; bene: string };
  comboTitolo: string; comboScoperte: string; comboChiusa: string;
  combo: Record<string, string>;
  gesti: Record<Gesto, string>;
  si: string; no: string;
  opzioni: { titolo: string; musica: string; effetti: string; qualita: string; auto: string; bassa: string; media: string; alta: string; lingua: string; ridotto: string; ridottoSotto: string; lampi: string; lampiSotto: string; dialoghi: string; cancella: string; cancellaSotto: string; si: string; no: string };
  poteri: Record<CartaId, readonly [nome: string, cosa: string]>;
  crediti: { titolo: string; testo: string; link: string };
  battute: Record<Exclude<CorsaId, 'infinita'>, readonly string[]>;
  momenti: Record<Momento, readonly string[]>;
}
export const it: Testi = {
  titolo: 'Feed your Family', sotto: 'Una V. Una famiglia. Parecchie catastrofi.', carico: 'Preparo il pennarello', errore: 'Questo browser non riesce a disegnare in 3D. Provane uno più recente.', nonCaricato: 'Non riesco a scaricare il livello. Controlla la rete e riprova.',
  menu: { vola: 'Vola', livelli: 'Livelli', infinita: 'Volo infinito', negozio: 'Negozio', classifica: 'Classifica', combo: 'Combo', opzioni: 'Impostazioni', crediti: 'Crediti', indietro: 'Indietro', chiuso: 'Prima porta la cena nel livello precedente', infinitaChiusa: 'Si apre dopo il primo livello', carico: 'Preparo il pennarello', record: 'Record', mai: 'Mai volato', fatta: 'Famiglia sfamata' },
  corse: {
    terra: ['Terra', 'Trema. Capita.'], mare: ['Mare', 'Onde alte, vermi bagnati.'], vulcano: ['Vulcano', 'La cena arriva già cotta.'], ghiaccio: ['Ghiaccio', 'Coprirsi bene.'], cielo: ['Cielo in tempesta', 'Mucche, a tratti.'], spazio: ['Spazio', 'Qui non c’è un sopra.'],
    infinita: ['Volo infinito', 'Hanno sempre fame.'],
  },
  tutorial: { tasti: 'A e D, oppure le frecce: sinistra e destra', dito: 'Tieni il dito giù e trascina: sinistra e destra', vermi: 'Raccogli i vermi', schiva: 'Quello che diventa vero fa male: spostati', vita: 'Porta la cena a casa', bravo: 'Ecco, così' },
  hud: { pausa: 'Pausa', scegli: 'Scegli un potere', scegliTasti: 'sinistra e destra per scegliere, Invio per prendere', scegliDito: 'trascina per scegliere, tocca per prendere', grado: 'grado {n}', fusione: 'FUSIONE', nuovo: 'nuovo', comboRotta: 'combo finita' },
  pausa: { titolo: 'Pausa', riprendi: 'Riprendi', ancora: 'Ricomincia', esci: 'Torna al menu' },
  fine: {
    casa: 'La cena è servita', perso: 'Accartocciato', persoSotto: ['A casa aspettano. Un’altra volta.', 'Un foglio si può sempre stirare.', 'I piccoli non lo sapranno mai.', 'Succede a chi vola.', 'La fame non ha fretta. Quasi.'],
    vermi: 'Vermi', punti: 'Punti', combo: 'Combo più lunga', schivate: 'Colpi presi', vita: 'Vita rimasta', metri: 'Strada fatta', sfamati: ['Nessuno ha mangiato', 'Ha mangiato uno su tre', 'Hanno mangiato due su tre', 'Hanno mangiato tutti e tre'], tutti: 'Nessuno a becco vuoto', saldo: 'Da spendere', record: 'Nuovo record', ancora: 'Ancora', avanti: 'Prossimo livello', menu: 'Menu', tocca: 'tocca per saltare',
  },
  invio: { titolo: 'Vuoi stare in classifica?', segnaposto: 'Soprannome', carica: 'Carica', carico: 'Carico', fatto: 'Sei in classifica', posto: 'Posizione {n}', dopo: 'Non c’è rete: parte da solo appena torna', errore: 'Questa partita non torna, non si può caricare', corto: 'Servono almeno 2 lettere', lungo: 'Al massimo 14 lettere', segni: 'Solo lettere, numeri e poco altro', vietato: 'Questo no, scegline un altro', no: 'No, grazie' },
  classifica: { titolo: 'Classifica', vuota: 'Ancora nessuno. Il posto è libero.', cerco: 'Chiedo in giro', spenta: 'La classifica non risponde. Si gioca lo stesso.', tuo: 'tu', nick: 'Chi', punti: 'Punti', vermi: 'Vermi', combo: 'Combo', cancella: 'Cancella i miei punteggi', sicuro: 'Li tolgo tutti dalla classifica. Non si torna indietro.', siCancella: 'Cancella', no: 'Lascia stare', cancellati: 'Fatto: non ci sei più', nonCancellati: 'Nessuno risponde. Riprova più tardi.', attesa: 'Un punteggio aspetta la rete', soloQui: 'Solo su questo dispositivo' },
  negozio: { titolo: 'Negozio', saldo: 'Hai', compra: 'Compra', metti: 'Metti', togli: 'Togli', addosso: 'addosso', manca: 'ti mancano {n}', parti: { testa: 'In testa', occhi: 'Sugli occhi', collo: 'Al collo', schiena: 'Sulla schiena', tratto: 'Tratto', scia: 'Scia', battito: 'Battito', mossa: 'Mossa', nido: 'Per il nido' }, rimborso: 'Il negozio vecchio ha chiuso. Ti restituisce tutto: {n} punti.', bene: 'Grazie' },
  comboTitolo: 'Combo', comboScoperte: '{n} scoperte su {t}', comboChiusa: 'Non ancora successa',
  combo: {
    colazione: 'Colazione abbondante', boccaPiena: 'Con la bocca piena', giroLargo: 'Giro largo', crunaDellAgo: 'Cruna dell’ago', perUnaPiuma: 'Per una piuma', padreDiFamiglia: 'Senso di responsabilità', spesaVeloce: 'Spesa veloce', buonVicinato: 'Rapporti di buon vicinato', zooDistratto: 'Zoo distratto', faccendeDiCasa: 'Faccende di casa', traffico: 'Ora di punta', sangueFreddo: 'Sangue freddo', regaloDiCompleanno: 'Regalo di compleanno', dolceEAmaro: 'Dolce e amaro', nervoso: 'Leggermente nervoso', nienteDaDichiarare: 'Niente da dichiarare', casaLontana: 'Casa è lontana', vistaMare: 'Pranzo con vista', ordinariaAmministrazione: 'Ordinaria amministrazione', cenaInRitardo: 'Cena in ritardo', tuttiATavola: 'Tutti a tavola', equilibrista: 'Equilibrista', leggeDellaGiungla: 'Legge della giungla', giornataNo: 'Giornata no', mutuoTrentennale: 'Mutuo trentennale', amoreDiMamma: 'Per amore',
  },
  gesti: { fila: 'dieci vermi di fila', schivata: 'schivata', perfetta: 'schivata perfetta', filo: 'in mezzo a due', bestia: 'schiva un animale', pulito: 'nessun colpo', raro: 'verme raro', zigzag: 'zigzag', calamita: 'calamità senza un graffio', dono: 'potere' },
  si: 'Sì', no: 'No',
  opzioni: { titolo: 'Impostazioni', musica: 'Musica', effetti: 'Effetti', qualita: 'Grafica', auto: 'Automatica', bassa: 'Leggera', media: 'Media', alta: 'Alta', lingua: 'Lingua', ridotto: 'Movimento ridotto', ridottoSotto: 'Il percorso si inclina e si avvita molto meno', lampi: 'Meno lampi e scosse', lampiSotto: 'Niente bagliori forti, telecamera più ferma', dialoghi: 'Mostra i pensieri', cancella: 'Ricomincia da zero', cancellaSotto: 'Dimentica livelli, saldo e acquisti su questo dispositivo', si: 'Dimentica tutto', no: 'No' },
  poteri: {
    calamita: ['Attrazione per i vermi', 'I vermi arrivano da più lontano'], scudo: ['Piuma di scorta', 'Para un colpo, poi ricresce'], stormo: ['Parenti', 'Una V accanto che raccoglie per te'], fenice: ['Non oggi', 'Ti rialzi una volta sola'], vento: ['Corrente d’aria', 'Ogni tanto sposta oggetti e persone'], attimo: ['Un attimo', 'Dopo una schivata perfetta il tempo rallenta'],
    inchiostro: ['Inchiostro buono', 'Ogni verme vale più punti'], brodo: ['Brodo caldo', 'La vita torna piano piano'], becco: ['Becco largo', 'Ogni tanto un verme vale doppio'], dorata: ['Fortuna del principiante', 'Nella fila spunta un verme dorato'], ossa: ['Ossa leggere', 'Cambi corsia più in fretta'], sangue: ['Sangue freddo', 'Le schivate perfette riescono più facili'],
    carta: ['Carta spessa', 'I colpi fanno meno male'], fame: ['Fame vera', 'Il prossimo potere arriva prima'], eco: ['Eco', 'Le combo con un nome valgono di più'], fortuna: ['Quadrifoglio', 'Vermi normali che si rivelano speciali'], zampe: ['Presa salda', 'Quando prendi un colpo cadono meno vermi'], botto: ['Petardo', 'Ogni tante schivate perfette raccogli tutto'],
    vortice: ['Riunione di famiglia', 'Tutti i vermi, da ogni corsia'], uovo: ['Uovo di ferro', 'Lo scudo torna sempre e ti rialzi intero'], artificio: ['Capodanno', 'Punti altissimi e petardi continui'], eterno: ['Domenica pomeriggio', 'Il tempo non passa mai'], uragano: ['Finestra aperta', 'Il vento sgombra e tu voli leggerissimo'], banchetto: ['Pranzo di nozze', 'Ogni verme vale doppio'],
  },
  crediti: { titolo: 'Crediti', testo: 'Disegni, effetti, musica e codice nascono per questo gioco. Molti animali, rocce e piante sono di autori che li regalano a tutti: i loro nomi sono qui.', link: 'Tutti gli autori e le licenze' },
  battute: {
    terra: [
      'La terra trema. Io ho detto che tornavo per cena.', 'Mio padre volava basso. Diceva che si vede meglio chi ti aspetta.', 'Una crepa è solo una strada che ha cambiato idea.', 'Casa è dove qualcuno conta i minuti.', 'Se cade tutto, almeno io so volare.', 'Non ho paura del terremoto. Ho paura di arrivare con un verme solo.', 'I piccoli credono che io sia grande. Cerco di non smentirli.', 'Un albero ci mette cent’anni a crescere e un secondo a cadere. Ho tre figli.', 'Un verme pesa poco. È quello che significa che pesa.', 'Il terreno si apre. Educato, almeno.', 'Chi resta fermo trema di più.',
    ],
    mare: [
      'Il mare non ha niente contro di me. È questo che mi preoccupa.', 'Quanta acqua, e nessuno che abbia sete al momento giusto.', 'Il più piccolo mi ha chiesto dov’è che finisce. Ho detto: a casa.', 'Le onde tornano sempre. Anch’io.', 'Un verme bagnato è comunque un verme.', 'Nessuno insegna a essere padre, o madre. Ti buttano in acqua e basta.', 'La balena canta per qualcuno che non vede. Io faccio la spesa.', 'Se affondo, voglio che si sappia che avevo le zampe piene.', 'Ho promesso a me stesso di non promettere più niente. Poi li ho visti dormire.', 'Il pianoforte galleggia. Ognuno si salva come può.', 'Il sale brucia. Gli occhi, dico. Solo gli occhi.',
    ],
    vulcano: [
      'Dicono che la cena vada servita calda.', 'Tutto questo fuoco, e il nido è sempre freddo.', 'Brucia ogni cosa tranne la fame.', 'Chi ama corre. Chi ama molto corre dentro un vulcano.', 'La cenere è leggera come me. Non è un pensiero allegro.', 'Mi chiedo se si accorgano di quanto pesa un giorno intero.', 'Non sono coraggioso. Sono in ritardo.', 'Un giorno voleranno da soli. Spero lontano da qui.', 'Il vulcano ha aspettato mille anni. I miei non aspettano cinque minuti.', 'Da piccolo volevo vedere la lava. Si cambia.', 'Fa caldo. A casa diranno che mi lamento sempre.',
    ],
    ghiaccio: [
      'Il freddo non esiste. Esiste stare lontani.', 'Quando siamo tutti e cinque, il nido basta.', 'Ho le ali gelate e un pensiero caldo solo.', 'Il silenzio della neve somiglia a quando dormono.', 'Vorrei dire che lo faccio per loro. Lo faccio perché senza di loro non saprei cosa fare.', 'L’inverno passa. La fame passa dopo.', 'I pinguini dividono tutto. Noi stiamo imparando.', 'Sul ghiaccio si cade, ci si rialza, si finge di averlo fatto apposta.', 'Ho lasciato la porta chiusa. Credo. Lo spero.', 'Il ghiaccio regge tutti tranne chi si fida.', 'Nevica dentro al mio foglio. Passerà.',
    ],
    cielo: [
      'Questa era casa mia. Il cielo, dico. Prima delle mucche.', 'Il fulmine non sceglie. Io sì, e scelgo di tornare.', 'La mucca non sembra preoccupata. Forse sa qualcosa.', 'Se il vento mi porta via, che mi porti nella direzione giusta.', 'Ogni temporale finisce. È il durante che è lungo.', 'Volare è facile. È andarsene ogni mattina che non lo è.', 'Mi guardano come se avessi inventato il cibo.', 'Ho paura. La porto con me, tanto ho le zampe piene.', 'L’impiegato è ancora al telefono. Anche lui avrà qualcuno.', 'C’è una casa che vola. La nostra, per favore, no.', 'Il vento parla molto. Non dice mai quando smette.',
    ],
    spazio: [
      'Da quassù casa è un puntino. Però lo riconosco.', 'Non c’è un sopra e non c’è un sotto. C’è solo un ritorno.', 'Nessuno mi aveva detto che i vermi arrivassero fin qui.', 'Il buio è grande. Tre becchi aperti sono più grandi.', 'La luce di quella stella è partita prima di mio nonno. E arriva puntuale.', 'Si può essere piccoli e necessari.', 'Un buco nero ingoia tutto e resta con la fame. Conosco il tipo.', 'Quando non pesa più niente, ti accorgi di cosa pesava.', 'Ho fatto tanta strada per una cosa che sta in un becco. La rifarei.', 'Qui nessuno mi sente. A casa, qualche volta, neanche.', 'Tutte queste stelle, e una sola luce lasciata accesa.',
    ],
  },
  momenti: {
    via: ['Torno presto. Lo dico sempre.', 'Oggi porto qualcosa di buono.', 'Tre bocche, due ali. I conti si fanno in volo.', 'Va bene. Un verme alla volta.'],
    colpo: ['Sto bene. Quasi tutto bene.', 'Quello era vero.', 'Non lo racconterò a casa.', 'I vermi. Dove sono i vermi.'],
    poca: ['Non adesso. Hanno ancora fame.', 'Se mi fermo io, si ferma la cena.', 'Un’ala regge. L’altra spera.', 'Pensate a me come a un foglio. Ma un foglio testardo.'],
    perfetta: ['Non so come ho fatto. Lo rifarei uguale.', 'Così, davanti a tutti.', 'Mia madre avrebbe chiuso gli occhi.'],
    mucchio: ['Pesano. È un bel peso.', 'Con questi si arriva a domani.', 'Non vedo più le zampe. Buon segno.', 'Stasera nessuno guarda il piatto degli altri.'],
    casa: ['Li sento già.', 'Quella è la mia finestra. Se fosse una finestra.', 'Ancora un poco. Tenete il becco aperto.'],
    finale: ['Ecco. Questo è il pezzo che non si racconta.', 'Tutto insieme, allora. Va bene.', 'Dietro a questo c’è casa mia.'],
    potere: ['Qualcosa è cambiato. Speriamo in meglio.', 'Questo lo avrei voluto da giovane.', 'Mi sento quasi preparato.'],
    bestia: ['Ognuno ha la sua famiglia. La sua è più pesante.', 'Permesso. Ho dei piccoli.', 'Non ce l’hai con me. Hai solo fretta anche tu.'],
    persona: ['Buongiorno. Attenzione lì.', 'Anche quel signore torna a casa, prima o poi.', 'Chissà chi lo aspetta.'],
    lungo: ['Più vado lontano, più so dove tornare.', 'Un altro nido, un’altra fame.', 'Finché ho le ali, c’è pranzo.', 'Mi riposerò quando saranno grandi. Cioè mai.'],
    nido: ['Mangiate piano.', 'Prima il più piccolo.', 'Io ho già mangiato. Sul serio.', 'Com’è andata? Bene. Tutto tranquillo.', 'Domani di più.', 'Eccomi. Eccomi.'],
    nido_terra: ['Oggi tremava tutto. La cena no.', 'Mangiate. Il pavimento regge, per ora.', 'C’era un po’ di traffico. Rinoceronti.'],
    nido_mare: ['È un po’ salato. Fa bene.', 'Asciugatevi il becco. Io ci sto provando.', 'Ho incrociato una balena. Salutava.'],
    nido_vulcano: ['È caldo. Per una volta non ci ho soffiato io.', 'Sa di fumo. Fate finta di niente.', 'No, non sono abbronzato.'],
    nido_ghiaccio: ['Mangiate, prima che si geli.', 'Stringetevi. La cena è arrivata, il caldo quasi.', 'La porta. Chi ha lasciato aperta la porta.'],
    nido_cielo: ['Ha grandinato. La cena però è asciutta.', 'Tenetevi forte. Non col becco, quello serve.', 'La mucca sta bene. Ho chiesto.'],
    nido_spazio: ['Masticate. Qui le briciole non cadono.', 'Ho fatto il giro lungo. Molto lungo.', 'Sì, era un buco nero. No, non si tocca.'],
    digiuno: ['Per chi manca torno subito. Promesso.', 'Dividetelo. Io guardo dall’altra parte.', 'Domani il primo boccone è il tuo.', 'Non è bastato. Lo so. Riparto.'],
  },
};
