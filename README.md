# Kyrylo Polinkevych — Frontend Resume

Statische Website (Lebenslauf / Portfolio). Kein Build-Schritt: HTML, CSS und
Vanilla-JS liegen so im Repo, wie sie ausgeliefert werden. Design-System „Modernist".

## Struktur

```
index.html            Startseite (Hero, Kenntnisse, Projekte, Werdegang, Kontakt)
datenschutz.html      Datenschutzerklärung (DSGVO)
404.html              Fehlerseite
assets/
  css/main.css        Alle Styles der Startseite + @font-face
  css/legal.css       Styles der Rechtsseite (Systemschriften)
  js/app.js           Sprachumschaltung DE/RU, Scroll-Spy, Reveal, Lazy-Previews
  js/mindmap.js       Canvas-Mindmap im Bereich „Kenntnisse"
  fonts/*.woff2       Archivo (Latin) + Inter (Kyrillisch), self-hosted
  img/                Porträt (webp/jpg), Favicon, OG-Bild
CNAME                 Domain für GitHub Pages
robots.txt sitemap.xml .nojekyll
```

## Lokal ansehen

Die Seite braucht einen HTTP-Server (Schriften und `file://` vertragen sich nicht):

```bash
npm install && npm run dev
# oder
npx serve .
# oder
python -m http.server 8080
```

## Sprachen

Deutsch steht direkt im HTML — die Seite ist ohne JavaScript vollständig lesbar und
für Suchmaschinen indexierbar. Russisch liegt in `data-ru` bzw. `data-ru-title` /
`data-ru-alt` / `data-ru-aria-label` am jeweiligen Element und wird von `app.js`
eingetauscht. Die Wahl landet im `localStorage`; `?lang=ru` erzwingt sie per URL.

**Neuen Text ergänzen:** deutsches Wort ins Element schreiben, russisches als
`data-ru="…"` daneben. Mehr ist nicht nötig.

## Live-Vorschauen

Die fünf Projektkacheln betten die echten Websites als `iframe` ein (skaliert auf 25 %).
Sie werden erst erzeugt, wenn die Zeile in Sichtweite kommt (`IntersectionObserver`,
600 px Vorlauf) — sonst würden beim ersten Paint fünf fremde Seiten geladen.

## Deployment: GitHub Pages + is-a.dev

1. Repo auf GitHub anlegen und den Inhalt dieses Ordners pushen (der Ordnerinhalt
   gehört in die **Repo-Wurzel**, nicht in einen Unterordner).
2. **Settings → Pages → Source: Deploy from a branch**, Branch `main`, Ordner `/ (root)`.
   Warten, bis `https://kalangel.github.io/<repo>/` wirklich lädt.
3. Subdomain bei is-a.dev registrieren: Fork von
   [`is-a-dev/register`](https://github.com/is-a-dev/register), darin
   `domains/polinkevych.json` anlegen — Inhalt exakt wie `deploy/polinkevych.json`
   in diesem Repo. Dann Pull Request stellen und die PR-Vorlage vollständig
   ausfüllen (Link zur Seite + Screenshot; unvollständige PRs werden geschlossen).
4. Nach dem Merge unter **Settings → Pages → Custom domain** `polinkevych.is-a.dev`
   eintragen und *Enforce HTTPS* aktivieren. Vorher nicht — sonst 404.

> Absichtlich **keine** `CNAME`-Datei im Repo: GitHub Pages würde die Domain sofort
> als Custom Domain setzen und `kalangel.github.io/<repo>/` auf die noch tote
> Subdomain umleiten — genau die URL, die der is-a.dev-PR als Beleg braucht.
> GitHub legt `CNAME` in Schritt 4 selbst an.

Optionale Domain-Verifizierung: GitHub → Settings → Pages → *Add a domain* liefert
einen Hostnamen und einen TXT-Wert. Dafür eine zweite Datei
`domains/<hostname>.polinkevych.json` im Fork anlegen:

```json
{
    "owner": { "username": "kalangel", "email": "bumkirik@gmail.com" },
    "records": { "TXT": "<verification-string>" }
}
```

**Solange die is-a.dev-Subdomain noch nicht live ist**, zeigen `robots.txt`,
`sitemap.xml`, `<link rel="canonical">`, die `og:`-URLs und das JSON-LD in
`index.html` / `datenschutz.html` übergangsweise auf `https://kalangel.github.io/` —
das ist aktuell die einzige echte, erreichbare URL der Seite. Sobald der
is-a.dev-PR gemergt und die Custom Domain unter Settings → Pages eingetragen ist,
müssen dieselben Stellen auf `polinkevych.is-a.dev` umgestellt werden (plus der
Dateiname von `deploy/polinkevych.json`, falls eine andere Subdomain registriert wird).

## Noch offen

- `index.html`: LinkedIn verweist auf `https://www.linkedin.com/` — echtes Profil eintragen.
- `datenschutz.html`: Als Hoster ist GitHub Pages benannt. Läuft die Seite woanders
  (Vercel, Netlify, Cloudflare Pages), muss Abschnitt 2 angepasst werden.
