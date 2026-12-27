/** English, written from scratch: same bird, same family, its own way of putting things. */
import type { Testi } from './it';
export const en: Testi = {
  titolo: 'Feed your Family', sotto: 'One V. One family. A fair few disasters.', carico: 'Getting the marker ready', errore: 'This browser can’t draw in 3D. Try a newer one.', nonCaricato: 'I can’t download the level. Check your connection and try again.',
  menu: { vola: 'Fly', livelli: 'Levels', infinita: 'Endless flight', negozio: 'Shop', classifica: 'Leaderboard', combo: 'Combos', opzioni: 'Settings', crediti: 'Credits', indietro: 'Back', chiuso: 'Get dinner home in the previous level first', infinitaChiusa: 'Opens after the first level', carico: 'Shaking the marker', record: 'Best', mai: 'Not flown yet', fatta: 'Family fed' },
  corse: {
    terra: ['Earth', 'It shakes. It happens.'], mare: ['Sea', 'Tall waves, soggy worms.'], vulcano: ['Volcano', 'Dinner comes pre-cooked.'], ghiaccio: ['Ice', 'Wrap up warm.'], cielo: ['Stormy sky', 'Scattered cows.'], spazio: ['Space', 'There is no up here.'],
    infinita: ['Endless flight', 'They are always hungry.'],
  },
  tutorial: { tasti: 'A and D, or the arrow keys: left and right', dito: 'Keep your finger down and drag: left and right', vermi: 'Pick up the worms', schiva: 'Whatever turns real will hurt: move over', vita: 'Get dinner home', bravo: 'There you go' },
  hud: { pausa: 'Pause', scegli: 'Pick a power', scegliTasti: 'left and right to choose, Enter to take it', scegliDito: 'drag to choose, tap to take it', grado: 'level {n}', fusione: 'FUSION', nuovo: 'new', comboRotta: 'combo over' },
  pausa: { titolo: 'Paused', riprendi: 'Keep flying', ancora: 'Start over', esci: 'Main menu' },
  fine: {
    casa: 'Dinner is served', perso: 'Crumpled', persoSotto: ['They’re waiting at home. Next time.', 'Paper can always be smoothed out.', 'The little ones need never know.', 'Comes with the flying.', 'Hunger can wait. A bit.'],
    vermi: 'Worms', punti: 'Points', combo: 'Longest combo', schivate: 'Hits taken', vita: 'Life left', metri: 'Distance', sfamati: ['Nobody ate', 'One in three ate', 'Two in three ate', 'All three ate'], tutti: 'No empty beaks', saldo: 'To spend', record: 'New best', ancora: 'Again', avanti: 'Next level', menu: 'Menu', tocca: 'tap to skip',
  },
  invio: { titolo: 'Want a spot on the leaderboard?', segnaposto: 'Nickname', carica: 'Upload', carico: 'Uploading', fatto: 'You’re on the board', posto: 'Rank {n}', dopo: 'No connection: it will send itself later', errore: 'This run doesn’t add up, so it can’t be uploaded', corto: 'At least 2 letters', lungo: '14 letters at most', segni: 'Letters, numbers and not much else', vietato: 'Not that one, pick another', no: 'No thanks' },
  classifica: { titolo: 'Leaderboard', vuota: 'Nobody yet. The spot is yours.', cerco: 'Asking around', spenta: 'The leaderboard isn’t answering. You can still play.', tuo: 'you', nick: 'Who', punti: 'Points', vermi: 'Worms', combo: 'Combo', cancella: 'Delete my scores', sicuro: 'This takes all of them off the leaderboard for good.', siCancella: 'Delete', no: 'Never mind', cancellati: 'Done: you’re off the board', nonCancellati: 'No answer. Try again later.', attesa: 'One score is waiting for a connection', soloQui: 'On this device only' },
  negozio: { titolo: 'Shop', saldo: 'You have', compra: 'Buy', metti: 'Wear', togli: 'Take off', addosso: 'on', manca: '{n} short', parti: { testa: 'Head', occhi: 'Eyes', collo: 'Neck', schiena: 'Back', tratto: 'Line', scia: 'Trail', battito: 'Flap', mossa: 'Stunt', nido: 'For the nest' }, rimborso: 'The old shop has closed down. You get it all back: {n} points.', bene: 'Thanks' },
  comboTitolo: 'Combos', comboScoperte: '{n} of {t} found', comboChiusa: 'Hasn’t happened yet',
  combo: {
    colazione: 'Full breakfast', boccaPiena: 'Mouth full', giroLargo: 'The long way round', crunaDellAgo: 'Eye of the needle', perUnaPiuma: 'By a feather', padreDiFamiglia: 'Responsible adult', spesaVeloce: 'Quick shop', buonVicinato: 'Good neighbours', zooDistratto: 'Careless zoo', faccendeDiCasa: 'Household chores', traffico: 'Rush hour', sangueFreddo: 'Nerves of steel', regaloDiCompleanno: 'Birthday present', dolceEAmaro: 'Bittersweet', nervoso: 'Slightly on edge', nienteDaDichiarare: 'Nothing to declare', casaLontana: 'Far from home', vistaMare: 'Lunch with a view', ordinariaAmministrazione: 'Business as usual', cenaInRitardo: 'Late for dinner', tuttiATavola: 'Everyone to the table', equilibrista: 'Tightrope', leggeDellaGiungla: 'Law of the jungle', giornataNo: 'One of those days', mutuoTrentennale: 'Thirty-year mortgage', amoreDiMamma: 'Out of love',
  },
  gesti: { fila: 'ten worms in a row', schivata: 'dodge', perfetta: 'perfect dodge', filo: 'between two things', bestia: 'dodge an animal', pulito: 'not a scratch', raro: 'rare worm', zigzag: 'zigzag', calamita: 'disaster, untouched', dono: 'power' },
  si: 'Yes', no: 'No',
  opzioni: { titolo: 'Settings', musica: 'Music', effetti: 'Sounds', qualita: 'Graphics', auto: 'Automatic', bassa: 'Light', media: 'Medium', alta: 'High', lingua: 'Language', ridotto: 'Reduced motion', ridottoSotto: 'The route tilts and twists far less', lampi: 'Fewer flashes and shakes', lampiSotto: 'No strong flashes, steadier camera', dialoghi: 'Show thoughts', cancella: 'Start from scratch', cancellaSotto: 'Forget levels, points and purchases on this device', si: 'Forget it all', no: 'No' },
  poteri: {
    calamita: ['Worm magnetism', 'Worms come from further away'], scudo: ['Spare feather', 'Blocks one hit, then grows back'], stormo: ['Relatives', 'A V beside you that gathers too'], fenice: ['Not today', 'You get back up, once'], vento: ['Draught', 'Now and then it shoves things and people aside'], attimo: ['Just a second', 'Time slows after a perfect dodge'],
    inchiostro: ['The good ink', 'Every worm is worth more points'], brodo: ['Hot soup', 'Life creeps back'], becco: ['Wide beak', 'Every so often a worm counts double'], dorata: ['Beginner’s luck', 'A golden worm turns up in the line'], ossa: ['Light bones', 'You change lanes faster'], sangue: ['Cool head', 'Perfect dodges come easier'],
    carta: ['Thick paper', 'Hits hurt less'], fame: ['Real hunger', 'The next power comes sooner'], eco: ['Echo', 'Named combos are worth more'], fortuna: ['Four-leaf clover', 'Plain worms turn out to be special'], zampe: ['Firm grip', 'You drop fewer worms when hit'], botto: ['Firecracker', 'Every few perfect dodges you grab everything'],
    vortice: ['Family reunion', 'Every worm, from every lane'], uovo: ['Iron egg', 'The shield keeps coming back and you rise in one piece'], artificio: ['New Year’s Eve', 'Huge points and constant firecrackers'], eterno: ['Sunday afternoon', 'Time refuses to pass'], uragano: ['Open window', 'The wind clears the way and you weigh nothing'], banchetto: ['Wedding lunch', 'Every worm counts double'],
  },
  crediti: { titolo: 'Credits', testo: 'The drawings, effects, music and code were made for this game. Many of the animals, rocks and plants come from people who share their work with everyone: their names are here.', link: 'All authors and licences' },
  battute: {
    terra: [
      'The ground is shaking. I did say I’d be back for dinner.', 'My father flew low. Easier to see who’s waiting, he said.', 'A crack is just a road that changed its mind.', 'Home is wherever someone is counting the minutes.', 'If it all comes down, at least I can fly.', 'Earthquakes don’t scare me. Coming home with one worm does.', 'The kids think I’m big. I try not to correct them.', 'A tree takes a century to grow and a second to fall. I have three children.', 'A worm weighs nothing. What it means is heavy.', 'The ground is opening up. At least it’s polite about it.', 'You shake more if you stand still.',
    ],
    mare: [
      'The sea has nothing against me. That’s what worries me.', 'All this water, and nobody thirsty at the right time.', 'The youngest asked where it ends. At home, I said.', 'Waves always come back. So do I.', 'A wet worm is still a worm.', 'Nobody teaches you to be a parent. They just push you in.', 'The whale is singing to someone it can’t see. I’m doing the shopping.', 'If I go under, let it be known my feet were full.', 'I promised myself no more promises. Then I watched them sleep.', 'The piano floats. We all cope somehow.', 'Salt stings. In the eyes, I mean. Just the eyes.',
    ],
    vulcano: [
      'They do say dinner is best served hot.', 'All this fire, and the nest is always cold.', 'Everything burns except being hungry.', 'If you love someone you hurry. If you love them a lot, you hurry through a volcano.', 'Ash weighs about what I do. Not a cheerful thought.', 'I wonder if they know how much a whole day weighs.', 'I’m not brave. I’m late.', 'One day they’ll fly on their own. Somewhere else, I hope.', 'The volcano waited a thousand years. Mine won’t wait five minutes.', 'As a kid I wanted to see lava. People change.', 'It’s hot. At home they’ll say I always complain.',
    ],
    ghiaccio: [
      'There’s no such thing as cold. There’s being far away.', 'With all five of us in, the nest is big enough.', 'Frozen wings, one warm thought.', 'Snow is as quiet as they are when they finally sleep.', 'I’d like to say I do it for them. I do it because I wouldn’t know what else to do.', 'Winter passes. Hunger passes later.', 'Penguins share everything. We’re working on it.', 'You slip, you get up, you act like you meant it.', 'I did shut the door. I think. I hope.', 'Ice holds everyone except the ones who trust it.', 'It’s snowing inside my own outline. It’ll pass.',
    ],
    cielo: [
      'This used to be my place. The sky, I mean. Before the cows.', 'Lightning doesn’t choose. I do, and I choose to go home.', 'The cow doesn’t look worried. Maybe it knows something.', 'If the wind has to take me, let it be the right way.', 'Every storm ends. It’s the middle that’s long.', 'Flying is easy. Leaving every morning isn’t.', 'They look at me as if I’d invented food.', 'I’m scared. I’m bringing it with me, my feet are full anyway.', 'That office worker is still on the phone. Someone must be waiting for them too.', 'There goes a flying house. Not ours, please.', 'The wind talks a lot. Never says when it’s done.',
    ],
    spazio: [
      'From up here home is a dot. I’d know it anywhere.', 'No up, no down. Only back.', 'Nobody told me the worms came out this far.', 'The dark is big. Three open beaks are bigger.', 'That starlight left before my grandfather did. And it’s on time.', 'You can be small and needed.', 'A black hole swallows everything and stays hungry. I know the type.', 'When nothing weighs anything, you notice what did.', 'A long way to come for something that fits in a beak. I’d do it again.', 'Out here nobody can hear me. Some days that’s home too.', 'All these stars, and only one light left on.',
    ],
  },
  momenti: {
    via: ['Back soon. I always say that.', 'Something nice for dinner today.', 'Three mouths, two wings. I’ll do the sums on the way.', 'Right. One worm at a time.'],
    colpo: ['I’m fine. Mostly fine.', 'That one was real.', 'They won’t hear about this at home.', 'The worms. Where are the worms.'],
    poca: ['Not now. They’re still hungry.', 'If I stop, dinner stops.', 'One wing is holding. The other is hoping.', 'Think of me as paper. Stubborn paper.'],
    perfetta: ['No idea how I did that. I’d do it the same.', 'Just like that, in front of everyone.', 'My mother would have covered her eyes.'],
    mucchio: ['They’re heavy. It’s a good heavy.', 'This gets us to tomorrow.', 'I can’t see my feet. Good sign.', 'Nobody eyes anyone else’s plate tonight.'],
    casa: ['I can hear them already.', 'That’s my window. If it were a window.', 'Nearly there. Keep those beaks open.'],
    finale: ['Here it is. The part you don’t tell them about.', 'All at once, then. Fine.', 'My house is behind this.'],
    potere: ['Something’s different. Better, hopefully.', 'I could have used this when I was young.', 'I feel almost prepared.'],
    bestia: ['Everyone has a family. Yours is heavier.', 'Excuse me. I have little ones.', 'It’s nothing personal. You’re in a hurry too.'],
    persona: ['Morning. Mind yourself there.', 'That gentleman will be going home too, sooner or later.', 'I wonder who’s waiting for them.'],
    lungo: ['The further I go, the better I know the way back.', 'Another nest, another appetite.', 'As long as I’ve got wings, there’s lunch.', 'I’ll rest when they’re grown. So, never.'],
    nido: ['Eat slowly.', 'Smallest first.', 'I’ve eaten already. Honestly.', 'How was it? Fine. Quiet day.', 'More tomorrow.', 'I’m here. I’m here.'],
    nido_terra: ['Everything shook today. Not dinner.', 'Eat up. The floor’s holding, for now.', 'Bit of traffic. Rhinos.'],
    nido_mare: ['It’s a little salty. Good for you.', 'Wipe your beaks. I’m still working on mine.', 'I passed a whale. It waved.'],
    nido_vulcano: ['It’s hot. For once I didn’t have to blow on it.', 'Tastes of smoke. Say nothing.', 'No, this is not a tan.'],
    nido_ghiaccio: ['Eat, before it freezes.', 'Huddle up. Dinner’s here. Warmth is running late.', 'The door. Who left the door open.'],
    nido_cielo: ['It hailed. Dinner stayed dry, though.', 'Hold on tight. Not with your beak, you need that.', 'The cow’s fine. I asked.'],
    nido_spazio: ['Chew. Crumbs don’t fall up here.', 'I took the long way round. Very long.', 'Yes, that was a black hole. No, don’t touch.'],
    digiuno: ['Whoever’s left, I’m going straight back out. Promise.', 'Share it. I’ll look the other way.', 'First bite tomorrow is yours.', 'It wasn’t enough. I know. I’m off again.'],
  },
};
