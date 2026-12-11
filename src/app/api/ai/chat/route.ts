import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getDatabase } from "@/lib/db";
import { menuItems, type MenuItem } from "@/lib/menu";
import { getAiLanguageName } from "@/lib/ai-languages";
import { clientKey, consumeRateLimit, tooManyRequests } from "@/lib/rate-limit";
import { listLocationHours, listLocations, listNutrition, listVerifiedPrices } from "@/lib/repository";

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

function selectRelevantCatalog(query: string): string {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const scored = menuItems.map((item) => {
    const text = `${item.name} ${item.category} ${item.description}`.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (text.includes(t)) score += 2;
    }
    if (item.tray_eligible) score += 0.5;
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 22).map(({ item }) => {
    const cal = item.nutrition ? `${item.nutrition.calories}cal/${item.nutrition.protein_g}gP/${item.nutrition.sodium_mg}mgNa` : "";
    return `${item.name} [${item.category}] (${cal}) -> /menu/${item.slug}`;
  });

  return top.join("\n");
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
    return `${prefix}Here is your automated Cook Out Tray built from our verified menu catalog:\n• **Main:** [${tray.main.name}](/menu/${tray.main.slug})\n• **Side 1:** [${tray.side1.name}](/menu/${tray.side1.slug})\n• **Side 2:** [${tray.side2.name}](/menu/${tray.side2.slug})\n• **Drink:** [${tray.drink.name}](/menu/${tray.drink.slug})\n\n**Totals:** **${tray.calories} calories**, **${tray.protein_g}g protein**, and **${tray.sodium_mg}mg sodium**. Want me to swap any item or tailor it for lower sodium or higher protein?`;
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
    return `### Let's Find Your Perfect Cook Out Order!\n\nTell me how you're feeling right now:\n1. **Craving:** Charbroiled beef burger, crispy/grilled chicken, Carolina BBQ, or a thick milkshake?\n2. **Appetite:** Light snack or a full **Cook Out Tray** (1 Main + 2 Sides + Drink)?\n3. **Goal:** Comfort cheat meal, spicy kick, or high-protein under 1,000 calories?\n\nReply with your mood and I will build the ideal recommendation for you!`;
  }

  return `Hello! I am **Cook Out AI Assistant**. Ask me about any of our **140 menu items**, **40+ milkshakes**, calories, prices, or let me **build a Cook Out Tray** for you!\n\n• [Browse Full Menu](/menu/)\n• [Open Tray Calculator](/tools/tray-builder/)\n• [Explore 40+ Shakes](/shakes/)`;
}

export async function GET() {
  return jsonResponse({ ok: true, service: "cook-out-ai-assistant", streaming: true });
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
      // Fail open locally
    }

    const body = (await request.json().catch(() => ({}))) as {
      messages?: Message[];
      language?: string;
    };
    const messages = Array.isArray(body.messages) ? body.messages.slice(-8) : [];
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

    // Only query extra D1 tables if user specifically asks about prices/locations/hours/nutrition (keeps latency near zero!)
    const ql = last.toLowerCase();
    let d1Section = "";
    try {
      if (ql.includes("price") || ql.includes("cost") || ql.includes("location") || ql.includes("hour") || ql.includes("open") || ql.includes("close")) {
        const [dbPrices, dbLocations, dbHours] = await Promise.all([
          listVerifiedPrices(env),
          listLocations(env),
          listLocationHours(env),
        ]);
        const priceSummary = dbPrices.length
          ? dbPrices.slice(0, 12).map((p) => `${p.item_name}: $${p.amount} (${p.location_city || ""})`).join("; ")
          : "No verified store-specific prices in D1 yet; prices vary by store, link /menu/prices/.";
        const locSummary = dbLocations.length
          ? dbLocations.slice(0, 10).map((l) => `${l.city}, ${l.state_code || l.state_name}`).join("; ")
          : `Cook Out operates in NC, SC, VA, GA, TN, AL, KY, WV, MD, MS (${dbHours.length} hours rows). Link /locations/ and /hours/.`;
        d1Section = `Verified Prices: ${priceSummary} Locations: ${locSummary}`;
      } else if (ql.includes("calor") || ql.includes("protein") || ql.includes("sodium") || ql.includes("nutrition")) {
        const dbNutrition = await listNutrition(env);
        d1Section = "Verified D1 Nutrition sample: " + dbNutrition.slice(0, 12).map((n) => `${n.name} (${n.calories}cal, ${n.protein_g}gP)`).join("; ");
      }
    } catch {
      d1Section = "";
    }

    const trayPromptContext = automatedTray
      ? `\nVERIFIED TRAY ALREADY SHOWN TO USER:\nMain: ${automatedTray.main.name}, Side 1: ${automatedTray.side1.name}, Side 2: ${automatedTray.side2.name}, Drink: ${automatedTray.drink.name}. Totals: ${automatedTray.calories} cal, ${automatedTray.protein_g}g protein, ${automatedTray.sodium_mg}mg sodium. Explain why this tray fits their goal cleanly and suggest swap options.`
      : "";

    const relevantItems = selectRelevantCatalog(last);

    const systemPrompt = `You are Cook Out AI Assistant — a fast, authoritative, friendly concierge for an independent Cook Out Menu Platform.

LANGUAGE: Respond fluently in ${langInstruction}. Keep item names and Markdown links accurate.

RULES:
1. Be fast, direct, helpful, and conversational. Give the answer first, then options and clickable links.
2. If user is unsure what to eat, act like a warm dining concierge: ask 2 quick mood/craving questions and give 2 tailored ideas with links.
3. Always use clickable Markdown links: [Big Double Burger](/menu/big-double), [Tray Calculator](/tools/tray-builder/), [40+ Shakes](/shakes/), [Nutrition](/nutrition/), [Prices](/menu/prices/), [Locations](/locations/), [Hours](/hours/), [Blog](/blog/).
4. Never claim official Cook Out affiliation or invent unverified store addresses/allergen guarantees.
${trayPromptContext}
${d1Section}

RELEVANT MENU ITEMS:
${relevantItems}`;

    const aiMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: String(m.content ?? "").slice(0, 2500),
      })),
    ];

    // Fast Frontier Models FIRST (zero hidden reasoning delay = 1-3s streaming!)
    const models = [
      "@cf/zai-org/glm-4.7-flash",
      "@cf/google/gemma-3-12b-it",
      "@cf/meta/llama-3.1-8b-instruct-fast",
    ];

    for (const model of models) {
      try {
        const stream = await ai.run(model, {
          messages: aiMessages,
          stream: true,
          max_tokens: 550,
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
        // Fail over fast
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
