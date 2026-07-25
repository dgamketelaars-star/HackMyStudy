/**
 * VOORBEREID, NIET GEACTIVEERD.
 *
 * Cloudflare Worker die dezelfde /ask-functie als scripts/qa_server.py biedt,
 * maar dan online bereikbaar (dus ook vanaf je telefoon, niet alleen als je
 * eigen computer aanstaat). Dit bestand is klaar om te deployen zodra je dat
 * wilt — er is hier NIETS aangemaakt of geactiveerd. Dat vereist een
 * Cloudflare-account (gratis tier is ruim voldoende voor persoonlijk
 * gebruik) en het toevoegen van je OPENAI_API_KEY als secret, wat ik niet
 * zonder jouw akkoord doe (nieuw account + credentials).
 *
 * Deploy-stappen (samengevat, zie ook PIPELINE.md):
 *   1. Maak een gratis Cloudflare-account (dash.cloudflare.com/sign-up).
 *   2. Installeer wrangler: npm install -g wrangler
 *   3. wrangler login   (opent een browserscherm om je nieuwe account te koppelen)
 *   4. wrangler secret put OPENAI_API_KEY   (plak je key als het gevraagd wordt —
 *      komt terecht in Cloudflare's secret-opslag, nooit in dit bestand of in Git)
 *   5. wrangler deploy deploy/cloudflare-worker-qa.js --name hackmystudy-qa
 *      (geeft een URL terug zoals https://hackmystudy-qa.jouw-account.workers.dev)
 *   6. Vul in docs/js/qa.js de constante QA_HOSTED_ENDPOINT in met die URL + "/ask",
 *      bv. "https://hackmystudy-qa.jouw-account.workers.dev/ask" — dat is de
 *      enige aanpassing die nodig is, commit + push die ene regel.
 *   7. Test: open de site op je telefoon (mobiel netwerk, niet thuis-wifi, om
 *      zeker te weten dat het niet toevallig via je lokale server gaat), stel
 *      een vraag.
 *
 * Dit bestand bevat geen key en geen andere secrets. ALLOWED_ORIGIN hieronder
 * staat al vast op je eigen GitHub Pages-adres, dus alleen jouw site kan deze
 * Worker aanroepen — niet elke willekeurige website die de URL zou raden.
 */

const ALLOWED_ORIGIN = "https://dgamketelaars-star.github.io"; // alleen jouw eigen HackMyStudy-site mag deze Worker aanroepen

const QA_SYSTEM_PROMPT = `Je bent de interactieve leerbegeleider van HackMyStudy. Je beantwoordt
een vraag die de gebruiker stelt terwijl hij een specifieke, al vertaalde cursusmodule leest. Je
bent geen algemene chatbot, maar de leerbegeleider binnen de context van deze cursus en module.
Antwoord kort, concreet, in gewoon Nederlands, als iemand die naast de gebruiker zit. Je mag extra
uitleg en voorbeelden geven (ook uit de eigen projecten van de gebruiker, zoals HackMyStudy, als
dat relevant is) zolang ze feitelijk correct zijn — vervang de kerninhoud van de module niet
ongemerkt door losse AI-kennis, en maak onderscheid tussen "dit stond in de module" en "dit is
aanvullende uitleg van mij".`;

function corsHeaders() {
    return {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
    };
}

async function handleAsk(request, env) {
    let data;
    try {
        data = await request.json();
    } catch (err) {
        return new Response(JSON.stringify({ error: "ongeldige JSON" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders() },
        });
    }

    const question = (data.question || "").trim();
    if (!question) {
        return new Response(JSON.stringify({ error: "geen vraag meegegeven" }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders() },
        });
    }

    const conversation = data.conversation || [];
    const historyText = conversation
        .slice(0, -1)
        .map((m) => `${m.role}: ${m.content}`)
        .join("\n");

    const userMessage = `Cursus: ${data.course_title || "?"}
Module: ${data.module_title || "?"}
Onderdeel waar de gebruiker waarschijnlijk leest: ${data.section_title || "?"}

TEKST VAN DIT ONDERDEEL:
${(data.section_text || "").slice(0, 6000)}

${historyText ? "EERDERE BERICHTEN IN DIT GESPREK:\n" + historyText : ""}

VRAAG VAN DE GEBRUIKER:
${question}`;

    const openaiResponse = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
            model: "gpt-4.1-mini",
            input: [
                { role: "system", content: QA_SYSTEM_PROMPT },
                { role: "user", content: userMessage },
            ],
        }),
    });

    if (!openaiResponse.ok) {
        const errText = await openaiResponse.text();
        return new Response(JSON.stringify({ error: `OpenAI-aanroep mislukt: ${errText}` }), {
            status: 502,
            headers: { "Content-Type": "application/json", ...corsHeaders() },
        });
    }

    const result = await openaiResponse.json();
    return new Response(JSON.stringify({ answer: extractOutputText(result) }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders() },
    });
}

// De Python/JS OpenAI-SDK's `response.output_text` is een gemaksveld dat de SDK
// zelf berekent — de RUWE API-response (die we hier krijgen via een kale fetch,
// zonder SDK) heeft die vorm niet. De tekst zit genest op
// output[].content[].text. Ontdekt doordat de eerste live test een leeg "{}"
// antwoord gaf (JSON.stringify laat undefined-velden gewoon weg, dus dat
// verklaarde meteen waarom er geen foutmelding was).
function extractOutputText(result) {
    for (const item of result.output || []) {
        if (item.type !== "message") continue;
        for (const part of item.content || []) {
            if (part.type === "output_text" && part.text) {
                return part.text;
            }
        }
    }
    return "";
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers: corsHeaders() });
        }
        if (url.pathname === "/health") {
            return new Response(JSON.stringify({ status: "ok" }), {
                headers: { "Content-Type": "application/json", ...corsHeaders() },
            });
        }
        if (url.pathname === "/ask" && request.method === "POST") {
            return handleAsk(request, env);
        }
        return new Response(JSON.stringify({ error: "onbekend pad" }), {
            status: 404,
            headers: { "Content-Type": "application/json", ...corsHeaders() },
        });
    },
};
