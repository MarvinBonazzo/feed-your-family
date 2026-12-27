# costruisce le persone, quattro per volta: strumenti/persone.sh [nome ...]
source "$(dirname "${BASH_SOURCE[0]}")/ambiente.sh"
N="${@:-cameriere cameriera invitata zia zio corridrice corridore traslocatore traslocatrice distratto distratta nonna capo fattore}"
echo $N | tr ' ' '\n' | xargs -P 4 -I{} bash -c '"$BLENDER_EXE" --background --python strumenti/blender/persone.py -- {} sorgenti_pesanti/persone/{} > sorgenti_pesanti/persone/{}.log 2>&1; grep -E "FATTO|Error:|NON SEGUE" sorgenti_pesanti/persone/{}.log | grep -v HIP'
