#!/usr/bin/env python3
# Régénère supabase/migrations/20261206_journey_seed.sql depuis data/site.json :
#   python3 integration/marine-ford-os/generate_seed.py integration/marine-ford-os/supabase/migrations/20261206_journey_seed.sql
import json,sys
d=json.load(open('data/site.json',encoding='utf-8'))
def q(s):
    if s is None: return "null"
    return "'"+str(s).replace("'","''")+"'"
out=["-- Données de départ : le voyage actuel de Tidiane (généré depuis data/site.json du site).",
"-- Les textes à la première personne sont des propositions du management : statut 'soumis',",
"-- Tidiane doit les approuver (ou les réécrire) dans l'app avant qu'ils apparaissent sur le site.",
"-- Prérequis : une ligne talents avec slug = 'tidiane-diop' et les partenaires dans allies (slug).","",
"begin;",
"create temporary table _t on commit drop as select id from talents where slug = 'tidiane-diop';",""]
for i,w in enumerate(d['worlds']):
    out.append(f"insert into journey_chapters (id, talent_id, position, no, name, period, place, coords, visibility, island, seed) select {q(w['id'])}, id, {i}, {q(w['no'])}, {q(w['name'])}, {q(w.get('period',''))}, {q(w.get('place',''))}, {q(w.get('coords',''))}, {q(w['visibility'])}, {q(json.dumps(w['island']))}::jsonb, {w.get('seed',7)} from _t on conflict do nothing;")
out.append("")
pos={}
for e in d['events']:
    k=pos.get(e['world'],0); pos[e['world']]=k+1
    date=e['date'] if len(e.get('date') or '')==10 else None
    j=e.get('journal') or {}
    st="valide" if j.get('status')=="valide" else "soumis"
    res=e.get('result')
    out.append(f"""insert into journey_steps (talent_id, slug, chapter_id, position, date, date_label, place, title, summary, status, importance, facts, source, talent_text, talent_text_status, talent_text_written_by, result, result_verified, result_source, episode_no, published)
select id, {q(e['id'])}, {q(e['world'])}, {k}, {q(date)}{'::date' if date else ''}, {q(e['date_label'])}, {q(e.get('place',''))}, {q(e['title'])}, {q(e.get('summary',''))}, {q(e['status'])}, {q(e.get('marker','log'))}, {q(e.get('body',''))}, {q(e.get('source',''))}, {q(j.get('text'))}, '{st}', 'management', {q(res)}, {'true' if res else 'false'}, {q(e.get('source')) if res else 'null'}, {e['episode'] if e.get('episode') else 'null'}, true from _t on conflict do nothing;""")
    focus=d.get('photo_focus',{})
    items=[]
    if e.get('cover') and e.get('cover_is_illustration'): items.append((e['cover'],True,True))
    for n,ph in enumerate(e.get('photos') or []): items.append((ph, n==0 and not e.get('cover_is_illustration'), False))
    for n,(ph,iscover,illu) in enumerate(items):
        fx,fy=focus.get(ph,'50% 30%').replace('%','').split()
        out.append(f"insert into journey_media (step_id, kind, site_key, alt, focus_x, focus_y, is_cover, is_illustration, position) select s.id, 'photo', {q(ph)}, {q(e['title'])}, {fx}, {fy}, {str(iscover).lower()}, {str(illu).lower()}, {n} from journey_steps s join _t on s.talent_id = _t.id where s.slug = {q(e['id'])};")
    for n,v in enumerate(e.get('videos') or []):
        out.append(f"insert into journey_media (step_id, kind, url, label, position) select s.id, 'link', {q(v['url'])}, {q(v['label'])}, {100+n} from journey_steps s join _t on s.talent_id = _t.id where s.slug = {q(e['id'])};")
    for pid in e.get('partners') or []:
        out.append(f"insert into journey_step_allies (step_id, ally_id) select s.id, a.id from journey_steps s join _t on s.talent_id = _t.id join allies a on a.slug = {q(pid)} where s.slug = {q(e['id'])} on conflict do nothing;")
    out.append("")
out.append("commit;")
open(sys.argv[1],'w',encoding='utf-8').write("\n".join(out)+"\n")
