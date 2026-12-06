// Écran du TALENT · « Captain's Log — Mon journal »
// Tidiane voit chaque étape de son voyage, lit « Ce qui s'est passé » (écrit par l'équipe)
// et écrit, approuve ou fait corriger « Mon mot » (première personne). Rien ne part sur le site sans lui.
//
// Stack supposée (Lovable) : React + TypeScript + Tailwind + shadcn/ui + Supabase.
// À brancher sur la route talent de l'outil, ex. /talent/journal.
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { JourneyChapter, JourneyStep } from "@/types/journey";
import { TEXT_STATUS_LABEL } from "@/types/journey";

const SITE_STEP_URL = "https://visionary237.github.io/tidiane-road-to-la28/road-to-la28.html#";

export default function CaptainsLog() {
  const [chapters, setChapters] = useState<JourneyChapter[]>([]);
  const [steps, setSteps] = useState<JourneyStep[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function load() {
    const [{ data: c }, { data: s }] = await Promise.all([
      supabase.from("journey_chapters").select("*").order("position"),
      supabase.from("journey_steps").select("*").order("position"),
    ]);
    setChapters((c as JourneyChapter[]) ?? []);
    setSteps((s as JourneyStep[]) ?? []);
  }
  useEffect(() => { load(); }, []);

  const step = steps.find((s) => s.id === current) ?? null;
  useEffect(() => { setDraft(step?.talent_text ?? ""); setFeedback(""); setMsg(null); }, [current]);
  const todo = useMemo(() => steps.filter((s) => s.talent_text_status !== "valide").length, [steps]);

  async function run(fn: string, args: Record<string, unknown>, ok: string) {
    setBusy(true); setMsg(null);
    const { error } = await supabase.rpc(fn, args);
    setBusy(false);
    if (error) return setMsg("Erreur : " + error.message);
    setMsg(ok);
    await load();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      {/* Liste des étapes, par chapitre */}
      <aside className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Mon journal de bord</h1>
          <p className="text-sm text-muted-foreground">
            {todo ? `${todo} page(s) attendent ton accord.` : "Toutes tes pages sont validées."} Ce que tu valides apparaît sur ton site.
          </p>
        </div>
        <Button variant="outline" className="w-full" onClick={() => { setCreating(true); setCurrent(null); }}>+ Écrire une nouvelle page</Button>
        {chapters.map((c) => (
          <div key={c.id} className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Chapitre {c.no} · {c.name}</p>
            {steps.filter((s) => s.chapter_id === c.id).map((s) => (
              <button
                key={s.id}
                onClick={() => { setCreating(false); setCurrent(s.id); }}
                className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm ${current === s.id ? "border-primary bg-primary/10" : ""}`}
              >
                <span><b>{s.title}</b><br /><span className="text-xs text-muted-foreground">{s.date_label}</span></span>
                <Badge variant={s.talent_text_status === "valide" ? "default" : "secondary"}>
                  {s.talent_text_status === "valide" ? "Validé" : s.talent_text_status === "soumis" ? "À relire" : "À écrire"}
                </Badge>
              </button>
            ))}
          </div>
        ))}
      </aside>

      <section className="space-y-5">
        {creating && <NewPage chapters={chapters} onDone={async () => { setCreating(false); await load(); }} />}

        {step && (
          <>
            <header className="space-y-1">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">{step.date_label} · {step.place}</p>
              <h2 className="text-3xl font-bold">{step.title}</h2>
              <Badge variant="outline">{TEXT_STATUS_LABEL[step.talent_text_status]}</Badge>
            </header>

            <div className="rounded-md border bg-muted/40 p-4">
              <p className="mb-1 text-xs uppercase tracking-widest text-muted-foreground">Ce qui s'est passé · écrit par l'équipe</p>
              <p className="text-sm">{step.facts || "L'équipe n'a pas encore décrit cette étape."}</p>
            </div>

            {step.talent_text_status === "soumis" && step.talent_text_written_by === "management" && (
              <div className="rounded-md border border-primary/50 bg-primary/5 p-4 space-y-3">
                <p className="text-sm font-medium">L'équipe te propose ce texte, écrit comme si c'était toi. Est-ce que c'est bien ce que tu dirais ?</p>
                <blockquote className="border-l-4 border-primary pl-4 text-lg">« {step.talent_text} »</blockquote>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => run("talent_approve_page", { p_step: step.id }, "Validé : ton texte est en ligne.")}>Oui, c'est moi, je valide</Button>
                  <Button variant="outline" disabled={busy} onClick={() => document.getElementById("mon-mot")?.focus()}>Je le réécris moi-même</Button>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Ou dis à l'équipe ce qu'il faut changer…" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
                  <Button variant="secondary" disabled={busy || !feedback.trim()} onClick={() => run("talent_request_change", { p_step: step.id, p_feedback: feedback }, "Message envoyé à l'équipe.")}>Envoyer</Button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="mon-mot" className="text-sm font-medium">Mon mot · à la première personne</label>
              <Textarea id="mon-mot" rows={6} value={draft} onChange={(e) => setDraft(e.target.value)}
                placeholder="Raconte ce moment avec tes mots : ce que tu as vécu, ce que tu as ressenti, ce que ça change pour la suite." />
              <p className="text-xs text-muted-foreground">{draft.length} caractères · idéal entre 120 et 350.</p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy || !draft.trim()} onClick={() => run("talent_write_page", { p_step: step.id, p_text: draft, p_publish: true }, "Publié sur ton site.")}>Publier sur mon site</Button>
                <Button variant="outline" disabled={busy} onClick={() => run("talent_write_page", { p_step: step.id, p_text: draft, p_publish: false }, "Brouillon enregistré.")}>Garder en brouillon</Button>
                {step.published && <Button variant="ghost" asChild><a href={SITE_STEP_URL + step.slug} target="_blank" rel="noreferrer">Voir sur le site ↗</a></Button>}
              </div>
            </div>

            {/* Aperçu tel qu'il apparaîtra dans le voyage */}
            <div className="rounded-md bg-[#0f0f13] p-5 text-[#f1ede4]">
              <p className="text-[10px] uppercase tracking-[.14em] text-[#b494ff]">Aperçu · {step.date_label} · {step.place}</p>
              <p className="mt-1 text-2xl font-black uppercase">{step.title}</p>
              <p className="mt-3">« {draft || "…"} »</p>
              <p className="mt-2 text-[10px] uppercase tracking-[.16em] text-[#b494ff]">— Tidiane</p>
            </div>
            {msg && <p className="text-sm">{msg}</p>}
          </>
        )}

        {!step && !creating && <p className="text-muted-foreground">Choisis une étape à gauche, ou écris une nouvelle page.</p>}
      </section>
    </div>
  );
}

function NewPage({ chapters, onDone }: { chapters: JourneyChapter[]; onDone: () => void }) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [place, setPlace] = useState("Le Havre");
  const [text, setText] = useState("");
  const [chapter, setChapter] = useState(chapters.find((c) => c.visibility !== "fog")?.id ?? "");
  const [err, setErr] = useState<string | null>(null);
  async function save() {
    const { error } = await supabase.rpc("talent_new_page", { p_title: title, p_date: date || null, p_place: place, p_text: text, p_chapter: chapter });
    if (error) return setErr(error.message);
    onDone();
  }
  return (
    <div className="space-y-3 rounded-md border p-4">
      <h2 className="text-xl font-bold">Nouvelle page</h2>
      <p className="text-sm text-muted-foreground">L'équipe ajoute les faits et les photos, puis la publie dans ton voyage.</p>
      <Input placeholder="Titre (ex. Le lendemain du gala)" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="grid gap-2 sm:grid-cols-3">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Input placeholder="Lieu" value={place} onChange={(e) => setPlace(e.target.value)} />
        <select className="rounded-md border bg-background px-3 text-sm" value={chapter} onChange={(e) => setChapter(e.target.value)}>
          {chapters.filter((c) => c.visibility !== "fog").map((c) => <option key={c.id} value={c.id}>Chapitre {c.no} · {c.name}</option>)}
        </select>
      </div>
      <Textarea rows={6} placeholder="Mon mot, à la première personne" value={text} onChange={(e) => setText(e.target.value)} />
      <Button disabled={!title.trim() || !text.trim() || !chapter} onClick={save}>Envoyer à l'équipe</Button>
      {err && <p className="text-sm text-destructive">{err}</p>}
    </div>
  );
}
