// Rendert Mermaid-diagrammen die de vertaalpipeline als ```mermaid-codeblok in de
// module-markdown zet (zie prompts/daan_module_prompt.md, sectie "Visuals").
// marked.js zet zo'n codeblok om in <pre><code class="language-mermaid">...</code></pre>;
// Mermaid verwacht zelf <div class="mermaid">ruwe-diagramtekst</div>, dus we zetten
// dat hier om vóórdat we mermaid.run() aanroepen. Gewone Markdown-tabellen (voor
// vergelijkingen) hebben geen speciale behandeling nodig — marked.js rendert die al
// als normale <table>, en de reader-content-CSS stylet ze.
//
// Licht/donker: Mermaid rendert naar statische SVG met kleuren die op dat moment
// worden "ingebakken" — een latere thema-wissel (zie theme.js) kleurt een al
// gerenderd diagram dus niet vanzelf opnieuw. We bewaren daarom de originele
// diagramtekst in een data-attribuut, zodat reapplyMermaidTheme() alles opnieuw
// kan tekenen met de kleuren van het nieuwe thema.

// Moet in sync blijven met de --bg/--surface/--accent-tokens in css/style.css —
// Mermaid's themeVariables accepteren geen CSS var()-referenties.
const MERMAID_COLORS = {
    dark: {
        background: "#1a1a1d",
        primaryColor: "#1a1a1d",
        primaryTextColor: "#f3f3f1",
        primaryBorderColor: "#00c853",
        lineColor: "#57e08c",
        secondaryColor: "#232327",
        tertiaryColor: "#232327",
    },
    light: {
        background: "#ffffff",
        primaryColor: "#ffffff",
        primaryTextColor: "#1a1a1d",
        primaryBorderColor: "#00a344",
        lineColor: "#0f7a3d",
        secondaryColor: "#f0f0ee",
        tertiaryColor: "#f0f0ee",
    },
};

function prepareMermaidBlocks(containerEl) {
    const codeBlocks = containerEl.querySelectorAll("code.language-mermaid");
    let count = 0;
    codeBlocks.forEach((code) => {
        const pre = code.closest("pre");
        if (!pre) return;
        const div = document.createElement("div");
        div.className = "mermaid";
        div.dataset.mermaidSource = code.textContent;
        div.textContent = code.textContent;
        pre.replaceWith(div);
        count += 1;
    });
    return count;
}

async function runMermaid(theme) {
    const colors = MERMAID_COLORS[theme] || MERMAID_COLORS.dark;
    // "base" is Mermaid's enige thema dat themeVariables betrouwbaar doorzet naar
    // node-kleuren (nodeBkg/nodeBorder/nodeTextColor vallen terug op primaryColor/
    // primaryBorderColor/primaryTextColor — zie theme-base.js). "default" en "dark"
    // hebben eigen hardgecodeerde node-kleuren die de override negeren, wat bij het
    // testen bleek: diagrammen bleven paars/blauw in plaats van de gestelde kleuren.
    mermaid.initialize({
        startOnLoad: false,
        theme: "base",
        themeVariables: { darkMode: theme !== "light", ...colors },
        securityLevel: "strict",
    });
    try {
        await mermaid.run({ querySelector: ".mermaid" });
    } catch (err) {
        console.error("Mermaid-rendering mislukt:", err);
    }
}

async function renderVisuals(containerEl, theme) {
    const count = prepareMermaidBlocks(containerEl);
    if (count === 0 || typeof mermaid === "undefined") {
        return;
    }
    await runMermaid(theme);
}

// Aangeroepen door theme.js na een handmatige thema-wissel.
async function reapplyMermaidTheme(theme) {
    const diagrams = document.querySelectorAll(".mermaid[data-mermaid-source]");
    if (diagrams.length === 0 || typeof mermaid === "undefined") return;
    diagrams.forEach((div) => {
        div.removeAttribute("data-processed");
        div.innerHTML = "";
        div.textContent = div.dataset.mermaidSource;
    });
    await runMermaid(theme);
}
