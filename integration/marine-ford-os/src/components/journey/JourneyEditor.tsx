// Écran du MANAGEMENT · « Expedition Map — Le voyage de Tidiane »
// Le management remplit « Ce qui s'est passé », les dates, lieux, statuts, résultats vérifiés,
// photos (avec point d'intérêt), vidéos et partenaires, puis publie l'étape.
// Il peut proposer « Le mot de Tidiane » : le texte part alors à Tidiane pour validation (jamais publié sans lui).
//
// Stack supposée (Lovable) : React + TypeScript + Tailwind + shadcn/ui + Supabase. Route conseillée : /talents/:id/voyage
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { FocusPicker } from "./FocusPicker";
import type { JourneyChapter, JourneyMedia, JourneyStep } from "@/types/journey";
import { IMPORTANCE_LABEL, STATUS_LABEL, TEXT_STATUS_LABEL } from "@/types/journey";

const BUCKET = "journey";
// Photos déjà hébergées sur le site (site_key) : aperçu depuis le site public.
const SITE_IMG = (key: string) => `https://visionary237.github.io/tidiane-road-to-la28/assets/img/${key}-800.webp`;

export default function JourneyEditor({ talentId }: { talentId: string }) {
  const [chapters, setChapters] = useState<JourneyChapter[]>([]);
  const [steps, setSteps] = useState<JourneyStep[]>([]);
  const [media, setMedia] = useState<JourneyMedia[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<JourneyStep>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const [{ data: c }, { data: s }] = await Promise.all([
      supabase.from("journey_chapters").select("*").eq("talent_id", talentId).order("position"),
      supabase.from("journey_steps").select("*").eq("talent_id", talentId).order("position"),
    ]);
    setChapters((c as JourneyChapter[]) ?? []);
    setSteps((s as JourneyStep[]) ?? []);
  }
  async function loadMedia(stepId: string) {
    const { data } = await supabase.from("journey_media").select("*").eq("step_id", stepId).order("position");
    setMedia((data as JourneyMedia[]) ?? []);
  }
  useEffect(() => { load(); }, [talentId]);
  useEffect(() => {
    const s = steps.find((x) => x.id === current);
    setForm(s ? { ...s } : {});
    setMsg(null);
    if (current) loadMedia(current);
  }, [current]);

  const set = <K extends keyof JourneyStep>(k: K, v: JourneyStep[K]) => setForm((f) => ({ ...f, [k]: v }));
  const step = steps.find((x) => x.id === current);

  async function save(publish?: boolean) {
    if (!current) return;
    setSaving(true);
    const patch = { ...form, ...(publish === undefined ? {} : { published: publish }) };
    // le statut du mot de Tidiane est géré par la base (trigger) : on ne l'envoie pas
    delete (patch as any).talent_text_status; delete (patch as any).talent_text_written_by; delete (patch as any).talent_text_validated_at;
    delete (patch as any).id; delete (patch as any).talent_id; delete (patch as any).updated_at;
    if (!patch.result) { patch.result_verified = false; }
    const { error } = await supabase.from("journey_steps").update(patch).eq("id", current);
    setSaving(false);
    setMsg(error ? "Erreur : " + error.message : publish ? "Étape publiée sur le site." : "Enregistré.");
    await load();
  }

  async function newStep() {
    const chapter = chapters.find((c) => c.visibility !== "fog")?.id;
    if (!chapter) return;
    const { data, error } = await supabase.from("journey_steps")
      .insert({ talent_id: talentId, chapter_id: chapter, slug: "nouvelle-etape-" + Date.now(), title: "Nouvelle étape", published: false })
      .select().single();
    if (!error && data) { await load(); setCurrent(data.id); }
  }

  async function upload(file: File) {
    if (!current) return;
    const path = `${talentId}/${current}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, "-")}`;
    const up = await supabase.storage.from(BUCKET).upload(path, file);
    if (up.error) return setMsg("Erreur d'envoi : " + up.error.message);
    const kind = file.type.startsWith("video/") ? "video" : "photo";
    await supabase.from("journey_media").insert({ step_id: current, kind, storage_path: path, alt: form.title, is_cover: media.length === 0 && kind === "photo", position: media.length });
    loadMedia(current);
  }
  async function updateMedia(id: string, patch: Partial<JourneyMedia>) {
    await supabase.from("journey_media").update(patch).eq("id", id);
    if (current) loadMedia(current);
  }
  const srcOf = (m: JourneyMedia) => m.site_key ? SITE_IMG(m.site_key) : m.storage_path ? supabase.storage.from(BUCKET).getPublicUrl(m.storage_path).data.publicUrl : m.url ?? "";

  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Le voyage</h1>
          <Button size="sm" onClick={newStep}>+ Étape</Button>
        </div>
        {chapters.map((c) => (
          <div key={c.id} className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Chapitre {c.no} · {c.name}</p>
            {steps.filter((s) => s.chapter_id === c.id).map((s) => (
              <button key={s.id} onClick={() => setCurrent(s.id)}
                className={`w-full rounded-md border px-3 py-2 text-left text-sm ${current === s.id ? "border-primary bg-primary/10" : ""}`}>
                <div className="flex items-center justify-between gap-2"><b>{s.title}</b>{!s.published && <Badge variant="outline">Non publiée</Badge>}</div>
                <div className="text-xs text-muted-foreground">{s.date_label} · mot de Tidiane : {TEXT_STATUS_LABEL[s.talent_text_status].toLowerCase()}</div>
              </button>
            ))}
          </div>
        ))}
      </aside>

      {step && (
        <section className="space-y-8">
          {/* 1. L'étape */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Titre affiché"><Input value={form.title ?? ""} onChange={(e) => set("title", e.target.value)} /></Field>
            <Field label="Chapitre">
              <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.chapter_id} onChange={(e) => set("chapter_id", e.target.value)}>
                {chapters.map((c) => <option key={c.id} value={c.id}>Chapitre {c.no} · {c.name}</option>)}
              </select>
            </Field>
            <Field label="Date exacte (si connue)"><Input type="date" value={form.date ?? ""} onChange={(e) => set("date", e.target.value || null)} /></Field>
            <Field label="Date affichée (ex. « 19 décembre 2026 », « Saison 2026–2027 »)"><Input value={form.date_label ?? ""} onChange={(e) => set("date_label", e.target.value)} /></Field>
            <Field label="Lieu"><Input value={form.place ?? ""} onChange={(e) => set("place", e.target.value)} /></Field>
            <Field label="Adresse de l'étape sur le site (#…)"><Input value={form.slug ?? ""} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))} /></Field>
            <Field label="État">
              <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.status} onChange={(e) => set("status", e.target.value as any)}>
                {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Taille de la balise dans le monde 3D">
              <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={form.importance} onChange={(e) => set("importance", e.target.value as any)}>
                {Object.entries(IMPORTANCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
          </div>

          {/* 2. Ce qui s'est passé (management) */}
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Ce qui s'est passé <span className="text-sm font-normal text-muted-foreground">· faits, à la 3ᵉ personne, écrits par l'équipe</span></h2>
            <Textarea rows={5} value={form.facts ?? ""} onChange={(e) => set("facts", e.target.value)}
              placeholder="Date, lieu, ce qui s'est réellement passé. Uniquement des faits vérifiables." />
            <Field label="Phrase courte (si Tidiane n'a pas encore validé son mot)"><Input value={form.summary ?? ""} onChange={(e) => set("summary", e.target.value)} /></Field>
            <Field label="Source de l'information"><Input value={form.source ?? ""} onChange={(e) => set("source", e.target.value)} placeholder="Ex. Publication Instagram @tidiboy29 du 2 septembre 2026" /></Field>
          </div>

          {/* 3. Le mot de Tidiane (talent) */}
          <div className="space-y-2 rounded-md border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Le mot de Tidiane <span className="text-sm font-normal text-muted-foreground">· 1ʳᵉ personne</span></h2>
              <Badge variant={step.talent_text_status === "valide" ? "default" : "secondary"}>{TEXT_STATUS_LABEL[step.talent_text_status]}</Badge>
            </div>
            {step.talent_text_feedback && <p className="rounded bg-amber-500/10 p-2 text-sm">Tidiane demande : « {step.talent_text_feedback} »</p>}
            <Textarea rows={4} value={form.talent_text ?? ""} onChange={(e) => set("talent_text", e.target.value || null)}
              placeholder="Proposition de texte : elle sera envoyée à Tidiane pour validation." />
            <p className="text-xs text-muted-foreground">
              Si vous modifiez ce texte, il repart chez Tidiane (« à valider ») et disparaît du site jusqu'à son accord.
              {step.talent_text_written_by === "talent" && step.talent_text_status === "valide" && " Texte écrit par Tidiane lui-même."}
            </p>
          </div>

          {/* 4. Résultat officiel */}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Résultat officiel (ex. « Vice-champion de Normandie · 60 kg »)"><Input value={form.result ?? ""} onChange={(e) => set("result", e.target.value || null)} /></Field>
            <label className="flex items-end gap-2 pb-2 text-sm"><Switch checked={!!form.result_verified} onCheckedChange={(v) => set("result_verified", v)} disabled={!form.result} /> Vérifié (affiché)</label>
            <Field label="Preuve du résultat (fédération, procès-verbal, lien)"><Input value={form.result_source ?? ""} onChange={(e) => set("result_source", e.target.value)} /></Field>
          </div>

          {/* 5. Photos et vidéos */}
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Photos et vidéos</h2>
            <Input type="file" accept="image/*,video/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            <Field label="Ou un lien vidéo (Instagram, TikTok, YouTube)">
              <form className="flex gap-2" onSubmit={async (e) => {
                e.preventDefault();
                const url = new FormData(e.currentTarget).get("url") as string;
                if (url) { await supabase.from("journey_media").insert({ step_id: current, kind: "link", url, label: "Voir la vidéo", position: 100 + media.length }); loadMedia(current!); e.currentTarget.reset(); }
              }}><Input name="url" placeholder="https://…" /><Button type="submit" variant="outline">Ajouter</Button></form>
            </Field>
            <div className="grid gap-6 md:grid-cols-2">
              {media.filter((m) => m.kind === "photo").map((m) => (
                <div key={m.id} className="space-y-2 rounded-md border p-3">
                  <FocusPicker src={srcOf(m)} x={Number(m.focus_x)} y={Number(m.focus_y)} onChange={(x, y) => updateMedia(m.id, { focus_x: x, focus_y: y })} />
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2"><Switch checked={m.is_cover} onCheckedChange={(v) => updateMedia(m.id, { is_cover: v })} /> Photo principale</label>
                    <label className="flex items-center gap-2"><Switch checked={m.is_illustration} onCheckedChange={(v) => updateMedia(m.id, { is_illustration: v })} /> Photo d'illustration</label>
                    <label className="flex items-center gap-2"><Switch checked={m.is_public} onCheckedChange={(v) => updateMedia(m.id, { is_public: v })} /> Publique</label>
                  </div>
                  <Input defaultValue={m.alt ?? ""} placeholder="Description pour l'accessibilité" onBlur={(e) => updateMedia(m.id, { alt: e.target.value })} />
                </div>
              ))}
            </div>
            {media.filter((m) => m.kind !== "photo").map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-sm"><Badge variant="outline">{m.kind === "video" ? "Vidéo" : "Lien"}</Badge>{m.url ?? m.storage_path}</div>
            ))}
          </div>

          <div className="sticky bottom-0 flex flex-wrap gap-2 border-t bg-background py-3">
            <Button disabled={saving} onClick={() => save()}>Enregistrer</Button>
            {step.published
              ? <Button variant="outline" disabled={saving} onClick={() => save(false)}>Retirer du site</Button>
              : <Button variant="secondary" disabled={saving || !form.facts?.trim()} onClick={() => save(true)}>Publier sur le site</Button>}
            {msg && <span className="self-center text-sm">{msg}</span>}
          </div>
        </section>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1"><span className="text-sm font-medium">{label}</span>{children}</label>;
}
