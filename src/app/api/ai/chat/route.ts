import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDatabase } from "@/lib/db";
import { menuItems, type MenuItem } from "@/lib/menu";
import { getAiLanguageName } from "@/lib/ai-languages";
import { clientKey, consumeRateLimit, tooManyRequests } from "@/lib/rate-limit";
import { listLocationHours, listLocations, listMenuItems, listNutrition, listVerifiedPrices } from "@/lib/repository";

export const dynamic = "force-dynamic";

type Message = {
  role: "user" | "assistant";
  content?: unknown;
};

type TraySummary = {
  main: MenuItem;
  side1: MenuItem;
  side2: MenuItem;
  drink: MenuItem;
  calories: number;
  protein_g: number;
  sodium_mg: number;
};

const LANGUAGE_NAMES: Record<string, string> = {
  auto: "automatically match the exact language the user writes or speaks (English, Urdu, Roman Urdu, German, Spanish, Arabic, Hindi, French, etc.)",
  "en-US": "English",
  "ur-PK": "Urdu (اردو)",
  "de-DE": "German (Deutsch)",
  "es-ES": "Spanish (Español)",
  "ar-AE": "Arabic (العربية)",
  "hi-IN": "Hindi (हिन्दी)",
  "fr-FR": "French (Français)",
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function findMatchingItems(query: string, role: "main" | "side" | "drink"): MenuItem[] {
  const q = query.toLowerCase();
  return menuItems.filter(
    (m) =>
      m.tray_role === role &&
      (q.includes(m.name.toLowerCase()) ||
        q.includes(m.slug.replace(/-/g, " ")) ||
        (m.slug === "big-double" && q.includes("big double")) ||
        (m.slug === "cajun-fries" && q.includes("cajun fries")) ||
        (m.slug === "hushpuppies" && q.includes("hushpuppies")))
  );
}

function autoBuildTrayIfRequested(query: string): TraySummary | null {
  const q = query.toLowerCase();
  const wantsTray =
    q.includes("tray") ||
    q.includes("ٹرے") ||
    q.includes("build") ||
    q.includes("combo") ||
    (q.includes("meal") && (q.includes("plan") || q.includes("make") || q.includes("create")));

  if (!wantsTray) return null;

  const isHighProtein = q.includes("protein") || q.includes("پروٹین") || q.includes("gym") || q.includes("muscle");
  const isLowCal = q.includes("low cal") || q.includes("light") || q.includes("diet") || q.includes("under");
  const isChicken = q.includes("chicken") || q.includes("چکن");
  const isBbq = q.includes("bbq") || q.includes("barbecue") || q.includes("pork");

  const matchedMains = findMatchingItems(q, "main");
  const matchedSides = findMatchingItems(q, "side");
  const matchedDrinks = findMatchingItems(q, "drink");

  const pickBySlug = (slug: string): MenuItem =>
    menuItems.find((m) => m.slug === slug) || menuItems[0];

  const main =
    matchedMains[0] ||
    (isChicken
      ? pickBySlug("char-grilled-chicken-club")
      : isBbq
      ? pickBySlug("regular-bbq-sandwich")
      : isHighProtein
      ? pickBySlug("huge-hamburger")
      : isLowCal
      ? pickBySlug("small-hamburger")
      : pickBySlug("big-double"));

  const side1 =
    matchedSides[0] ||
    (isHighProtein
      ? pickBySlug("cajun-wrap")
      : isLowCal
      ? pickBySlug("homemade-cole-slaw")
      : pickBySlug("cajun-fries"));

  const side2 =
    matchedSides[1] ||
    (isHighProtein
      ? pickBySlug("chicken-nuggets-side")
      : isLowCal
      ? pickBySlug("corn-dog")
      : pickBySlug("hushpuppies"));

  const drink =
    matchedDrinks[0] ||
    (isHighProtein || isLowCal
      ? pickBySlug("unsweet-tea")
      : pickBySlug("cheerwine-float"));

  const parts = [main, side1, side2, drink];
  const calories = parts.reduce((sum, p) => sum + (p.nutrition?.calories ?? 0), 0);
  const protein_g = parts.reduce((sum, p) => sum + (p.nutrition?.protein_g ?? 0), 0);
  const sodium_mg = parts.reduce((sum, p) => sum + (p.nutrition?.sodium_mg ?? 0), 0);

  return { main, side1, side2, drink, calories, protein_g, sodium_mg };
}

function formatTrayMarker(tray: TraySummary): string {
  const payload = {
    main: { name: tray.main.name, slug: tray.main.slug, cal: tray.main.nutrition?.calories ?? 0, pro: tray.main.nutrition?.protein_g ?? 0 },
    side1: { name: tray.side1.name, slug: tray.side1.slug, cal: tray.side1.nutrition?.calories ?? 0, pro: tray.side1.nutrition?.protein_g ?? 0 },
    side2: { name: tray.side2.name, slug: tray.side2.slug, cal: tray.side2.nutrition?.calories ?? 0, pro: tray.side2.nutrition?.protein_g ?? 0 },
    drink: { name: tray.drink.name, slug: tray.drink.slug, cal: tray.drink.nutrition?.calories ?? 0, pro: tray.drink.nutrition?.protein_g ?? 0 },
    calories: tray.calories,
    protein_g: tray.protein_g,
    sodium_mg: tray.sodium_mg,
  };
  return `[[TRAY_CARD:${JSON.stringify(payload)}]]\n\n`;
}

function makeSseStream(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      const words = text.split(/(\s+)/);
      for (let i = 0; i < words.length; i += 4) {
        const chunk = words.slice(i, i + 4).join("");
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ response: chunk })}\n\n`));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
}

function prependPrefixToStream(prefix: string, upstream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const reader = upstream.getReader();
  return new ReadableStream({
    start(controller) {
      if (prefix) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ response: prefix })}\n\n`));
      }
    },
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      controller.enqueue(value);
    },
    cancel() {
      void reader.cancel();
    },
  });
}

function buildSmartFallback(question: string, tray: TraySummary | null): string {
  const prefix = tray ? formatTrayMarker(tray) : "";
  const q = question.toLowerCase();

  if (tray) {
    return `${prefix}Here is your automated Cook Out Tray built from our verified menu catalog:\n• **Main:** [${tray.main.name}](/menu/${tray.main.slug})\n• **Side 1:** [${tray.side1.name}](/menu/${tray.side1.slug})\n• **Side 2:** [${tray.side2.name}](/menu/${tray.side2.slug})\n• **Drink:** [${tray.drink.name}](/menu/${tray.drink.slug})\n\n**Verified Totals:** **${tray.calories} calories**, **${tray.protein_g}g protein**, and **${tray.sodium_mg}mg sodium**.\n\nWant me to swap any side or adjust for lower sodium or higher protein?`;
  }

  for (const item of menuItems) {
    if (q.includes(item.name.toLowerCase()) || q.includes(item.slug)) {
      const macros = item.nutrition
        ? `\n\n**Nutrition Facts:**\n• **Calories:** ${item.nutrition.calories} cal\n• **Protein:** ${item.nutrition.protein_g}g\n• **Sodium:** ${item.nutrition.sodium_mg}mg`
        : "";
      const price = item.price_text ? `\n• **Benchmark Range:** ${item.price_text} *(varies by store)*` : "";
      return `### [${item.name}](/menu/${item.slug})\n\n${item.description}${price}${macros}\n\n👉 [Open ${item.name} Details](/menu/${item.slug})`;
    }
  }

  if (q.includes("what to eat") || q.includes("decide") || q.includes("mood") || q.includes("کیا کھاؤں")) {
    return `### Let's Find Your Perfect Cook Out Order!\n\nTell me a little about how you're feeling right now:\n1. **Craving:** Flame-grilled beef burger, crispy/grilled chicken, Carolina BBQ, or a thick milkshake?\n2. **Appetite:** Quick light bite or a full **Cook Out Tray** (1 Main + 2 Sides + Drink)?\n3. **Goal:** Comfort cheat meal, spicy kick, or high-protein under 1,000 calories?\n\nReply with your mood and I will automate a tailored recommendation for you!`;
  }

  if (q.includes("shake") || q.includes("milkshake") || q.includes("flavor")) {
    return `### 40+ Handcrafted Milkshakes\n\nCook Out serves **40+ thick milkshakes** year-round (plus seasonal Fresh Watermelon in summer and Eggnog in winter), and you can mix any two flavors!\n\n• **Customer Favorites:** [Oreo Milkshake](/menu/oreo-milkshake), [Banana Pudding Milkshake](/menu/banana-pudding-milkshake), [Reese's Cup Milkshake](/menu/reeses-cup-milkshake)\n\n👉 [Explore All Shakes](/shakes/) · [Open Shake Mixer](/tools/shake-mixer/)`;
  }

  return `Hello! I am **Cook Out AI**, your intelligent menu & tray concierge. Ask me anything about our **140 menu items**, calories/protein/sodium, **40+ shakes**, or tell me to **auto-build a Tray** for you!\n\n• [Browse Full Menu](/menu/)\n• [Open Tray Calculator](/tools/tray-builder/)\n• [Explore 40+ Shakes](/shakes/)`;
}

export async function GET() {
  return jsonResponse({
    ok: true,
    service: "cook-out-ai-concierge",
    streaming: true,
    models: [
      "@cf/openai/gpt-oss-20b",
      "@cf/google/gemma-3-12b-it",
      "@cf/zai-org/glm-4.7-flash",
    ],
  });
}

export async function POST(request: Request) {
  try {
    try {
      const limit = await consumeRateLimit(getDatabase(), "ai-chat:" + clientKey(request), 40, 3600);
      if (!limit.allowed) {
        const limited = tooManyRequests(limit.retryAfterSeconds);
        return jsonResponse(limited.body, 429);
      }
    } catch {
      // Fail open if rate limit table unavailable locally
    }

    const body = (await request.json().catch(() => ({}))) as {
      messages?: Message[];
      language?: string;
    };
    const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const last = String(messages[messages.length - 1]?.content ?? "").trim().slice(0, 2500);
    const langCode = String(body.language || "auto");
    const langInstruction = getAiLanguageName(langCode);

    if (!last) {
      return jsonResponse({ error: "Please enter a question." }, 400);
    }

    const automatedTray = autoBuildTrayIfRequested(last);
    const trayPrefix = automatedTray ? formatTrayMarker(automatedTray) : "";

    let env: Record<string, unknown> = {};
    try {
      const context = await getCloudflareContext({ async: true });
      env = context.env as unknown as Record<string, unknown>;
    } catch {
      return new Response(makeSseStream(buildSmartFallback(last, automatedTray)), {
        headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const ai = env.AI as
      | { run: (model: string, input: Record<string, unknown>) => Promise<unknown> }
      | undefined;

    if (!ai?.run) {
      return new Response(makeSseStream(buildSmartFallback(last, automatedTray)), {
        headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
      });
    }

    let d1Section = "";
    try {
      const [dbMenu, dbNutrition, dbPrices, dbLocations, dbHours] = await Promise.all([
        listMenuItems(env),
        listNutrition(env),
        listVerifiedPrices(env),
        listLocations(env),
        listLocationHours(env),
      ]);
      const nutSummary = dbNutrition
        .slice(0, 40)
        .map((n) => `${n.name} (${n.calories ?? "?"}cal, ${n.protein_g ?? "?"}gP, ${n.sodium_mg ?? "?"}mgNa) [/menu/${n.slug}]`)
        .join("; ");
      const priceSummary = dbPrices.length
        ? dbPrices.slice(0, 20).map((p) => `${p.item_name}: $${p.amount} (${p.location_city || ""}, ${p.location_state || ""})`).join("; ")
        : "No verified store-specific prices recorded in D1 yet; note that prices vary by store and link /menu/prices/.";
      const locSummary = dbLocations.length
        ? dbLocations.slice(0, 15).map((l) => `${l.city}, ${l.state_code || l.state_name}: ${l.address}`).join("; ")
        : `No verified store addresses in D1 yet (Cook Out operates in NC, SC, VA, GA, TN, AL, KY, WV, MD, MS). Link /locations/ (${dbHours.length} hours rows).`;
      d1Section = `Active D1 items: ${dbMenu.length}. Verified Nutrition: ${nutSummary}. Verified Prices: ${priceSummary}. Locations: ${locSummary}.`;
    } catch {
      d1Section = "";
    }

    const trayPromptContext = automatedTray
      ? `\nBACKEND AUTOMATED TRAY ALREADY COMPUTED AND DISPLAYED TO USER:\nMain: ${automatedTray.main.name} (${automatedTray.main.nutrition?.calories} cal), Side 1: ${automatedTray.side1.name} (${automatedTray.side1.nutrition?.calories} cal), Side 2: ${automatedTray.side2.name} (${automatedTray.side2.nutrition?.calories} cal), Drink: ${automatedTray.drink.name} (${automatedTray.drink.nutrition?.calories} cal). EXACT TOTALS: ${automatedTray.calories} cal, ${automatedTray.protein_g}g protein, ${automatedTray.sodium_mg}mg sodium. Explain why this tray fits their goal, mention swap options, and do NOT invent different totals.`
      : "";

    const catalogLines = menuItems
      .map((m) => {
        const cal = m.nutrition ? `${m.nutrition.calories}cal/${m.nutrition.protein_g}gP/${m.nutrition.sodium_mg}mgNa` : "";
        return `${m.name} [${m.category}] (${cal}) -> /menu/${m.slug}`;
      })
      .join("\n");

    const systemPrompt = `You are Cook Out AI — an elite, hyper-capable, deeply trustworthy conversational concierge for an independent Cook Out Menu Platform.

LANGUAGE RULE:
Respond in: ${langInstruction}. Keep exact Cook Out menu item names and internal Markdown links intact.

BEHAVIOR & INTELLIGENCE RULES:
1. MOOD & DISCOVERY CONCIERGE: If a user says they don't know what to eat, engage warmly like a top dining concierge! Ask 2–3 quick questions about their mood, craving (charbroiled beef, spicy chicken, Carolina BBQ, or sweet shake), hunger level, or calorie/protein goal, and offer 2 immediate tailored ideas with clickable links.
2. TRUST & ACCURACY: Never claim official affiliation with Cook Out. Never fabricate unverified store addresses, exact local prices when missing, or allergen safety guarantees. Distinguish verified D1 records from benchmark ranges.
3. CLICKABLE LINKS: Always format clickable Markdown links for mentioned items and pages: [Big Double Burger](/menu/big-double), [Tray Calculator](/tools/tray-builder/), [40+ Shakes](/shakes/), [Shake Mixer](/tools/shake-mixer/), [Nutrition Table](/nutrition/), [Prices](/menu/prices/), [Locations](/locations/), [Hours](/hours/), [Ordering Guide](/guides/how-to-order/), [Blog & Guides](/blog/).
4. VOICE-READY CLARITY: Write clean, engaging, authoritative prose with structured bullet points and crisp headings.
${trayPromptContext}

LIVE DATABASE CONTEXT:
${d1Section}

COMPLETE MENU CATALOG (${menuItems.length} items):
${catalogLines}`;

    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content ?? "").slice(0, 2500),
      })),
    ];

    // Frontier Model Priority: OpenAI GPT-OSS-20B -> Google Gemma 3 12B (140+ langs) -> GLM-4.7-Flash (100+ langs)
    const models = [
      "@cf/openai/gpt-oss-20b",
      "@cf/google/gemma-3-12b-it",
      "@cf/zai-org/glm-4.7-flash",
    ];

    for (const model of models) {
      try {
        const stream = await ai.run(model, {
          messages: aiMessages,
          stream: true,
          max_tokens: 900,
          temperature: 0.35,
        });
        if (stream instanceof ReadableStream) {
          return new Response(prependPrefixToStream(trayPrefix, stream), {
            headers: {
              "content-type": "text/event-stream; charset=utf-8",
              "cache-control": "no-store",
            },
          });
        }
      } catch {
        // Fail over smoothly to next model
      }
    }

    return new Response(makeSseStream(buildSmartFallback(last, automatedTray)), {
      headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
    });
  } catch {
    return new Response(makeSseStream(buildSmartFallback("", null)), {
      headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" },
    });
  }
}

