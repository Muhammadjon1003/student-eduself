import { useState } from "react";
import { API_LINKS, APP_ROUTES, FUNCTIONS_BASE_URL } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  KeyRound,
  Lock,
  Search,
  Server,
  Terminal,
  Unlock,
} from "lucide-react";

interface EndpointDoc {
  id: string;
  method: "POST";
  path: string;
  url: string;
  title: string;
  auth: "JWT" | "Public";
  authNote: string;
  description: string;
  requestBody?: string;
  responseBody?: string;
  notes?: string[];
}

const ENDPOINTS: EndpointDoc[] = [
  {
    id: "generate-questions",
    method: "POST",
    path: "/generate-questions",
    url: API_LINKS.generateQuestions,
    title: "Generate Questions",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Generates adaptive, SAT, DTM, Milliy, CEFR, or IELTS questions via Claude and caches/reuses them in public.question_bank.",
    requestBody: JSON.stringify(
      {
        subject: "SAT Math",
        topic: "Algebra",
        difficulty: 4,
        count: 20,
        mcq_only: true,
        skip_explanations: true,
        include_boss: false,
        style: "sat-math",
        language: "en",
        source_text: "optional raw study text (max 12000 chars)",
        force_fresh: false,
      },
      null,
      2
    ),
    responseBody: JSON.stringify(
      {
        questions: [
          {
            id: "ai-1795...",
            type: "mcq",
            question_text: "...",
            options: ["A", "B", "C", "D"],
            correct_index: 1,
            correct_answer: "1",
            explanation: "...",
            difficulty: 4,
            is_boss: false,
            time_limit: 20,
          },
        ],
        difficulty: 4,
        cached: false,
      },
      null,
      2
    ),
    notes: [
      'style: "dtm" | "milliy" | "cefr-reading" | "cefr-listening" | "ielts-reading" | "ielts-listening" | "sat-math" | "sat-rw" | "sat-full"',
      'language: "uz" | "ru" | "en"',
      "count: 1..80",
    ],
  },
  {
    id: "ai-tutor",
    method: "POST",
    path: "/ai-tutor",
    url: API_LINKS.aiTutor,
    title: "AI Tutor (Streaming SSE)",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Streams Markdown tutoring replies as OpenAI-compatible Server-Sent Events (text/event-stream).",
    requestBody: JSON.stringify(
      {
        messages: [
          { role: "user", content: "Explain quadratic equations simply" },
        ],
        language: "uz",
      },
      null,
      2
    ),
    responseBody: `data: {"choices":[{"delta":{"content":"..."}}]}\n\ndata: [DONE]`,
  },
  {
    id: "analyze-text",
    method: "POST",
    path: "/analyze-text",
    url: API_LINKS.analyzeText,
    title: "Analyze Text / Generate Slides",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Extracts structured summary, key points, and definitions or generates slide decks from uploaded study text (50–20000 chars).",
    requestBody: JSON.stringify(
      {
        text: "Full study text...",
        mode: "analyze",
        language: "uz",
      },
      null,
      2
    ),
    notes: ['mode: "analyze" | "slides"'],
  },
  {
    id: "check-answer",
    method: "POST",
    path: "/check-answer",
    url: API_LINKS.checkAnswer,
    title: "Check Answer (Fuzzy Grading)",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Grades type_answer, IELTS/CEFR Writing, and Speaking responses. Uses fast normalized matching before falling back to Claude.",
    requestBody: JSON.stringify(
      {
        question: "What is the capital of Uzbekistan?",
        user_answer: "toshkent",
        accepted_answers: ["Tashkent", "Toshkent"],
        language: "uz",
      },
      null,
      2
    ),
    responseBody: JSON.stringify(
      {
        correct: true,
        score: 1,
        feedback: "To'g'ri!",
      },
      null,
      2
    ),
  },
  {
    id: "generate-curriculum",
    method: "POST",
    path: "/generate-curriculum",
    url: API_LINKS.generateCurriculum,
    title: "Generate Curriculum",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Generates chapters and topics for a subject in chapters/topics tables (idempotent unless force: true).",
    requestBody: JSON.stringify(
      {
        subjectId: "<uuid>",
        subjectName: "Matematika",
        level: 1,
        force: false,
      },
      null,
      2
    ),
  },
  {
    id: "click-checkout",
    method: "POST",
    path: "/click-checkout",
    url: API_LINKS.clickCheckout,
    title: "Click.uz Checkout",
    auth: "JWT",
    authNote: "Bearer <USER_ACCESS_TOKEN>",
    description:
      "Builds a signed my.click.uz payment redirect URL server-side using CLICK_MERCHANT_ID and CLICK_SERVICE_ID.",
    requestBody: JSON.stringify(
      {
        months: 1,
        amount: 49000,
        return_url: "https://your-domain.com/pro",
      },
      null,
      2
    ),
    responseBody: JSON.stringify(
      {
        url: "https://my.click.uz/services/pay?...",
      },
      null,
      2
    ),
  },
  {
    id: "click-webhook",
    method: "POST",
    path: "/click-webhook",
    url: API_LINKS.clickWebhook,
    title: "Click.uz Webhook",
    auth: "Public",
    authNote: "Verified via CLICK_SECRET_KEY signature",
    description:
      "Handles Click.uz Prepare (action=0) and Complete (action=1) callbacks to activate Pro subscriptions.",
  },
  {
    id: "telegram-auth",
    method: "POST",
    path: "/telegram-auth",
    url: API_LINKS.telegramAuth,
    title: "Telegram Login Auth",
    auth: "Public",
    authNote: "Verified via HMAC-SHA256 (TELEGRAM_BOT_TOKEN)",
    description:
      "Validates Telegram Login Widget payload, finds or creates the user in Supabase Auth, and returns a live Supabase session.",
    requestBody: JSON.stringify(
      {
        tgData: {
          id: "123456789",
          first_name: "Ali",
          username: "ali_dev",
          auth_date: "1795000000",
          hash: "...",
        },
      },
      null,
      2
    ),
  },
];

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className="h-7 gap-1.5 text-xs"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {label}
        </>
      )}
    </Button>
  );
}

export default function ApiDocs() {
  const [query, setQuery] = useState("");
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    "generate-questions": true,
  });

  const filtered = ENDPOINTS.filter((ep) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ep.title.toLowerCase().includes(q) ||
      ep.path.toLowerCase().includes(q) ||
      ep.description.toLowerCase().includes(q)
    );
  });

  const toggle = (id: string) =>
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const buildCurl = (ep: EndpointDoc) => {
    const authHeader =
      ep.auth === "JWT"
        ? `  -H "Authorization: Bearer <USER_ACCESS_TOKEN>" \\\n  -H "apikey: <VITE_SUPABASE_PUBLISHABLE_KEY>" \\\n`
        : "";
    const body = ep.requestBody
      ? ` \\\n  -d '${ep.requestBody.replace(/\n\s*/g, " ")}'`
      : "";
    return `curl -X POST "${ep.url}" \\\n${authHeader}  -H "Content-Type: application/json"${body}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card/60 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight">
                  EduSelf API Docs
                </h1>
                <Badge variant="secondary" className="text-[11px]">
                  v1 · Supabase Edge Functions
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Public interactive reference for backend endpoints & app routes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <code className="hidden sm:inline-block text-xs bg-muted px-2.5 py-1.5 rounded-md border">
              {FUNCTIONS_BASE_URL}
            </code>
            <CopyButton text={FUNCTIONS_BASE_URL} label="Copy Base URL" />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Auth Box */}
        <section className="rounded-xl border bg-card p-5 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <KeyRound className="h-4 w-4 text-primary" />
            Authentication Headers
          </div>
          <p className="text-sm text-muted-foreground">
            Authenticated endpoints require both Supabase headers (attached
            automatically when using <code>supabase.functions.invoke(...)</code>
            ). Public webhook/auth endpoints verify their own cryptographic
            signatures.
          </p>
          <pre className="text-xs bg-muted/70 border rounded-lg p-3 overflow-x-auto">
{`Authorization: Bearer <USER_ACCESS_TOKEN>
apikey: <VITE_SUPABASE_PUBLISHABLE_KEY>
Content-Type: application/json`}
          </pre>
        </section>

        {/* Search + Endpoints */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">
              Endpoints ({filtered.length})
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter endpoints..."
                className="pl-9 h-9 text-sm"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filtered.map((ep) => {
              const isOpen = !!openIds[ep.id];
              return (
                <div
                  key={ep.id}
                  className="rounded-xl border bg-card overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggle(ep.id)}
                    className="w-full px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                      )}
                      <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-mono text-[11px] shrink-0">
                        {ep.method}
                      </Badge>
                      <code className="text-sm font-semibold truncate">
                        {ep.path}
                      </code>
                      <span className="text-sm text-muted-foreground hidden sm:inline">
                        — {ep.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ep.auth === "JWT" ? (
                        <Badge variant="outline" className="gap-1 text-xs">
                          <Lock className="h-3 w-3" />
                          JWT
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="gap-1 text-xs text-amber-600 dark:text-amber-400"
                        >
                          <Unlock className="h-3 w-3" />
                          Public
                        </Badge>
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t px-4 py-4 space-y-4 bg-muted/15">
                      <p className="text-sm text-muted-foreground">
                        {ep.description}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2">
                        <code className="text-xs break-all">{ep.url}</code>
                        <div className="flex items-center gap-2">
                          <CopyButton text={ep.url} label="Copy URL" />
                          <CopyButton text={buildCurl(ep)} label="Copy cURL" />
                        </div>
                      </div>

                      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Terminal className="h-3.5 w-3.5" />
                        <span>Auth: {ep.authNote}</span>
                      </div>

                      {ep.notes && ep.notes.length > 0 && (
                        <ul className="text-xs text-muted-foreground list-disc pl-5 space-y-1">
                          {ep.notes.map((n) => (
                            <li key={n}>
                              <code>{n}</code>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {ep.requestBody && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium">
                                Request Body
                              </span>
                              <CopyButton text={ep.requestBody} />
                            </div>
                            <pre className="text-xs bg-muted/70 border rounded-lg p-3 overflow-x-auto max-h-72">
                              {ep.requestBody}
                            </pre>
                          </div>
                        )}

                        {ep.responseBody && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium">
                                Response (200 OK)
                              </span>
                              <CopyButton text={ep.responseBody} />
                            </div>
                            <pre className="text-xs bg-muted/70 border rounded-lg p-3 overflow-x-auto max-h-72">
                              {ep.responseBody}
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Frontend Routes */}
        <section className="rounded-xl border bg-card p-5 space-y-3">
          <h2 className="text-base font-semibold">
            Frontend Application Routes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {[
              ["Home / SAT Skill Path", APP_ROUTES.home],
              ["SAT Practice Hub", APP_ROUTES.practice],
              ["Mock Exams Hub", APP_ROUTES.mock],
              ["SAT Full Mock", APP_ROUTES.mockSatFull],
              ["AI Tutor", APP_ROUTES.aiTutor],
              ["Games Hub", APP_ROUTES.games],
              ["Leaderboard", APP_ROUTES.leaderboard],
              ["Universities", APP_ROUTES.universities],
              ["Profile", APP_ROUTES.profile],
            ].map(([label, route]) => (
              <div
                key={route}
                className="flex items-center justify-between rounded-lg border bg-background px-3 py-2"
              >
                <span className="text-muted-foreground">{label}</span>
                <code className="font-semibold">{route}</code>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
