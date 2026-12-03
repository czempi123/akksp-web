# 11 · Třetí vlna připomínek (12/2026)

## Chyba: podnadpisy občas nenaběhly

Nadpisy s efektem „vyjetí z masky" (`.ak-mask`) mají `clip-path`, který je na začátku úplně ořízne. Chrome do IntersectionObserveru započítává ořez samotného prvku, takže úplně oříznutý nadpis „nikdy nebyl vidět" a třída `is-in` se nepřidala. Oprava v `site/js/site.js` (`initScope`):

- u masek se sleduje rodič, ne samotný nadpis,
- záložně se při posunu stránky (přes `requestAnimationFrame`), po načtení a po 400 ms odkryje vše, co je nad 95 % výšky okna.

## Homepage

- Rozcestník (3 panely) je přímo v úvodu jako skleněné karty (`.ak-route--glass`), pod nimi šipka dolů (`.ak-hero__down`, posune na „Proč právě AKKSP?").
- „Více o nás" je sekundární tlačítko. 30+ → 35+ na celém webu.
- „S čím vám pomůžeme": kompaktní čisté dlaždice 3 × 3 jako logo (kolem 265 px, úzké spáry), kontrastní, ale plynulé: světlé dlaždice (teplý přechod papíru do písková, měkký rozptýlený stín, jemná záře za mřížkou) s navy textem na tmavém pozadí sekce, bez čísel a bez náhledu obsahu, jen název s jantarovou linkou (při najetí se protáhne). Vlevo nadpis, podnadpis a dole blok „Řešíte něco jiného?". Po rozkliknutí se dlaždice nezvětší: název vyjede nahoru do řádku s křížkem a pod ním se postupně vysunou pododdíly. Nikde se neukáže posuvník: když se delší seznam (hlavně PL/EN) nevejde, `site.js` (`fitAreas`) v té jedné dlaždici zmenší písmo po půl pixelu (nejvýš na 11 px). Na mobilu zůstává klasický akordeon, dlaždice jdou v pořadí čtení po řádcích.
- Tým: 4 osoby + karta „Celý tým" (`.ak-person--all`, odkaz na přehled týmu `site/tym/`). Na kartě je značka z loga: 3 × 3 čtverce, první zlatý s „ak" jako v logu, ostatní se při najetí postupně rozsvítí od prvního. Bez čísla a bez popisku pod jménem. Fotky lidí vedou na jejich profily.
- Články („Aktuálně", blog): při najetí nadpis přejede jemný zlatý zvýrazňovač a šipka „Číst článek" popojede.
- Reference: místo iniciál silueta (`i-person` ve spritu, `.ak-ref__badge--person`), také ve WP widgetu.
- Loga klientů: černá, při najetí původní barvy, zvednutí a zlatá linka (v tmavém pruhu bílá → zlatá). Světlá loga (Třinecké železárny, KOVONA, Třinecká projekce, Třinecký inženýring, STEELTEC) mají třídu `is-mono` a při najetí zůstávají černá, jinak by na světlém pozadí zmizela.

## Kontaktní panel

Blok „Kudy k nám": náhled mapy, Google Maps se načte až po kliknutí (bez souhlasu s cookies nic nenačítáme), odkaz na navigaci.

## Pro jednotlivce

- Nová fotka záhlaví.
- Mozaika „životních situací" (`.ak-situations`) se 4 stock fotkami.
- „S čím nejčastěji pomáháme" jako šachovnice (`.ak-chess`): liché dlaždice zlaté, sudé světlejší na tmavém, mřížka nejvýš 760 px široká. Bez čísel, název a text na středu dlaždice.
- Tým 4 + 1 (Adam místo Davida), články jako na homepage.

## Nové stránky

- **Náš tým** `site/tym/`: přehled všech 21 lidí ve skupinách (Advokáti, Advokáti pro polské právo, Advokátní koncipienti, Odborné asistentky), u skupin jen nadpis bez popisku. Rychlá navigace po skupinách je textová lišta s počtem lidí, při posunu stránky se drží pod menu a aktuální skupinu podtrhne zlatě (`[data-team-nav]`). Zakladatelé (JUDr. Starzyk, JUDr. Stanislav Kadlubiec) jsou na konci skupiny Advokáti; pořadí se mění v `tools/team.json`.
- **Profily** `site/tym/<jmeno>/` (19 lidí; Naďa Gulisová a Ester Karasová nemají profil ani na aktrinec.cz). Data jsou v `tools/team.json`, stránky generuje `tools/make-team.py` (spouští ho `make-pages.ps1`): specializace pod jménem jako proužky, které se postupně „načítají" (po krocích, s běžícím procentem, každý zhruba 2 s a další se zpožděním, `[data-skills]`), bio vlevo, vzdělání a kontakt méně výrazně vpravo. **Texty bio jsou věrná shrnutí** z aktrinec.cz (označená `data-todo`, kromě zakladatelů, kde je přesná jediná věta), nahradit přesným zněním v `team.json`. Oblasti v postranním sloupci (Rodina, Firma…) se berou z dlaždic homepage.
- `site/blog/` (zdroj `tools/pages/blog.html`): seznam článků v `<script id="blog-data">`, 9 na stránku (`?strana=N`), první 3 jako karty s fotkou v řadě, pod nimi 6 ve stejných třech sloupcích. Stránkování drží stejnou mřížku: vlevo „Předchozí", uprostřed čísla stránek, vpravo „Další" (na mobilu jen šipky). Fotky patří k pozici (`[data-slot]`), ne k článku, takže při listování zůstávají na místě.
- `site/blog/uver-nebo-zapujcka-moc-to-nereste/`: vzorový článek s ukazatelem přečtení (proužek pod menu + kroužek s % a zbývajícími minutami). **Text je parafráze** (`data-todo`).
- Série **Nástupnictví** (3 nejnovější články, JUDr. Jana Kantorová): `site/blog/planovani-nastupnictvi-ve-firme/`, `…/vyber-nastupce-ve-firme/`, `…/pravni-aspekty-predani-firmy/`. **Náhledy rozvržení**: text je volné převyprávění článků z aktrinec.cz (`data-todo`), ve WordPressu se vloží plné znění. V postranním sloupci autorka a přehled dílů série (aktuální díl jantarovou linkou), na konci odkaz na další díl. Zdroj: `tools/pages/blog/<slug>.html`. Odkazují na ně blog, homepage (Aktuálně) i profil autorky; v PL/EN vedou na české stránky.
- U článků v sekci je v menu podtržená nadřazená položka (`make-pages.ps1` přidá `aria-current="true"`).

## Mobilní menu

Lišta menu ukazuje, že jde posouvat: zlaté šipky na krajích (jen když je kam), přechod do ztracena a při první návštěvě krátké „pošťouchnutí" (uloženo v `sessionStorage`).

## Stock fotky

`assets/stock/`, licence Unsplash (volné užití i komerčně, bez nutnosti uvádět autora). Autoři a odkazy v `assets/stock/ZDROJE.md`.

## Nástroje

- `tools/serve.py`: lokální server bez cache (konfigurace „web" v `.claude/launch.json`, port 4175).
- `tools/shoot.ps1`: každý snímek s čistým profilem Edge (bez staré cache).
- WP téma: šablona widgetu referencí je upravená, CSS/JS se do tématu dostanou až po `.\tools\build-theme.ps1`.

## Přejmenování

„Právní poradna" → „Blog" (menu, drobečky, titulky stránek, PL/EN).
