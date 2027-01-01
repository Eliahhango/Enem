import { NextRequest, NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import { writeEnemDb } from "@/lib/store";
import {
  MarketplaceCategory,
  MarketplaceCurrency,
  EnemListing,
  EnemStudioProject,
  ResearchNote,
  SocialPost,
  SocialPostKind,
  StudioCategory,
  StudioStatus,
} from "@/lib/types";

export interface ProposedAction {
  type:
    | "create_studio_project"
    | "save_research_note"
    | "create_social_post"
    | "create_marketplace_listing";
  label: string;
  payload: Record<string, unknown>;
}

const VALID_STUDIO_CATEGORIES: StudioCategory[] = [
  "Live Streaming",
  "Movies",
  "Sports",
  "Kids",
];

const VALID_MKT_CATEGORIES: MarketplaceCategory[] = [
  "Agriculture",
  "Digital",
  "Education",
  "Creative services",
  "Technology",
  "Other",
];

const VALID_CURRENCIES: MarketplaceCurrency[] = ["USD", "EUR", "TZS", "KES"];

function fallbackDraft(
  target: string,
  input: Record<string, unknown>
): Record<string, unknown> {
  const title = String(input.title || "Untitled").trim();
  if (target === "studio") {
    const category = String(input.category || "Live Streaming");
    return {
      description: `${category} production "${title}" structured for multi-device playback, clean broadcast cues, and scheduled delivery.`,
      durationOrSchedule:
        category === "Live Streaming" ? "Live · 60 min" : "45m · HD Master",
    };
  }
  if (target === "social") {
    const kind = input.kind === "reel" ? "reel" : "post";
    return {
      caption:
        kind === "reel"
          ? `Behind the scenes: ${title || "new drop"} — built inside ENEM.`
          : `New update: ${title || "sharing our latest milestone with the community"}.`,
    };
  }
  if (target === "marketplace") {
    const cat = String(input.category || "Technology");
    return {
      tagline: `Production-ready ${cat.toLowerCase()} solution built for modern teams.`,
      description: `${title} delivers structured templates, ready-to-use workflows, and clean documentation priced in USD.`,
      specs: ["Instant Digital Access", "USD Pricing", "Clean Documentation"],
    };
  }
  const margin = Number(input.margin || 0);
  const pct = Number(input.marginPct || 0);
  return {
    analysis: `Estimated gross margin is $${margin.toLocaleString("en-US")} (${pct.toFixed(1)}%). Focus on reducing unit production cost or increasing volume to improve net return.`,
  };
}

export async function POST(req: NextRequest) {
  try {
    const { db, user } = await getSessionContext(req);
    if (!user.signedIn) {
      return NextResponse.json(
        { error: "Please sign in to use the ENEM AI Assistant." },
        { status: 401 }
      );
    }

    const body = await req.json();

    // 1. Execute confirmed workspace action
    if (body.confirmAction) {
      const action = body.confirmAction as ProposedAction;
      const p = action.payload || {};

      if (action.type === "create_studio_project") {
        const title = String(p.title || "").trim();
        if (!title) {
          return NextResponse.json(
            { error: "Production title is required." },
            { status: 400 }
          );
        }
        const category: StudioCategory = VALID_STUDIO_CATEGORIES.includes(
          p.category as StudioCategory
        )
          ? (p.category as StudioCategory)
          : "Live Streaming";
        const project: EnemStudioProject = {
          id: `proj_${Date.now()}`,
          userId: user.id,
          title: title.slice(0, 120),
          description: String(p.description || "").trim().slice(0, 3000),
          category,
          status: "Planning" as StudioStatus,
          durationOrSchedule:
            String(p.durationOrSchedule || "").trim().slice(0, 60) ||
            "Scheduled",
          createdAt: new Date().toISOString(),
        };
        db.projects.unshift(project);
        writeEnemDb(db);
        return NextResponse.json({
          executed: true,
          message: `Created studio production "${project.title}" in ${project.category}.`,
        });
      }

      if (action.type === "save_research_note") {
        const text = String(p.text || "").trim();
        if (!text) {
          return NextResponse.json(
            { error: "Note text is required." },
            { status: 400 }
          );
        }
        const note: ResearchNote = {
          id: `note_${Date.now()}`,
          userId: user.id,
          text,
          createdAt: new Date().toISOString(),
        };
        db.researchNotes.unshift(note);
        writeEnemDb(db);
        return NextResponse.json({
          executed: true,
          message: "Saved research note to Intelligence.",
        });
      }

      if (action.type === "create_social_post") {
        const caption = String(p.caption || "").trim();
        if (!caption) {
          return NextResponse.json(
            { error: "Caption is required." },
            { status: 400 }
          );
        }
        const kind: SocialPostKind = p.kind === "reel" ? "reel" : "post";
        const post: SocialPost = {
          id: `${kind}_${Date.now()}`,
          author: user.displayName,
          authorHandle: `@${
            user.handle ||
            user.email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase()
          }`,
          kind,
          caption: caption.slice(0, 2000),
          attachment: null,
          likes: 0,
          comments: [],
          createdAt: new Date().toISOString(),
        };
        db.posts.unshift(post);
        writeEnemDb(db);
        return NextResponse.json({
          executed: true,
          message: `Published ${kind} to Social.`,
        });
      }

      if (action.type === "create_marketplace_listing") {
        const title = String(p.title || "").trim();
        const price = Number(p.price) || 0;
        if (!title || price < 0) {
          return NextResponse.json(
            { error: "Valid listing title and price are required." },
            { status: 400 }
          );
        }
        const listing: EnemListing = {
          id: `mkt_${Date.now()}`,
          title: title.slice(0, 120),
          tagline: String(p.tagline || "").trim().slice(0, 120),
          description: String(p.description || "").trim().slice(0, 3000),
          price,
          currency: VALID_CURRENCIES.includes(p.currency as MarketplaceCurrency)
            ? (p.currency as MarketplaceCurrency)
            : "USD",
          category: VALID_MKT_CATEGORIES.includes(
            p.category as MarketplaceCategory
          )
            ? (p.category as MarketplaceCategory)
            : "Technology",
          specs: Array.isArray(p.specs)
            ? p.specs.map((s) => String(s)).slice(0, 6)
            : [],
          featured: false,
          active: true,
          createdAt: new Date().toISOString(),
        };
        db.listings.unshift(listing);
        writeEnemDb(db);
        return NextResponse.json({
          executed: true,
          message: `Published "${listing.title}" ($${listing.price} ${listing.currency}) to Store.`,
        });
      }

      return NextResponse.json(
        { error: "Unknown workspace action." },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    const model =
      process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini";

    // 2. Inline draft mode (for Studios, Social, Marketplace, Intelligence helpers)
    if (body.mode === "draft") {
      const target = String(body.target || "");
      const input = (body.input || {}) as Record<string, unknown>;

      if (!apiKey) {
        return NextResponse.json({
          provider: "local-fallback",
          draft: fallbackDraft(target, input),
        });
      }

      const draftPrompt =
        target === "studio"
          ? `Generate JSON with keys "description" (1-2 crisp sentences) and "durationOrSchedule" (short label like "Live · 60 min" or "1h 30m · 4K") for a ${input.category} studio production titled "${input.title}".`
          : target === "social"
          ? `Generate JSON with key "caption" (engaging, concise 1-2 sentences, no hashtags spam) for a ${input.kind === "reel" ? "short-form Reel" : "Social Feed post"} about: "${input.seed || "new creator update"}".`
          : target === "marketplace"
          ? `Generate JSON with keys "tagline" (max 10 words), "description" (2 concise sentences), and "specs" (array of 3 short 2-3 word highlights) for a USD Store listing titled "${input.title}" in category "${input.category}".`
          : `Analyze these USD gross margin numbers: yield ${input.yieldKg} kg, price $${input.price}/kg, cost $${input.cost}, area ${input.area} acres, margin $${input.margin} (${input.marginPct}%). Return JSON with key "analysis" (2-3 crisp actionable sentences).`;

      const orRes = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
            "HTTP-Referer": req.nextUrl.origin,
            "X-Title": "ENEM",
          },
          body: JSON.stringify({
            model,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You are the ENEM Workspace AI. Always return valid JSON only.",
              },
              { role: "user", content: draftPrompt },
            ],
          }),
        }
      );

      if (!orRes.ok) {
        return NextResponse.json({
          provider: "local-fallback",
          draft: fallbackDraft(target, input),
        });
      }

      const orData = await orRes.json();
      const rawContent = orData?.choices?.[0]?.message?.content || "{}";
      try {
        const parsed = JSON.parse(rawContent);
        return NextResponse.json({ provider: "openrouter", draft: parsed });
      } catch {
        return NextResponse.json({
          provider: "local-fallback",
          draft: fallbackDraft(target, input),
        });
      }
    }

    // 3. Conversational Copilot mode
    const userMessage = String(body.message || "").trim();
    if (!userMessage) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const userProjects = db.projects.filter((p) => p.userId === user.id);
    const userNotes = db.researchNotes.filter(
      (n) => !n.userId || n.userId === user.id
    );
    const activeListings = db.listings.filter((l) => l.active);

    const workspaceSummary = {
      user: { displayName: user.displayName, email: user.email, role: user.role },
      currentRoute: body.pathname || "/intelligence",
      defaultCurrency: "USD",
      studiosCount: userProjects.length,
      studiosSample: userProjects.slice(0, 6).map((p) => ({
        title: p.title,
        category: p.category,
        status: p.status,
      })),
      notesCount: userNotes.length,
      notesSample: userNotes.slice(0, 5).map((n) => n.text),
      socialChatsCount: db.chats.length,
      socialPostsCount: db.posts.length,
      storeListingsCount: activeListings.length,
      storeSample: activeListings.slice(0, 6).map((l) => ({
        title: l.title,
        price: l.price,
        currency: l.currency,
        category: l.category,
      })),
    };

    if (!apiKey) {
      return NextResponse.json({
        provider: "local-fallback",
        reply: `Local Assistant Mode (set OPENROUTER_API_KEY in Vercel for full AI). You have ${userProjects.length} studio productions, ${userNotes.length} research notes, ${db.chats.length} social chats, ${db.posts.length} feed posts/reels, and ${activeListings.length} USD store listings.`,
        proposedAction: null,
      });
    }

    const history = Array.isArray(body.history)
      ? body.history.slice(-8).map((m: { role: string; content: string }) => ({
          role: m.role === "assistant" ? "assistant" : "user",
          content: String(m.content || ""),
        }))
      : [];

    const systemPrompt = `You are the ENEM Workspace AI Assistant.
ENEM has 4 core modules: Intelligence (playbooks, USD margin calculator, research notes), Studios (Netflix-style catalog with Live Streaming, Movies, Sports, Kids), Social (Telegram-style Chats & Channels + Feed & Posts + Reels), and Store/Marketplace (USD default).

Current workspace state:
${JSON.stringify(workspaceSummary)}

Respond in valid JSON with:
{
  "reply": "concise helpful answer grounded in the user's actual workspace",
  "proposedAction": null OR {
    "type": "create_studio_project" | "save_research_note" | "create_social_post" | "create_marketplace_listing",
    "label": "short button label e.g. Create Live Stream",
    "payload": { ...fields matching the action }
  }
}
Only include proposedAction when the user asks to create, draft, save, or publish something.`;

    const orRes = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": req.nextUrl.origin,
          "X-Title": "ENEM",
        },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            ...history,
            { role: "user", content: userMessage },
          ],
        }),
      }
    );

    if (!orRes.ok) {
      const errText = await orRes.text();
      return NextResponse.json(
        { error: `OpenRouter error (${orRes.status}): ${errText.slice(0, 140)}` },
        { status: 502 }
      );
    }

    const orData = await orRes.json();
    const content = orData?.choices?.[0]?.message?.content || "{}";
    let parsed: { reply?: string; proposedAction?: ProposedAction | null } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { reply: content, proposedAction: null };
    }

    return NextResponse.json({
      provider: "openrouter",
      reply: parsed.reply || "Done.",
      proposedAction: parsed.proposedAction || null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Assistant request failed.",
      },
      { status: 500 }
    );
  }
}
