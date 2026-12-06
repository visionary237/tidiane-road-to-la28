// Marine Ford OS · fonction publique « public-journey »
// Renvoie le voyage d'un talent au format exact du site (data/site.json, schéma road-to-la28/3).
// Le site la lit via assets/config.js → dataEndpoint, sans aucune clé côté navigateur.
//
// Déploiement :  supabase functions deploy public-journey --no-verify-jwt
// Appel :        GET https://<projet>.supabase.co/functions/v1/public-journey?talent=tidiane-diop
//
// Règles (en plus de la vue journey_public) :
//   - « Le mot de Tidiane » (journal.text) n'existe que si le texte est validé par lui ;
//   - « Ce qui s'est passé » (body) vient de journey_steps.facts ;
//   - un résultat n'est envoyé que s'il est vérifié ;
//   - seuls les médias publics sortent ; le point d'intérêt (focus_x/focus_y) part dans photo_focus.

import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
const BUCKET = "journey";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const slug = new URL(req.url).searchParams.get("talent") ?? "";
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) return json({ error: "talent manquant" }, 400);

  // Clé service uniquement côté serveur, pour lire la vue publique.
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const { data: talent } = await db.from("talents").select("id, slug").eq("slug", slug).maybeSingle();
  if (!talent) return json({ error: "talent introuvable" }, 404);

  const [{ data: chapters }, { data: steps }] = await Promise.all([
    db.from("journey_chapters").select("*").eq("talent_id", talent.id).order("position"),
    db.from("journey_public").select("*").eq("talent_id", talent.id).order("position"),
  ]);
  const stepIds = (steps ?? []).map((s) => s.id);
  const [{ data: media }, { data: links }] = await Promise.all([
    db.from("journey_media").select("*").in("step_id", stepIds.length ? stepIds : ["00000000-0000-0000-0000-000000000000"]).eq("is_public", true).order("position"),
    db.from("journey_step_allies").select("step_id, allies(slug, public)").in("step_id", stepIds.length ? stepIds : ["00000000-0000-0000-0000-000000000000"]),
  ]);

  const publicUrl = (path: string) => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const photo_focus: Record<string, string> = {};
  const ref = (m: any) => m.site_key ?? (m.storage_path ? publicUrl(m.storage_path) : m.url);

  const chapterOrder = new Map((chapters ?? []).map((c, i) => [c.id, i]));
  const ordered = [...(steps ?? [])].sort((a, b) =>
    (chapterOrder.get(a.chapter_id)! - chapterOrder.get(b.chapter_id)!) || a.position - b.position);

  const events = ordered.map((s) => {
    const own = (media ?? []).filter((m) => m.step_id === s.id);
    const photos = own.filter((m) => m.kind === "photo").sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position);
    photos.forEach((m) => { const r = ref(m); if (r) photo_focus[r] = `${m.focus_x}% ${m.focus_y}%`; });
    const cover = photos[0];
    return {
      id: s.slug,
      date: s.date ?? "",
      date_label: s.date_label,
      year: s.date ? Number(String(s.date).slice(0, 4)) : null,
      world: s.chapter_id,
      marker: s.importance,
      status: s.status,
      type: s.importance === "boss" ? "competition" : "entrainement",
      place: s.place,
      title: s.title,
      summary: s.summary,
      body: s.facts,                                   // « Ce qui s'est passé »
      journal: s.talent_text                           // « Le mot de Tidiane »
        ? { text: s.talent_text, author: "tidiane", status: "valide", origin: "app", written_by: s.talent_text_written_by }
        : null,
      result: s.result,                                // déjà filtré : vérifié uniquement
      photos: photos.filter((m) => !m.is_illustration).map(ref).filter(Boolean),
      cover: cover ? ref(cover) : null,
      cover_is_illustration: !!cover?.is_illustration,
      videos: own.filter((m) => m.kind !== "photo").map((m) => ({
        label: m.label ?? "Vidéo", url: m.storage_path ? publicUrl(m.storage_path) : m.url, kind: m.kind === "video" && m.storage_path ? "file" : "link",
      })),
      partners: (links ?? []).filter((l: any) => l.step_id === s.id && l.allies?.public).map((l: any) => l.allies.slug),
      episode: s.episode_no,
      source: s.source,
    };
  });

  const worlds = (chapters ?? []).map((c) => ({
    id: c.id, no: c.no, name: c.name, period: c.period, place: c.place, coords: c.coords,
    visibility: c.visibility, island: c.island, seed: c.seed,
  }));

  return json({ meta: { schema: "road-to-la28/3", source: "marine-ford-os", generated_at: new Date().toISOString() }, worlds, events, photo_focus });
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=60" },
  });
}
