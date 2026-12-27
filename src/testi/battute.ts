/**
 * Quello che si dicono. Lui e lei parlano sul serio, sempre: di quello che hanno attorno non si accorgono, o lo trattano come una cosa normale.
 * `io` è chi corre, `amata` è chi aspetta, al telefono. {maschile|femminile} segue il sesso di chi parla; di chi ascolta non si dice mai il sesso, così le
 * frasi vanno bene in tutte e quattro le combinazioni. L'inglese è scritto da capo. Ogni riga ha il suo file: public/audio/voci/<lingua>/<m|f>/<id>.mp3
 */
import type { CorsaId } from '../gioco/livelli';
import type { Capo } from '../gioco/regole';
import type { Lingua } from '../vista/temi/tipi';
import type { Sesso } from '../vista/vestiti/atlante';

export interface Battuta { chi: 'io' | 'amata'; it: string; en: string }
const io = (it: string, en: string): Battuta => ({ chi: 'io', it, en }), am = (it: string, en: string): Battuta => ({ chi: 'amata', it, en });
export const BATTUTE = {
  // ---- matrimonio in autostrada
  mat_i1: io('Pronto? Sì, sto arrivando. Stavolta arrivo davvero.', 'Hello? Yeah, I’m on my way. Properly, this time.'),
  mat_i2: am('L’hai detto anche a Natale.', 'You said that at Christmas.'),
  mat_i3: io('Non ti muovere. Ho una cosa da dirti, e la voglio dire da vicino.', 'Stay there. There’s something I need to say, and not over the phone.'),
  mat_i4: am('Dove sei?', 'Where are you?'),
  mat_i5: io('In mezzo a un matrimonio. Non il nostro.', 'In the middle of a wedding. Not ours.'),
  mat_1: io('Avevo paura di arrivare tardi. Poi ho capito che avevo paura di arrivare.', 'I used to be scared of turning up late. Turns out I was just scared of turning up.'),
  mat_2: io('Qui tutti hanno promesso qualcosa a qualcuno. Io avevo promesso solo di chiamare.', 'Everyone here has promised somebody something. All I ever promised was to call.'),
  mat_3: io('Non so se ci si sposa per non restare soli. Io intanto corro.', 'Maybe people get married so they won’t be alone. I don’t know. I’m running.'),
  mat_4: io('Mia madre diceva che l’amore è una strada. Non aveva mai parlato di corsie.', 'My mother used to say love is a road. She never mentioned lanes.'),
  mat_5: am('Ho messo su il caffè. Non so nemmeno perché.', 'I’ve put the kettle on. I’m not even sure why.'),
  // ---- ufficio in fondo al mare
  uff_i1: io('Ho lasciato il lavoro. Adesso, credo.', 'I’ve quit my job. Just now, I think.'),
  uff_i2: am('E l’affitto?', 'And the rent?'),
  uff_i3: io('Sto uscendo prima, oggi. Molto prima della pensione.', 'I’m leaving early today. About thirty years early.'),
  uff_1: io('Ho timbrato il cartellino per anni, invece di dirti che mi mancavi.', 'All those years clocking in, when I could have told you I missed you.'),
  uff_2: io('Quaggiù il tempo pesa di più. Me lo sento sulle spalle.', 'Time weighs more down here. I can feel it on my shoulders.'),
  uff_3: io('Ho scritto ottomila mail. Nessuna era per te.', 'I’ve written eight thousand emails. Not one of them was to you.'),
  uff_4: io('Se trattengo il fiato abbastanza a lungo, mi torna in mente la tua voce.', 'If I hold my breath long enough, your voice comes back to me.'),
  uff_5: io('Mi hanno offerto una promozione. Ho chiesto se si poteva abbracciare qualcuno.', 'They offered me a promotion. I asked if it came with someone to hold.'),
  uff_6: am('Respira. Parla piano. Io ci sono.', 'Breathe. Slow down. I’m here.'),
  // ---- supermercato sulla luna
  sup_i1: am('Se passi dal supermercato, prendi il latte.', 'If you’re passing the shops, get some milk.'),
  sup_i2: io('Ti porto me. Può bastare?', 'I’m bringing me. Will that do?'),
  sup_i3: io('Non sono mai {stato|stata} così lontano da casa. Però la direzione è giusta.', 'I’ve never been this far from home. Right direction, though.'),
  sup_1: io('Da quassù casa tua si copre con un pollice. Non l’ho fatto.', 'From up here I could cover your house with my thumb. I didn’t.'),
  sup_2: io('Ho passato la vita a scegliere fra due yogurt uguali. Con te non ho dovuto scegliere.', 'I’ve spent my life choosing between two identical yoghurts. With you, there was nothing to choose.'),
  sup_3: io('Qui ogni cosa pesa un sesto. Tranne quello che non ti ho detto.', 'Everything weighs a sixth up here. Except the things I never told you.'),
  sup_4: io('C’è una fila che non finisce mai. Io per te l’ho già fatta.', 'There’s a queue here that never ends. I’ve already done mine, for you.'),
  sup_5: am('Non era per il latte. Era per farti tornare.', 'It was never about the milk. I just wanted you to come back.'),
  // ---- riunione di condominio nel vulcano
  con_i1: io('C’è la riunione di condominio. Non mi fermo.', 'There’s a residents’ meeting on. I’m not stopping.'),
  con_i2: am('Almeno saluta.', 'You could at least say hello.'),
  con_i3: io('Qui si sta scaldando la situazione. Tu non preoccuparti.', 'Things are heating up in here. Don’t you worry.'),
  con_1: io('Loro litigano per le scale. Noi litigavamo per il silenzio.', 'They’re fighting about the stairs. We used to fight about the silence.'),
  con_2: io('Sotto di me brucia tutto. Dentro anche, ma da più tempo.', 'Everything’s burning underneath me. Inside too, but that started earlier.'),
  con_3: io('Ho votato contro ogni cosa, per paura di dire un solo sì.', 'I’ve voted against everything, just so I’d never have to say yes.'),
  con_4: io('Se crolla tutto, voglio essere dalla tua parte del muro.', 'If it all comes down, I want to be on your side of the wall.'),
  con_5: am('Ti lascio la porta aperta.', 'I’ll leave the door open.'),
  // ---- discoteca in fattoria
  fat_i1: io('Senti la musica? Non è per noi. Facciamo finta di sì.', 'Hear that music? It isn’t for us. Let’s pretend it is.'),
  fat_i2: am('Si sente fin qui.', 'I can hear it from here.'),
  fat_i3: io('È tardi. Lo so che è tardi. Aspettami lo stesso.', 'It’s late. I know it’s late. Wait for me anyway.'),
  fat_1: io('Ti ricordi che non sapevo ballare? Non so ancora ballare.', 'Remember how I couldn’t dance? I still can’t.'),
  fat_2: io('Ho visto troppe albe con le persone sbagliate.', 'I’ve seen too many sunrises with the wrong people.'),
  fat_3: io('C’è chi riempie la notte di gente. A me ne manca una sola.', 'Some people fill the night with a crowd. I’m only missing one.'),
  fat_4: io('Da {piccolo|piccola} pensavo che il cuore battesse forte per farsi sentire da qualcuno.', 'When I was small, I thought hearts beat loudly so that somebody would hear.'),
  fat_5: am('Quando arrivi balliamo piano.', 'When you get here, we’ll dance slowly.'),
  // ---- aeroporto medievale
  aer_i1: am('Il mio volo è alle sei.', 'My flight’s at six.'),
  aer_i2: io('Allora arrivo alle cinque e cinquantanove.', 'Then I’ll be there at five fifty-nine.'),
  aer_i3: io('Non salire. Ti chiedo solo questo. Non salire.', 'Don’t board. That’s all I’m asking. Don’t board.'),
  aer_1: io('Non ho bagagli. Ho lasciato tutto per strada, e si corre meglio.', 'No luggage. I dropped it all on the way, and it’s easier to run.'),
  aer_2: io('Una volta per amore si moriva. Adesso si chiede il rimborso.', 'People used to die for love. Now they ask for a refund.'),
  aer_3: io('Ti ho fatto aspettare così tanto che le scuse non bastano. Per questo corro.', 'I’ve kept you waiting so long that sorry won’t cover it. That’s why I’m running.'),
  aer_4: io('Se parti, ti seguo. Se resti, resto.', 'If you go, I’ll follow. If you stay, I’m staying.'),
  aer_5: am('Hanno chiamato il mio nome. Non mi sono {alzato|alzata}.', 'They called my name. I didn’t get up.'),
  // ---- corsa infinita
  inf_i1: io('Ti vedo. Sei lì davanti. Non correre.', 'I can see you. You’re right there. Don’t run.'),
  inf_i2: am('Non corro. Sei tu che vai piano.', 'I’m not running. You’re just slow.'),
  inf_i3: io('Va bene. Allora corriamo.', 'All right. We run, then.'),
  inf_1: io('Non importa quanto manca. Importa che manchi tu.', 'It doesn’t matter how far it is. It matters that it’s you.'),
  inf_2: io('Ogni volta che la mia voce ti raggiunge, sei già un passo più in là.', 'Every time my voice reaches you, you’re already one step further on.'),
  inf_3: io('Forse l’amore è soltanto tenere lo stesso passo.', 'Maybe love is only keeping the same pace.'),
  inf_4: io('Ho smesso di contare i metri. Conto le volte che ti volti.', 'I’ve stopped counting the metres. I count the times you look back.'),
  inf_5: io('Potrei fermarmi. Ci ho pensato. È durato un secondo.', 'I could stop. I did think about it. For about a second.'),
  inf_6: am('Ancora un po’. Ci siamo quasi.', 'A little further. We’re nearly there.'),
  // ---- quello che si perde e quello che torna
  via_giacca1: io('Era la giacca del primo appuntamento.', 'That was my first-date jacket.'),
  via_giacca2: io('Tanto faceva caldo.', 'It was too warm for it anyway.'),
  via_scarpe1: io('Arriverò {scalzo|scalza}. Ma arriverò.', 'I’ll get there barefoot. But I’ll get there.'),
  via_scarpe2: io('Quelle scarpe mi portavano sempre nel posto sbagliato.', 'Those shoes only ever took me to the wrong places.'),
  via_maglia1: io('Uno strato in meno, fra il mio cuore e il tuo.', 'One layer less, between my heart and yours.'),
  via_maglia2: io('Me l’avevi regalata tu. Scusa.', 'You gave me that one. I’m sorry.'),
  via_pantaloni1: io('Non guardare. Anzi, guarda. Sono io.', 'Don’t look. No, do look. This is me.'),
  via_pantaloni2: io('La dignità la recupero domani.', 'I’ll pick up my dignity tomorrow.'),
  tor_1: io('Certe cose tornano, se non ti fermi.', 'Some things do come back, if you keep going.'),
  tor_2: io('Piano piano mi rimetto insieme.', 'Bit by bit, I’m putting myself back together.'),
  sti_1: io('Quando penso a te, il corpo va da solo.', 'When I think of you, my body just goes.'),
  sti_2: io('Non so come ho fatto. So per chi.', 'I don’t know how I did that. I know who for.'),
  sti_3: io('La paura mi è venuta dopo.', 'I only got scared afterwards.'),
  qua_1: io('Non mi è rimasto niente da nascondere.', 'I’ve got nothing left to hide.'),
  qua_2: io('Se mi ami adesso, mi ami davvero.', 'If you love me now, you really love me.'),
  // ---- sconfitta
  nud_1: io('Non così. Non volevo che mi vedessi così.', 'Not like this. I didn’t want you to see me like this.'),
  nud_2: io('Dammi un minuto. Ricomincio da capo.', 'Give me a minute. I’ll start again.'),
  nud_3: io('Ho perso tutto. Tranne la strada.', 'I’ve lost everything. Except the way.'),
  nud_4: am('Mettiti qualcosa e riprova. Io resto qui.', 'Put something on and try again. I’m not going anywhere.'),
  // ---- il bacio
  bac_mat1: am('Ce l’hai fatta.', 'You made it.'), bac_mat2: io('Ci ho messo solo tutta la vita.', 'It only took my whole life.'),
  bac_uff1: io('In ufficio non ci torno più.', 'I’m not going back to the office.'), bac_uff2: am('Allora resta.', 'Then stay.'),
  bac_sup1: io('Ho dimenticato il latte.', 'I forgot the milk.'), bac_sup2: am('Lo so.', 'I know.'),
  bac_con1: am('Scotti.', 'You’re burning up.'), bac_con2: io('Da quando ti conosco.', 'Ever since I met you.'),
  bac_fat1: io('Balli?', 'Shall we?'), bac_fat2: am('Ti aspetto dalla prima canzone.', 'I’ve been waiting since the first song.'),
  bac_aer1: io('Sono le cinque e cinquantanove.', 'It’s five fifty-nine.'), bac_aer2: am('Il volo è partito. Io no.', 'The plane’s gone. I haven’t.'),
  bac_inf1: io('Eccomi.', 'Here I am.'), bac_inf2: am('Lo sapevo che eri tu.', 'I knew it was you.'),
} satisfies Record<string, Battuta>;
export type BattutaId = keyof typeof BATTUTE;
type Scena = readonly BattutaId[];
const uno = (...v: BattutaId[]): readonly Scena[] => v.map((x) => [x]);
/** cosa si può sentire in ogni corsa: all'inizio e mentre si corre */
export const SCENE: Record<CorsaId, { inizio: readonly Scena[]; corsa: readonly Scena[]; bacio: Scena }> = {
  matrimonio: { inizio: [['mat_i1', 'mat_i2'], ['mat_i4', 'mat_i5'], ['mat_i3']], corsa: uno('mat_1', 'mat_2', 'mat_5', 'mat_4', 'mat_3'), bacio: ['bac_mat1', 'bac_mat2'] },
  ufficio: { inizio: [['uff_i1', 'uff_i2'], ['uff_i3']], corsa: uno('uff_3', 'uff_1', 'uff_6', 'uff_2', 'uff_5', 'uff_4'), bacio: ['bac_uff1', 'bac_uff2'] },
  supermercato: { inizio: [['sup_i1', 'sup_i2'], ['sup_i3']], corsa: uno('sup_1', 'sup_3', 'sup_5', 'sup_2', 'sup_4'), bacio: ['bac_sup1', 'bac_sup2'] },
  condominio: { inizio: [['con_i1', 'con_i2'], ['con_i3']], corsa: uno('con_1', 'con_4', 'con_5', 'con_2', 'con_3'), bacio: ['bac_con1', 'bac_con2'] },
  fattoria: { inizio: [['fat_i1', 'fat_i2'], ['fat_i3']], corsa: uno('fat_1', 'fat_3', 'fat_5', 'fat_2', 'fat_4'), bacio: ['bac_fat1', 'bac_fat2'] },
  aeroporto: { inizio: [['aer_i1', 'aer_i2'], ['aer_i3']], corsa: uno('aer_1', 'aer_3', 'aer_5', 'aer_2', 'aer_4'), bacio: ['bac_aer1', 'bac_aer2'] },
  infinita: { inizio: [['inf_i1', 'inf_i2'], ['inf_i3']], corsa: uno('inf_1', 'inf_5', 'inf_6', 'inf_2', 'inf_4', 'inf_3'), bacio: ['bac_inf1', 'bac_inf2'] },
};
export const PERSI: Record<Capo, readonly BattutaId[]> = { giacca: ['via_giacca1', 'via_giacca2'], scarpe: ['via_scarpe1', 'via_scarpe2'], maglia: ['via_maglia1', 'via_maglia2'], pantaloni: ['via_pantaloni1', 'via_pantaloni2'], mutande: [] };
export const TORNATI: readonly BattutaId[] = ['tor_1', 'tor_2'], STILE: readonly BattutaId[] = ['sti_1', 'sti_2', 'sti_3'], QUASI: readonly BattutaId[] = ['qua_1', 'qua_2'], NUDO: readonly BattutaId[] = ['nud_1', 'nud_4', 'nud_2', 'nud_3'];
/** servono in ogni corsa */
export const SEMPRE: readonly BattutaId[] = [...Object.values(PERSI).flat(), ...TORNATI, ...STILE, ...QUASI, ...NUDO];
export const testo = (id: BattutaId, l: Lingua, s: Sesso): string => BATTUTE[id][l].replace(/\{([^|}]*)\|([^}]*)\}/g, (_, m: string, f: string) => (s === 'm' ? m : f));
