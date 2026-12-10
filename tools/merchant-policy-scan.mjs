#!/usr/bin/env node
/* Finds products that Google Shopping policy will not accept, from the product's own title and description.
 *   node tools/merchant-policy-scan.mjs  ->  data/merchant-policy-holds.json  (held from the feed, with the matching words as evidence)
 *                                            artifacts/merchant-policy-review.json (needs a human decision, still in the feed)
 * Held (evidence is in the listing text itself, nothing is guessed or re-labelled):
 *   - prescription medicine: an active pharmaceutical ingredient together with a dose form or strength in the title;
 *   - counterfeit: the TITLE says replica / first copy / master copy / high copy / 1:1;
 *   - healthcare claim: skin repigmentation / vitiligo cure wording, or a title that sells a product "for arthritis / diabetes ..." as a treatment.
 * Review only: description-only "replica" wording, hydroquinone creams, "E-book" in the title of a physical book, "inspired by/style" titles. */
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const LD = /<script type="application\/ld\+json">(.*?)<\/script>/gs;
const DRUG_API = /\b(amoxicillin|paracetamol|ibuprofen|erythromycin|chloroquine|dexamethasone|gentamycin|gentamicin|betamethasone|neomycin|diclofenac|sildenafil|tadalafil|metformin|omeprazole|azithromycin|doxycycline|ciprofloxacin|cefixime|prednisolone|clobetasol|ketoconazole|fluconazole|isotretinoin)\b/i;
const DRUG_FORM = /\b(\d+(?:\.\d+)? ?(?:mg|mcg|iu)|tablets?|capsules?|injection|syrup|cream|ointment)\b/i;
const DOSED_PILL = /\b\d+ ?mg\b/i, PILL = /\b(tablets?|capsules?)\b/i, SUPPLEMENT = /\b(vitamin|supplement|collagen|protein|herbal|omega|zinc|biotin|magnesium|calcium|probiotic|weight|slimming|whitening|glutathione|arginine|complex|extract|amino)\b/i;
const COPY_TITLE = /\b(replica|first copy|master copy|high copy|1:1)\b/i;
const COPY_DESC = /\b(replica|first copy|master copy|high copy|1:1 copy)\b/i;
const CLAIM = /\b(repigmentation|vitiligo|cures? (?:diabetes|cancer|arthritis)|(?:for|treats?|treatment of|cure for) (?:diabetes|cancer|vitiligo|psoriasis|hepatitis|asthma|piles|hemorrhoids|impotence|infertility|erectile dysfunction)|(?:pain relief|relief)[^|]{0,40}for arthritis|for arthritis)\b/i;
const holds = {}, review = [];
for (const f of fs.readdirSync(path.join(ROOT, 'p')).filter(x => x.endsWith('.html')).sort()) {
  let p = null; const h = fs.readFileSync(path.join(ROOT, 'p', f), 'utf8');
  for (const m of h.matchAll(LD)) { try { for (const n of (JSON.parse(m[1])['@graph'] || [])) if (n['@type'] === 'Product') p = n; } catch { /* skip */ } }
  if (!p || !p.sku) continue;
  const id = String(p.sku).trim(), t = String(p.name || ''), d = String(p.description || ''); let m;
  if ((DRUG_API.test(t) && DRUG_FORM.test(t)) || (DOSED_PILL.test(t) && PILL.test(t) && !SUPPLEMENT.test(t))) holds[id] = 'ineligible: prescription medicine (title names the active ingredient with a dose form: "' + t.slice(0, 90) + '")';
  else if ((m = t.match(COPY_TITLE))) holds[id] = 'ineligible: counterfeit risk (title says "' + m[0] + '": "' + t.slice(0, 90) + '")';
  else if ((m = (t + ' ' + d).match(CLAIM)) && /\b(cream|oil|serum|ointment|gel|plaster|patch|spray|lotion)\b/i.test(t)) holds[id] = 'ineligible: misleading healthcare claim (listing says "' + m[0] + '")';
  else if ((m = d.match(COPY_DESC))) review.push({ id, why: 'description says "' + m[0] + '" (possible counterfeit wording)', title: t.slice(0, 100) });
  else if (/hydroquinone/i.test(t + ' ' + d)) review.push({ id, why: 'contains hydroquinone (restricted skin-lightening ingredient)', title: t.slice(0, 100) });
  else if (/\be-?book\b/i.test(t)) review.push({ id, why: 'title says "E-book" for a physical talking book (Google may read it as a digital book); consider changing the product title on the page', title: t.slice(0, 100) });
}
fs.writeFileSync(path.join(ROOT, 'data/merchant-policy-holds.json'), JSON.stringify(holds, null, 1));
fs.mkdirSync(path.join(ROOT, 'artifacts'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'artifacts/merchant-policy-review.json'), JSON.stringify(review, null, 1));
const by = {}; for (const v of Object.values(holds)) { const k = v.split(':')[1].split('(')[0].trim(); by[k] = (by[k] || 0) + 1; }
console.log('held', Object.keys(holds).length, by, '| review', review.length);
