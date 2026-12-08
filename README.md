# 🚀 HackMyStudy

**Work smarter, not harder.** HackMyStudy zet een online cursus om in lesstof die past bij
hoe *jij* leert. Een Python-pipeline haalt de lessen op, een LLM herschrijft ze per module naar
een persoonlijk leerprofiel, en een rustige, mobiele webapp laat je ze lezen, beluisteren en
bevragen.

**[▶ Bekijk de live webapp](https://dgamketelaars-star.github.io/HackMyStudy/)**

<p align="center">
  <img src="assets/screenshots/overview.png" alt="Cursusoverzicht met voortgang per cursus" width="250">
  &nbsp;
  <img src="assets/screenshots/reader.png" alt="Reader met luistermodus en vragenknop" width="250">
  &nbsp;
  <img src="assets/screenshots/visual.png" alt="Lestekst met een automatisch gegenereerd Mermaid-diagram" width="250">
</p>

---

## Het probleem

Ik volg het *Microsoft AI Product Manager Professional Certificate* (5 cursussen op Coursera).
De stof is goed, maar de vorm past niet bij hoe ik leer: veel losse, korte lessen, droge tekst en
geen ruimte om tussendoor iets te vragen. Ik wilde dezelfde inhoud, maar dan als één doorlopende
leerroute per module, met voorbeelden, visuals en de mogelijkheid om te luisteren onderweg.

## De oplossing

| | |
|---|---|
| 🧠 **Herschreven naar mijn leerstijl** | Een LLM voegt alle lessen van een module samen en herschrijft ze volgens een vast [leerprofiel](prompts/daan_module_prompt.md): concreet, met voorbeelden, één verhaal. |
| 📊 **Visuals waar ze helpen** | Mermaid-diagrammen voor processen en hiërarchieën, tabellen voor vergelijkingen. De pipeline bepaalt per onderwerp of een visual echt iets toevoegt; geen decoratieve plaatjes. |
| 🎧 **Luistermodus** | Laat een module voorlezen via de Web Speech API van de browser: afspelen/pauzeren, 15 seconden terug, snelheid instellen, en hij onthoudt waar je was. Geen server nodig. |
| 💬 **Vragen stellen tijdens het lezen** | Een vragenpaneel met snelle acties ("leg simpeler uit", "geef een voorbeeld") en een vrij tekstveld. De backend draait lokaal of als Cloudflare Worker. |
| 🌍 **Engelse vaktermen, stap voor stap** | Vaktermen schuiven geleidelijk van Nederlands naar Engels naarmate je ze vaker tegenkomt. Dit wordt over alle cursussen heen bijgehouden. |
| 🌓 **Licht en donker thema** | Rustig, leesbaar ontwerp, gemaakt voor de telefoon. |

## Zo werkt het

```mermaid
flowchart LR
    A[Coursera<br/>ingelogde Chrome-sessie] -->|Playwright + CDP| B[Lessen ophalen<br/>html / tekst]
    B -->|BeautifulSoup| C[Markdown<br/>per les]
    C --> D[Samenvoegen<br/>per module]
    D -->|OpenAI + leerprofiel| E[Vertaalde module<br/>met visuals]
    E -->|build-manifest<br/>publish-docs| F[Statische webapp<br/>GitHub Pages]
    F -.->|vragenpaneel| G[Q&A-backend<br/>lokaal of Cloudflare Worker]
```

1. **Verzamelen:** Playwright koppelt aan een al ingelogde Chrome-sessie en verzamelt de
   cursussen, modules en lessen met de juiste volgorde.
2. **Omzetten:** elke les wordt opgeslagen en omgezet naar schone markdown.
3. **Herschrijven:** per module gaan alle lessen in één keer naar het LLM, samen met het
   leerprofiel en een bijgehouden lijst van bekende vaktermen.
4. **Publiceren:** alleen de vertaalde modules en een manifest gaan naar `docs/`. Dat is een
   statische site zonder build-stap. Ruwe scrape-data en API-keys komen nooit in de browser.

Alles loopt via één startpunt: `python run.py --help`. De volledige uitleg per stap staat in
[PIPELINE.md](PIPELINE.md).

## Tech stack

- **Pipeline:** Python 3.12, Playwright (Chrome DevTools Protocol), BeautifulSoup, OpenAI API
  (GPT-4.1), tiktoken
- **Webapp:** HTML, CSS en JavaScript zonder framework, [marked](https://marked.js.org/),
  [Mermaid](https://mermaid.js.org/), Web Speech API
- **Hosting & infra:** GitHub Pages, Cloudflare Worker (Q&A-backend), GitHub Actions + Ruff
  (linting)

## Ontwerpkeuzes

- **Per module in plaats van per les.** Losse lessen herschrijven gaf herhaling en losse
  eindjes. Een hele module in één keer laat het model er één doorlopend verhaal van maken.
- **Geen framework, geen build-stap.** De webapp is gewoon statische bestanden. Hij is snel,
  makkelijk te hosten en blijft werken zonder onderhoud aan dependencies.
- **Eerlijk bij fouten.** Is er geen Q&A-backend bereikbaar, dan zegt het vragenpaneel dat. Het
  toont nooit een nep-antwoord.
- **Privacy en auteursrecht.** Browserprofiel, cookies, secrets en alle originele
  cursusteksten (ruwe scrape-cache en markdown-brontekst) staan in `.gitignore` en blijven
  lokaal. In de repo staat alleen mijn eigen herschreven versie.

## Status

- ✅ Alle 5 cursussen verzameld met echte modulegrenzen
- ✅ Cursus 1, module 1 volledig herschreven (20 lessen), met visuals en terminologie-opbouw
- ✅ Webapp met overzicht, modulenavigatie, reader, luistermodus en vragenpaneel
- ⏳ Overige modules en cursussen 2 t/m 5 zijn bewust nog niet vertaald

## Zelf draaien

**Vereisten:** Python 3.12+, Google Chrome en een OpenAI API-key.

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
playwright install chromium
setx OPENAI_API_KEY "sk-..."      # Windows, permanent
```

**Webapp lokaal bekijken:**

```bash
cd docs
python -m http.server 8000        # open http://localhost:8000
```

**Vragenpaneel lokaal gebruiken:** start `python scripts/qa_server.py` in een apart venster. De
server draait op `http://127.0.0.1:8765` en de webapp vindt hem vanzelf.

**Pipeline draaien:** start Chrome met een debug-poort
(`chrome.exe --remote-debugging-port=9222 --user-data-dir="C:\chrome-debug-profile"`), log in op
Coursera en volg [PIPELINE.md](PIPELINE.md#stap-voor-stap-een-cursus-toevoegen). Na nieuwe content:
`python run.py build-manifest` en daarna `python run.py publish-docs`, dan committen en pushen.
GitHub Pages (bron: `/docs` op `master`) werkt de site vanzelf bij.

**Development:** `pip install -r requirements-dev.txt` en dan `ruff check .`. Dit draait ook als
GitHub Action bij elke push en pull request.

## Meer documentatie

- [PIPELINE.md](PIPELINE.md): elke stap in detail, met input en output per script en bekende
  beperkingen
- [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md): wat staat waar in de repo
