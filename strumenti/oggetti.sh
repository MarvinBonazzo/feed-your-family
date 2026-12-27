# costruisce gli oggetti, quattro per volta: strumenti/oggetti.sh [nome ...]
source "$(dirname "${BASH_SOURCE[0]}")/ambiente.sh"
N="${@:-pianoforte betoniera frigorifero transenna materasso tavolata cassa_a cassa_b pendola tappeto tubo scala vassoio telefono calice tavolo_a tavolo_b tavolo_c divano_a divano_b divano_c divano_d auto bancone_a bancone_b bancone_c barriera_a barriera_b armadio_a armadio_b armadio_c scatola l_stivale l_torta l_faldone l_vaso l_melagrana l_sveglia l_pianta l_sturalavandini l_valigia}"
mkdir -p sorgenti_pesanti/cose
echo $N | tr ' ' '\n' | xargs -P 3 -I{} bash -c '"$BLENDER_EXE" --background --python strumenti/blender/oggetti.py -- {} sorgenti_pesanti/cose/{} > sorgenti_pesanti/cose/{}.log 2>&1; grep -E "FATTO|Error:|Error |line [0-9]+, in" sorgenti_pesanti/cose/{}.log | grep -v HIP | sed "s/^/{}: /"'
