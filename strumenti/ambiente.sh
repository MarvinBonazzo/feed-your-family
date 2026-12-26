# Percorsi degli strumenti di lavorazione. Uso: source strumenti/ambiente.sh (dalla cartella del progetto)
RADICE="$(cygpath -m "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)")"
export PATH="$(cygpath -u "$RADICE")/.tools/node:$PATH"
export BLENDER_EXE="${BLENDER_EXE:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
export BLENDER_USER_RESOURCES="$RADICE/.tools/blender_utente"
export PLAYWRIGHT_BROWSERS_PATH="$RADICE/.tools/ms-playwright"
export HF_HOME="$RADICE/modelli_vocali/huggingface"
export PY="$RADICE/.venv/Scripts/python.exe"
export PYTHONUTF8=1
