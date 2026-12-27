/** Cerca password, chiavi e dati personali nei file del repository e in tutta la sua cronologia. Uso: node strumenti/segreti.mjs */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 30 });
const REGOLE = [
  ['chiave privata', /-----BEGIN [A-Z ]*PRIVATE KEY/], ['token GitHub', /\bgh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/], ['chiave Amazon', /\bAKIA[0-9A-Z]{16}\b/], ['chiave Google', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['chiave di un servizio', /\b(sk|rk|pk)[-_](live|test|ant|proj)[-_][A-Za-z0-9_-]{16,}/], ['token Hugging Face', /\bhf_[A-Za-z0-9]{30,}/], ['token Cloudflare', /cloudflare.{0,20}(token|key).{0,6}[=:]\s*["'][A-Za-z0-9_-]{35,}/i],
  ['password scritta', /(password|passwd|secret|api[_-]?key)["']?\s*[:=]\s*["'][^"'\s]{8,}["']/i], ['chiave Nostr', /\bnsec1[a-z0-9]{50,}/], ['cartella personale', /[A-Z]:[\\/]+Users[\\/]+[A-Za-z0-9]+/],
];
/** indirizzi che possono comparire: quelli di servizio, e i due inventati con cui le prove controllano che non si possa usarli come soprannome */
const POSTA = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, LECITA = /@(users\.noreply\.github\.com|anthropic\.com|example\.(com|org))$|^(git@github\.com|a@b\.it|mario@casa\.it)$/;
const FILE = /(^|\/)(\.env(\..*)?|\.dev\.vars|id_rsa|.*\.(pem|p12|pfx|key|keystore)|credentials\.json|PROMPT\.md|avvia\.ps1|AVVIA\.bat)$/;
const trovati = new Set();
const guarda = (dove, testo) => { for (const [n, r] of REGOLE) if (r.test(testo)) trovati.add(`${n} in ${dove}`); for (const m of testo.match(POSTA) ?? []) if (!LECITA.test(m)) trovati.add(`indirizzo di posta in ${dove}`); };
export function controlla() {
  trovati.clear();
  // ogni versione di ogni file mai salvato, anche se poi tolto
  const oggetti = git('rev-list', '--objects', '--all').split('\n').filter((r) => r.includes(' ')).map((r) => [r.slice(0, 40), r.slice(41)]);
  // solo i file: una cartella che si chiama .github non si può leggere come testo
  const tipi = new Map(execFileSync('git', ['cat-file', '--batch-check=%(objectname) %(objecttype)'], { input: oggetti.map(([id]) => id).join('\n') + '\n', encoding: 'utf8', maxBuffer: 1 << 30 }).split('\n').map((r) => r.split(' ')));
  for (const [, f] of oggetti) if (FILE.test(f)) trovati.add(`file da non pubblicare: ${f}`);
  const testi = oggetti.filter(([id, f]) => tipi.get(id) === 'blob' && /\.(ts|js|mjs|cjs|json|md|html|css|py|sh|bat|ps1|yml|yaml|txt|svg|webmanifest|toml)$|(^|\/)\.git\w+$/.test(f) && !/package-lock\.json$/.test(f));
  for (const [id, f] of testi) guarda(f, git('cat-file', 'blob', id));
  for (const f of git('ls-files', '-m', '-o', '--exclude-standard').split('\n').filter((x) => /\.(ts|mjs|json|md|html|css|py|sh|bat|ps1|yml)$/.test(x))) { try { guarda(f, readFileSync(f, 'utf8')); } catch { /* tolto dal disco */ } }
  for (const r of git('log', '--all', '--format=%an|%ae|%cn|%ce').split('\n').filter(Boolean)) { const [, ae, , ce] = r.split('|'); for (const e of [ae, ce]) if (!LECITA.test(e)) trovati.add('un commit porta un indirizzo di posta che non è quello noreply'); }
  guarda('i messaggi dei commit', git('log', '--all', '--format=%B'));
  return { oggetti: testi.length, trovati: [...trovati] };
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('segreti.mjs')) { const r = controlla(); console.log(r.trovati.length ? r.trovati.join('\n') : `Niente segreti né dati personali: guardate ${r.oggetti} versioni di file e tutti i commit.`); process.exit(r.trovati.length ? 1 : 0); }
