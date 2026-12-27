"""Chi si incontra per strada. Tutti adulti, tutti diversi: eta', corpo, viso, abiti, modo di camminare."""
A = 'african'; C = 'caucasian'; S = 'asian'
# braccia: (sinistra, avanti, su) rispetto al petto
VASSOIO = {'upperarm_r': (-.5, .32, -.8), 'lowerarm_r': (-.22, .52, .82), 'hand_r': (-.55, .8, .1)}; P_VASSOIO = {'r': (0, 0, 1)}
SCATOLA = {'upperarm_l': (.24, .2, -.95), 'upperarm_r': (-.24, .2, -.95), 'lowerarm_l': (.02, .99, -.06), 'lowerarm_r': (-.02, .99, -.06), 'hand_l': (-.25, .97, .0), 'hand_r': (.25, .97, .0)}; P_SCATOLA = {'l': (-1, .1, .35), 'r': (1, .1, .35)}
TELEFONO = {'upperarm_r': (-.12, .38, -.92), 'lowerarm_r': (.34, .8, .5), 'hand_r': (.3, .75, .6), 'neck_01': (0, .5, .87), 'head': (0, .62, .78)}; P_TELEFONO = {'r': (.35, -.75, .55)}
CALICE = {'upperarm_l': (.3, .3, -.9), 'lowerarm_l': (-.12, .85, .5), 'hand_l': (-.1, .9, .42)}; P_CALICE = {'l': (-1, .2, 0)}

P = {
    'cameriere': dict(sesso='m', eta=.56, muscoli=.55, peso=.48, alto=.62, razza=C, pelle='middleage_caucasian_male', occhi='brown', ciglia='eyebrow006', capelli='short04', vestiti=['toigo_suit_with_dinner_jacket', 'shoes03'], tinte={'short04': (.42, .33, .27)},
                      forme={'nose-hump-incr': .7, 'chin-prominent-incr': .4, 'head-rectangular': .5}, passo='104_28:2.008:2.958', braccia=VASSOIO, palmi=P_VASSOIO, dita={'l': 20, 'r': 8}),
    'cameriera': dict(sesso='f', eta=.66, muscoli=.45, peso=.5, alto=.56, razza=S, pelle='middleage_asian_female', occhi='brown', ciglia='eyebrow002', capelli='rehmanpolanski_hair_bun_brown', vestiti=['toigo_female_double-breasted_suit', 'toigo_ballet_flats'],
                      forme={'head-oval': .3, 'head-age-incr': .35, 'nose-volume-incr': .3, 'chin-prominent-incr': .4}, passo='82_11:2.933:4.158', braccia=VASSOIO, palmi=P_VASSOIO, dita={'l': 20, 'r': 8}),
    'invitata': dict(sesso='f', eta=.52, muscoli=.5, peso=.46, alto=.6, razza=C, pelle='toigo_light_skin_with_natural_makeup', occhi='green', ciglia='eyebrow010', capelli='toigo_inverted_bob', vestiti=['toigo_halter_dress_knee_length', 'toigo_ballet_flats_with_bows'],
                     forme={'nose-point-up': .4, 'head-diamond': .4}, passo='91_11:5.858:7.058', braccia=CALICE, palmi=P_CALICE, dita={'l': 50, 'r': 22}),
    'zia': dict(sesso='f', eta=.86, muscoli=.4, peso=.8, alto=.36, razza=C, pelle='old_caucasian_female', occhi='blue', ciglia='eyebrow004', capelli='toigo_curled_under_bob', vestiti=['toigo_camisole_dress_with_full_skirt', 'toigo_flats'], occhiali='spamrakuen_sagerfrogs_glasses_04',
                forme={'head-round': .6, 'nose-volume-incr': .5, 'stomach-tone-decr': .6, 'head-fat-incr': .6}, tinte={'toigo_curled_under_bob': (1.7, 1.75, 1.95)}, passo='105_10:18.608:20.383', dita=24, largo=.26, gonna='toigo_camisole_dress_with_full_skirt'),
    'zio': dict(sesso='m', eta=.84, muscoli=.45, peso=.86, alto=.5, razza=C, pelle='old_caucasian_male', occhi='grey', ciglia='eyebrow008', capelli='short04', vestiti=['toigo_male_double-breasted_suit', 'shoes01'], baffi='rehmanpolanski_moustache_viking',
                forme={'stomach-pregnant-incr': .55, 'nose-volume-incr': .8, 'head-fat-incr': .7, 'head-round': .5}, tinte={'short04': (3.6, 3.6, 3.7), 'toigo_male_double-breasted_suit': (1.7, 1.15, .95)}, passo='111_34:10.983:12.408', orlo=('toigo_male_double-breasted_suit', 'toigo_male_double-breasted_suit', .034, .5, .07, .014, .05), fodera=True, braccia=CALICE, palmi=P_CALICE, dita={'l': 50, 'r': 24}, largo=.24),
    'corridrice': dict(sesso='f', eta=.5, muscoli=.72, peso=.42, alto=.62, razza=A, pelle='young_african_female', occhi='brown', ciglia='eyebrow003', capelli='ponytail01', vestiti=['female_sportsuit01', 'shoes05'],
                       forme={'head-oval': .5}, tinte={'female_sportsuit01': (1.05, 1.6, .9), 'ponytail01': (.35, .33, .33)}, passo='104_01:1.108:1.933', corre=True, dita=52, taglia={'shoes05': .1}),
    'corridore': dict(sesso='m', eta=.78, muscoli=.42, peso=.82, alto=.45, razza=S, pelle='middleage_asian_male', occhi='brown', ciglia='eyebrow005', capelli='short01', vestiti=['elvs_crude_t-shirt_male', 'toigo_wool_pants', 'shoes06'], occhiali='spamrakuen_sagerfrogs_glasses_02',
                      forme={'stomach-pregnant-incr': .4, 'head-round': .3, 'head-fat-incr': .3, 'head-age-incr': .5, 'chin-width-incr': .5, 'nose-volume-incr': .5}, tinte={'elvs_crude_t-shirt_male': (1, .47, .1), 'toigo_wool_pants': (.7, .85, 1.5)}, passo='104_01:1.108:1.933', corre=True, dita=52, largo=.26, orlo=('elvs_crude_t-shirt_male', 'toigo_wool_pants', .024, .3, .07, 0, .03)),
    'traslocatore': dict(sesso='m', eta=.6, muscoli=.86, peso=.68, alto=.63, razza=A, pelle='middleage_african_male', occhi='brown', ciglia='eyebrow009', capelli='afro01', vestiti=['male_worksuit01', 'toigo_ankle_boots_male'],
                         forme={'head-square': .6, 'chin-width-incr': .5}, tinte={'male_worksuit01': (.92, .92, .95)}, passo='104_19:2.283:3.458', braccia=SCATOLA, palmi=P_SCATOLA, dita=30),
    'traslocatrice': dict(sesso='f', eta=.56, muscoli=.76, peso=.62, alto=.6, razza=C, pelle='toigo_light_skin_female_ginger', occhi='bluegreen', ciglia='eyebrow007', capelli='elvs_unkempt_french_braid', vestiti=['female_casualsuit01', 'shoes02'],
                          forme={'head-square': .3, 'nose-width1-incr': .3}, tinte={'female_casualsuit01': (1.15, .95, .8)}, passo='111_36:8.533:9.683', braccia=SCATOLA, palmi=P_SCATOLA, dita=30),
    'distratto': dict(sesso='m', eta=.5, muscoli=.42, peso=.4, alto=.6, razza=C, pelle='young_caucasian_male', occhi='brownlight', ciglia='eyebrow001', capelli='short03', vestiti=['male_casualsuit05', 'shoes05'], occhiali='spamrakuen_tbm_glasses_frames_01',
                      forme={'head-triangular': .4, 'nose-scale-vert-incr': .4}, passo='91_22:12.633:13.658', braccia=TELEFONO, palmi=P_TELEFONO, dita={'l': 24, 'r': 46}),
    'distratta': dict(sesso='f', eta=.62, muscoli=.45, peso=.55, alto=.5, razza=A, pelle='middleage_african_female', occhi='brown', ciglia='eyebrow011', capelli='toigo_blunt_bob', vestiti=['female_elegantsuit01', 'toigo_flats'], occhiali='spamrakuen_sagerfrogs_glasses_01',
                      forme={'head-round': .3}, tinte={'female_elegantsuit01': (1.25, 1.1, 1.3), 'toigo_blunt_bob': (.36, .27, .22)}, passo='91_22:12.633:13.658', braccia=TELEFONO, palmi=P_TELEFONO, dita={'l': 24, 'r': 46}),
    'nonna': dict(sesso='f', eta=.92, muscoli=.35, peso=.6, alto=.38, razza=S, pelle='old_asian_female', occhi='brown', ciglia='eyebrow012', capelli='rehmanpolanski_hair_bun_brown', vestiti=['toigo_fisherman_sweater', 'toigo_long_full_skirt', 'toigo_flats'], occhiali='spamrakuen_tbm_glasses_frames_01', gonna='toigo_long_full_skirt', liscia=True, largo=.24,
                  forme={'head-age-incr': .5, 'nose-point-down': .4}, tinte={'rehmanpolanski_hair_bun_brown': (2.6, 3.2, 4.2)}, passo='91_10:18.608:20.383', dita=30, lancia=True),
    'capo': dict(sesso='m', eta=.72, muscoli=.5, peso=.74, alto=.55, razza=C, pelle='onlytheghosts_old_eurasian_male', occhi='deepblue', ciglia='eyebrow008', capelli=None, vestiti=['toigo_male_suit_tie_and_jacket', 'shoes04'], baffi='rehmanpolanski_moustache_viking',
                 forme={'head-square': .5, 'nose-volume-incr': .5, 'stomach-pregnant-incr': .25, 'head-fat-incr': .4}, orlo=('toigo_male_suit_tie_and_jacket', 'toigo_male_suit_tie_and_jacket', .046, .72, .07, .016, .06), passo='104_28:2.008:2.958', dita=30, largo=.2, lancia=True),
    'fattore': dict(sesso='m', eta=.8, muscoli=.6, peso=.56, alto=.58, razza=C, pelle='old_caucasian_male', occhi='lightblue', ciglia='eyebrow008', capelli='short04', vestiti=['male_casualsuit01', 'culturalibre_male_boots'], barba='grinsegold_beard_sigmund_wip', cappello='fedora01', stivali={'male_casualsuit01': .27},
                    forme={'nose-hump-incr': .6, 'head-rectangular': .5}, tinge={'fedora01': (.62, .46, .27)}, tinte={'short04': (2.8, 2.7, 2.6)}, passo='104_19:2.283:3.458', dita=30, lancia=True),
}
LANCIO = '111_33:4.35:7.35'
LITIGA = '80_48:5.2:8.4'
SALUTA = '111_37:0.1:2.6'
