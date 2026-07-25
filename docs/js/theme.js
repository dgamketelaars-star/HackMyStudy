// Licht/donker-schakelaar. De daadwerkelijke themakeuze (welke kleurtokens
// gelden) zit in css/style.css — dit bestand regelt alleen: de knop, het
// onthouden van een handmatige keuze, en het bijwerken van mermaid-diagrammen
// die al gerenderd waren vóór je schakelde (zie visuals.js,
// reapplyMermaidTheme — SVG's houden hun kleuren anders niet vanzelf bij).
//
// Voorkomen van een "flash" van het verkeerde thema bij het laden van de
// pagina gebeurt NIET hier, maar via een klein inline <script> vóór de
// stylesheet in elke HTML-pagina (moet synchroon en vóór de eerste render
// draaien — dat kan niet vanuit een extern, uitgesteld bestand als dit).

const THEME_STORAGE_KEY = "hackmystudy-theme";

function currentEffectiveTheme() {
    const explicit = document.documentElement.getAttribute("data-theme");
    if (explicit === "light" || explicit === "dark") return explicit;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function updateToggleButton() {
    const btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;
    const isLight = currentEffectiveTheme() === "light";
    btn.textContent = isLight ? "🌙" : "☀️";
    btn.setAttribute("aria-label", isLight ? "Schakel naar donkere modus" : "Schakel naar lichte modus");
}

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    updateToggleButton();
    if (typeof reapplyMermaidTheme === "function") {
        reapplyMermaidTheme(theme);
    }
}

function initThemeToggle() {
    const btn = document.getElementById("theme-toggle-btn");
    if (!btn) return;
    updateToggleButton();
    btn.addEventListener("click", () => {
        applyTheme(currentEffectiveTheme() === "light" ? "dark" : "light");
    });
}

document.addEventListener("DOMContentLoaded", initThemeToggle);
