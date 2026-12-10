// Test du moteur sous node : node test.js
// Assertions réelles : le compteur `echecs` est incrémenté et le code
// de sortie est 1 si une attente échoue.
const { peser } = require("./engine.js");

const ECHANTILLONS = [
  ["Marathon (extrait réel)",
   "To meet demand, you would have to hit a target just 1 cm across, with a " +
   "trillion neutrons every second, continuously, for years. Mercury-197 has " +
   "a half-life of 64 hours. We produced 5 kg d'or par an. The beam " +
   "reaches 300 000 km/s."],
  ["Sortie d'IA incohérente",
   "Un vaisseau de 1000 kg voyage à 200 000 km/s ; son énergie cinétique " +
   "classique suffit. La désintégration a une demi-vie de 13 heures " +
   "(Zn-69m). Une raie à 134.2 keV est observée."],
  ["Texte sans contact figé",
   "La conjecture de Riemann demeure ouverte et les zéros non triviaux " +
   "semblent tous sur la droite critique, ce qui serait très important."],
];

let echecs = 0;
function assert(cond, msg) {
  if (!cond) { echecs++; console.error("  ÉCHEC : " + msg); }
}

function verdicts(texte) {
  return peser(texte).resultats;
}
function verdictDuContact(resultats, motCleContact) {
  const r = resultats.find(r => r.contact.includes(motCleContact));
  return r ? r.verdict : null;
}

/* ---- affichage (comme avant) ---- */
for (const [nom, texte] of ECHANTILLONS) {
  const { resultats, gel } = peser(texte);
  console.log("=== " + nom + " (référentiel gelé " + gel + ") ===");
  for (const r of resultats) {
    console.log("  [" + r.verdict + "] " + r.contact + " — " +
                r.affirmation.slice(0, 70));
    console.log("      " + r.reference);
  }
}

/* ---- assertions ---- */
console.log();
console.log("=== assertions ===");

// C3 — l'exposant est appliqué : « 10^15 neutrons/s » n'est PAS « 10 n/s ».
// Avant le correctif, « 10^15 » était pesé comme 10 → S+ fantôme.
assert(verdictDuContact(verdicts("10^15 neutrons par seconde"), "Flux") !== "S+",
       "« 10^15 neutrons/s » ne doit pas être S+ (exposant appliqué)");
assert(verdictDuContact(verdicts("10^15 neutrons par seconde"), "Flux") === "P",
       "« 10^15 neutrons/s » attendu P (ordre du référentiel matériaux)");
assert(verdictDuContact(verdicts("10^18 neutrons per second"), "Flux") === "S-",
       "« 10^18 neutrons/s » attendu S- (au-delà du référentiel)");
assert(verdictDuContact(verdicts("10 neutrons per second"), "Flux") === "S+",
       "« 10 neutrons/s » attendu S+ (flux modeste)");
// Régression : les mots-multiplicateurs continuent de fonctionner.
assert(verdictDuContact(verdicts("a trillion neutrons every second"), "Flux") === "S+",
       "« a trillion neutrons every second » attendu S+ (1e12 < 1e13)");
assert(verdictDuContact(verdicts("un milliard de neutrons par seconde"), "Flux") === "S+",
       "« un milliard de neutrons/s » attendu S+");
// Un entier ordinaire ne doit pas être pris pour une puissance de dix.
assert(verdictDuContact(verdicts("105 neutrons per second"), "Flux") === "S+",
       "« 105 neutrons/s » attendu S+ (105, pas 10^5)");

// Marathon (extrait réel) — verdicts complets attendus.
const marathon = verdicts(ECHANTILLONS[0][1]);
assert(verdictDuContact(marathon, "Vitesse") === "P",
       "Marathon C1 « 300 000 km/s » attendu P");
assert(verdictDuContact(marathon, "Flux") === "S+",
       "Marathon C3 « trillion neutrons » attendu S+");
assert(verdictDuContact(marathon, "Or") === "S-",
       "Marathon C4 « 5 kg d'or par an » attendu S-");
assert(verdictDuContact(marathon, "Demi-vies") === "S+",
       "Marathon C5 « half-life of 64 hours » attendu S+");

// IA incohérente.
const ia = verdicts(ECHANTILLONS[1][1]);
assert(verdictDuContact(ia, "Vitesse") === "S+",
       "IA C1 « 200 000 km/s » attendu S+");
assert(["S-", "P"].includes(verdictDuContact(ia, "cinétique")),
       "IA C2 attendu S- ou P");
assert(verdictDuContact(ia, "Demi-vies") === "DORMEUR",
       "IA C5 « demi-vie de 13 heures » attendu DORMEUR");
assert(verdictDuContact(ia, "Raies") === "S+",
       "IA C6 « 134.2 keV » attendu S+");

// Texte sans contact : un DORMEUR unique.
const libre = verdicts(ECHANTILLONS[2][1]);
assert(libre.length === 1 && libre[0].verdict === "DORMEUR",
       "texte sans contact attendu : un DORMEUR unique");

console.log(echecs === 0 ? "OK — toutes les assertions passent."
                         : echecs + " assertion(s) en échec.");
process.exitCode = echecs === 0 ? 0 : 1;
