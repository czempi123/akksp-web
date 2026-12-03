# Vygeneruje obsah stránek týmu z tools/team.json:
#   tools/pages/tym.html           přehled celého týmu (skupiny, karty)
#   tools/pages/tym/<slug>.html    profil každého člena (kromě noProfile)
# Seznamy oblastí („Rodina", „Firma"…) se berou z dlaždic na homepage (site/index.html).
# Spouští se automaticky z tools/make-pages.ps1, ručně: python tools/make-team.py
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "tools" / "team.json").read_text(encoding="utf-8"))
PEOPLE = DATA["people"]
GROUPS = DATA["groups"]
HOME = (ROOT / "site" / "index.html").read_text(encoding="utf-8")
OUT = ROOT / "tools" / "pages"

# oblasti z dlaždic homepage: název -> položky
AREAS = {}
for m in re.finditer(r'<span class="ak-area__title">(.*?)</span>.*?<ul class="ak-list-sq">(.*?)</ul>', HOME, re.S):
    title = re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", m.group(1)))  # „© ® ™" -> „©®™"
    AREAS[title] = re.findall(r"<li>(.*?)</li>", m.group(2))
AREA_LABEL = {"©®™": "Duševní vlastnictví"}

def t(s):
    """Escapuje text a dá nezlomitelnou mezeru za jednopísmenné předložky."""
    s = html.escape(s, quote=False)
    s = re.sub(r"(^|\s)([vkszaiouVKSZAIOU])\s", lambda m: m.group(1) + m.group(2) + "&nbsp;", s)
    return s


def a(s):
    return html.escape(s, quote=True)


ARROW = '<i class="ak-arrow-box"><svg class="ak-ico"><use href="#i-arrow"/></svg></i>'


def card(p, i, prefix, assets, extra=""):
    """Karta osoby (stejná jako na homepage). prefix = cesta k site/tym/."""
    img = f'<span class="ak-person__img"><img src="{assets}assets/aktrinec/{p["photo"]}" alt="{a(p["name"])}" loading="lazy" width="600" height="750"></span>'
    body = f'{img}<span class="ak-person__name">{t(p["name"])}</span><span class="ak-mono">{t(p["role"])}</span>{extra}'
    if p.get("noProfile"):
        return f'<div class="ak-person ak-person--static ak-reveal" style="--i:{i}">{body}</div>'
    return f'<a class="ak-person ak-reveal" style="--i:{i}" href="{prefix}{p["slug"]}/">{body}</a>'


ALL_GRID = '<span class="ak-team-all__grid" aria-hidden="true"><i><svg class="ak-team-all__ak" viewBox="0 1.32 34.02 34.02" aria-hidden="true"><path d="M11.49,29.78l-.22-1.92h-.09c-.85,1.2-2.49,2.27-4.66,2.27-3.09,0-4.66-2.17-4.66-4.38,0-3.68,3.28-5.7,9.16-5.67v-.32c0-1.26-.35-3.53-3.46-3.53-1.42,0-2.9.44-3.97,1.13l-.63-1.83c1.26-.82,3.09-1.35,5.01-1.35,4.66,0,5.79,3.18,5.79,6.24v5.7c0,1.32.06,2.61.25,3.65h-2.52ZM11.08,22c-3.02-.06-6.46.47-6.46,3.43,0,1.79,1.2,2.64,2.61,2.64,1.98,0,3.24-1.26,3.69-2.55.09-.28.16-.6.16-.88v-2.65Z"/><path d="M20.97,21.52h.06c.38-.54.91-1.2,1.36-1.73l4.47-5.26h3.34l-5.89,6.27,6.71,8.98h-3.37l-5.26-7.31-1.42,1.57v5.73h-2.74V7.42h2.74v14.11Z"/></svg></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'


def all_card(i, href):
    # karta „Celý tým“: značka z loga, první čtverec zlatý s „ak“, ostatní se při najetí rozsvítí
    return (f'<a class="ak-person ak-person--all ak-reveal" style="--i:{i}" href="{href}">\n'
            f'        <span class="ak-person__img ak-team-all">{ALL_GRID}'
            f'<span class="ak-team-all__go ak-arrow-box" aria-hidden="true"><svg class="ak-ico"><use href="#i-arrow"/></svg></span></span>\n'
            f'        <span class="ak-person__name">Celý tým</span>\n      </a>')


def cta(assets):
    return f'''<!-- ============================================================ VÝZVA + KONTAKT -->
<section class="ak-training ak-training--right ak-training--cta ak-dark" aria-labelledby="cta-title">
  <div class="ak-photo"><img src="{assets}assets/aktrinec/2025-01-20241114_134712.jpg" alt="" loading="lazy"></div>
  <div class="ak-section">
    <div class="ak-wrap ak-grid">
      <div class="ak-training__panel ak-reveal">
        <p class="ak-label">Nevíte, na koho se obrátit?</p>
        <h2 id="cta-title" class="ak-h2">Popište nám svou situaci.</h2>
        <p class="ak-lead">Doporučíme vám kolegu, který se vaší věci věnuje nejvíc, a&nbsp;domluvíme konzultaci.</p>
        <div class="ak-training__actions">
          <a class="ak-btn ak-btn--primary" href="#kontakt" aria-controls="kontakt" data-contact-open><span>Kontaktovat nás</span>{ARROW}</a>
          <a class="ak-btn ak-btn--glass" href="tel:+420558997103"><span>+420 558 997 103</span><i class="ak-arrow-box"><svg class="ak-ico"><use href="#i-phone"/></svg></i></a>
        </div>
      </div>
    </div>
  </div>
</section>
'''


# ---------------------------------------------------------------- přehled týmu
def overview():
    count = len(PEOPLE)
    lawyers = sum(1 for p in PEOPLE if p["group"] != "kancelar")
    chips = "".join(
        f'<a class="ak-team-nav__link" href="#{g["id"]}">{t(g["title"])}<sup>{sum(1 for p in PEOPLE if p["group"] == g["id"])}</sup></a>'
        for g in GROUPS)
    out = [f'''<!-- ============================================================ PŘEHLED TÝMU (generuje tools/make-team.py z tools/team.json, needitovat ručně) -->
<section class="ak-subhero ak-subhero--compact ak-dark" aria-labelledby="page-title">
  <div class="ak-subhero__media" style="--pos:center 55%"><img src="../../assets/aktrinec/2024-11-20241114_135120.jpg" alt="" fetchpriority="high"></div>
  <div class="ak-wrap ak-subhero__content">
    <div class="ak-subhero__text">
      <nav class="ak-crumbs" aria-label="Drobečková navigace"><ol><li><a href="../">Hlavní stránka</a></li><li><span aria-current="page">Náš tým</span></li></ol></nav>
      <h1 id="page-title" class="ak-display">Lidé, kteří vám <em>pomohou.</em></h1>
      <p class="ak-lead">{lawyers} advokátů a&nbsp;koncipientů pro české i&nbsp;polské právo a&nbsp;kancelář, která drží vše v&nbsp;chodu.</p>
    </div>
  </div>
</section>

<!-- rychlý skok na skupinu -->
<section class="ak-team-page ak-paper ak-section" aria-label="Členové týmu">
  <div class="ak-wrap">
    <nav class="ak-team-nav" aria-label="Skupiny v týmu" data-team-nav><div class="ak-team-nav__in">{chips}</div></nav>
''']
    for g in GROUPS:
        members = [p for p in PEOPLE if p["group"] == g["id"]]
        cards = "\n      ".join(
            card(p, i, "", "../../../", f'<span class="ak-person__skills">{t(" · ".join(p.get("skills", [])[:2]))}</span>' if p.get("skills") else "")
            for i, p in enumerate(members))
        out.append(f'''
    <div class="ak-team-group" id="{g["id"]}">
      <h2 class="ak-team-group__title ak-h3">{t(g["title"])}</h2>
      <div class="ak-team-group__people">
      {cards}
      </div>
    </div>
''')
    out.append("  </div>\n</section>\n\n")
    out.append(cta("../../"))
    # cesty karet: tools/pages/tym.html -> site/tym/ (hloubka 1)
    s = "".join(out).replace('src="../../../assets/', 'src="../../assets/')
    return s


# ---------------------------------------------------------------- profil
def profile(p):
    others = [o for o in PEOPLE if o["group"] == p["group"] and o is not p and not o.get("noProfile")]
    others += [o for o in PEOPLE if o["group"] != p["group"] and not o.get("noProfile") and o["group"] != "kancelar"]
    others = others[:4]
    skills = "\n".join(
        f'        <li class="ak-skill" style="--i:{i}"><span class="ak-skill__label">{t(s)}</span><span class="ak-skill__bar" aria-hidden="true"></span></li>'
        for i, s in enumerate(p.get("skills", [])))
    skills_block = ""
    if skills:
        note = f'\n      <p class="ak-skills__note">{t(p["skillsNote"])}</p>' if p.get("skillsNote") else ""
        skills_block = f'''{note}
      <!-- Specializace hned pod jménem: pruhy se po načtení naplní (všechny na 100 %) -->
      <ul class="ak-skills" aria-label="Specializace" data-skills>
{skills}
      </ul>'''
    badge = f'\n      <p class="ak-profile-hero__badge">{t(p["badge"])}</p>' if p.get("badge") else ""
    linkedin = (f'\n        <a class="ak-btn ak-btn--glass" href="{a(p["linkedin"])}" target="_blank" rel="noopener"><span>LinkedIn</span>'
                f'<i class="ak-arrow-box"><svg class="ak-ico"><use href="#i-in"/></svg></i></a>') if p.get("linkedin") else ""
    paras = p.get("bio", [])
    bio = []
    for i, para in enumerate(paras):
        bio.append(f"      <p>{t(para)}</p>")
        if i == 1 and p.get("quote"):
            bio.append(f'      <blockquote class="ak-profile__quote">{t(p["quote"])}</blockquote>')
    if p.get("quote") and len(paras) < 2:
        bio.append(f'      <blockquote class="ak-profile__quote">{t(p["quote"])}</blockquote>')
    todo = "" if p.get("bioExact") else ' data-todo="Bio převzít v přesném znění z aktrinec.cz/nas-tym/' + a(p.get("src", "")) + '/ (zde věrné shrnutí)"'
    side = []
    if p.get("education"):
        side.append(f'<div>\n        <h2>Vzdělání</h2>\n        <p>{t(p["education"])}</p>\n      </div>')
    if p.get("languages"):
        side.append(f'<div>\n        <h2>Jazyky</h2>\n        <p>{t(p["languages"])}</p>\n      </div>')
    if p.get("membership"):
        side.append(f'<div>\n        <h2>Členství</h2>\n        <p>{t(p["membership"])}</p>\n      </div>')
    for ar in p.get("areas", []):
        items = AREAS.get(ar)
        if items:
            side.append(f'<div>\n        <h2>{t(AREA_LABEL.get(ar, ar))}</h2>\n        <ul>{"".join(f"<li>{x}</li>" for x in items)}</ul>\n      </div>')
    side.append('<div>\n        <h2>Kontakt</h2>\n        <p><a href="tel:+420558997103">+420 558 997 103</a><br><a href="mailto:info@aktrinec.cz">info@aktrinec.cz</a><br>Husova 401, 739&nbsp;61 Třinec</p>\n      </div>')
    if p.get("articles"):
        reads = "\n".join(f'          <a href="{a(u)}">{t(tt)} <svg class="ak-ico ak-ico--sm" aria-hidden="true"><use href="#i-arrow"/></svg></a>' for tt, u in p["articles"])
        side.append(f'<div>\n        <h2>Články</h2>\n        <div class="ak-profile__reads">\n{reads}\n        </div>\n      </div>')
    side_html = "\n      ".join(side)
    cards = "\n      ".join(card(o, i, "../", "../../../") for i, o in enumerate(others))
    return f'''<!-- ============================================================ PROFIL ČLENA TÝMU (generuje tools/make-team.py z tools/team.json, needitovat ručně) -->
<section class="ak-profile-hero ak-dark" aria-labelledby="page-title">
  <div class="ak-wrap ak-grid ak-profile-hero__grid">
    <div class="ak-profile-hero__photo ak-reveal"><img src="../../../assets/aktrinec/{p["photo"]}" alt="{a(p["name"])}" fetchpriority="high" width="600" height="750"></div>
    <div class="ak-profile-hero__main">
      <nav class="ak-crumbs" aria-label="Drobečková navigace"><ol><li><a href="../../">Hlavní stránka</a></li><li><a href="../">Náš tým</a></li><li><span aria-current="page">{t(p["name"])}</span></li></ol></nav>
      <h1 id="page-title" class="ak-display">{t(p["name"])}</h1>
      <p class="ak-profile-hero__role">{t(p["role"])}</p>{badge}{skills_block}
      <div class="ak-profile-hero__contact">
        <a class="ak-btn ak-btn--primary" href="#kontakt" aria-controls="kontakt" data-contact-open><span>Domluvit konzultaci</span>{ARROW}</a>{linkedin}
      </div>
    </div>
  </div>
</section>

<!-- ============================================================ BIO (důraz) | vzdělání a údaje (méně nápadně) -->
<section class="ak-profile ak-paper ak-section" aria-label="{a(p["name"])}: profil">
  <div class="ak-wrap ak-grid ak-profile__grid">
    <div class="ak-profile__bio ak-reveal"{todo}>
{chr(10).join(bio)}
    </div>
    <aside class="ak-profile__side ak-reveal" style="--i:1">
      {side_html}
    </aside>
  </div>
</section>

<!-- ============================================================ DALŠÍ Z TÝMU (4 + karta Celý tým) -->
<section class="ak-team ak-team--row ak-light ak-section" aria-labelledby="tym-title">
  <div class="ak-wrap ak-grid ak-team__grid">
    <div class="ak-team__head">
      <div>
        <h2 id="tym-title" class="ak-h2 ak-mask">Další z&nbsp;týmu</h2>
      </div>
    </div>
    <div class="ak-team__people ak-team__people--5">
      {cards}
      {all_card(4, "../")}
    </div>
  </div>
</section>
'''


def main():
    (OUT / "tym").mkdir(parents=True, exist_ok=True)
    (OUT / "tym.html").write_text(overview(), encoding="utf-8", newline="\n")
    keep = set()
    for p in PEOPLE:
        if p.get("noProfile"):
            continue
        f = OUT / "tym" / f'{p["slug"]}.html'
        f.write_text(profile(p), encoding="utf-8", newline="\n")
        keep.add(f.name)
    # seznam stránek pro make-pages.ps1 (slug | title | desc | img)
    lines = []
    for p in PEOPLE:
        if p.get("noProfile"):
            continue
        desc = f'{p["name"]}, {p["role"].lower()} AKKSP' + (": " + ", ".join(p["skills"]).lower() + "." if p.get("skills") else ".")
        lines.append("\t".join([f'tym/{p["slug"]}', f'{p["name"]} · Náš tým · AKKSP advokátní kancelář', desc, p["photo"]]))
    (ROOT / "tools" / "team-pages.tsv").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print(f"tym.html + {len(keep)} profilů")


if __name__ == "__main__":
    main()
