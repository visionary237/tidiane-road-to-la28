// node tests/test_adapter.mjs — vérifie l'adaptateur Marine Ford OS (journal de bord)
import fs from "node:fs";
import vm from "node:vm";
const root = new URL("..", import.meta.url).pathname;
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(root + "assets/mfos-adapter.js", "utf8"), ctx);
const MFOS = ctx.window.MFOS;
const base = JSON.parse(fs.readFileSync(root + "data/site.json", "utf8"));
const payload = JSON.parse(fs.readFileSync(root + "docs/mfos-journal-exemple.json", "utf8"));
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };
ok(MFOS.isPayload(payload), "payload journal non reconnu");
const out = MFOS.toSite(payload, base);
const gala = out.events.find((e) => e.id === "gala-19-decembre");
ok(gala && gala.journal.origin === "app" && gala.journal.status === "valide", "entrée liée à une étape existante non appliquée");
const nouv = out.events.find((e) => e.id === "lendemain-de-gala");
ok(nouv && nouv.world === "trials" && nouv.cover, "nouvelle page du journal non ajoutée au voyage");
ok(!out.events.some((e) => e.id === "brouillon"), "un brouillon non validé apparaît sur le site");
ok(out.events.length === base.events.length + 1, "nombre d'étapes inattendu");
ok(out.partners.length === base.partners.length, "partenaires perdus");
if (fails.length) { console.log(fails.length + " échec(s) :\n - " + fails.join("\n - ")); process.exit(1); }
console.log("OK · adaptateur Marine Ford OS (journal de bord)");
