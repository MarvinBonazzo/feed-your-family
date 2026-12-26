"""Scarica i modelli vocali in modelli_vocali/ (fuori dal repository). Uso: scarica_modelli.py <chatterbox|kokoro|whisper>"""
import sys
from huggingface_hub import snapshot_download, model_info
QUALI = {
    'chatterbox': ('ResembleAI/chatterbox', ['ve.pt', 't3_mtl*.safetensors', 's3gen.pt', 'grapheme_mtl_merged_expanded_v1.json', 'conds.pt', 'Cangjie5_TC.json']),
    'kokoro': ('hexgrad/Kokoro-82M', ['config.json', 'kokoro-v1_0.pth', 'voices/i*.pt', 'voices/a*.pt', 'voices/b*.pt', 'README.md', 'VOICES.md']),
    'whisper': ('mobiuslabsgmbh/faster-whisper-large-v3-turbo', None),
}
for q in sys.argv[1:]:
    repo, file = QUALI[q]
    i = model_info(repo)
    print(q, repo, 'licenza:', (i.card_data or {}).get('license'), 'rev', i.sha[:10], flush=True)
    print(q, '->', snapshot_download(repo, allow_patterns=file, max_workers=4), flush=True)
