/**
 * Central registry of EduSelf backend API endpoints (Supabase Edge Functions)
 * and frontend application routes.
 */

const SUPABASE_BASE_URL = (
  import.meta.env.VITE_SUPABASE_URL || "https://zdvtboghtdcgpsovivna.supabase.co"
).replace(/\/$/, "");

export const FUNCTIONS_BASE_URL = `${SUPABASE_BASE_URL}/functions/v1`;

export const API_LINKS = {
  /** Generate adaptive / SAT / DTM / CEFR / IELTS / Milliy questions (with question_bank cache) */
  generateQuestions: `${FUNCTIONS_BASE_URL}/generate-questions`,
  /** Streaming AI Tutor chat endpoint (SSE) */
  aiTutor: `${FUNCTIONS_BASE_URL}/ai-tutor`,
  /** Analyze text or generate presentation slides */
  analyzeText: `${FUNCTIONS_BASE_URL}/analyze-text`,
  /** Fuzzy AI grading for open-ended / writing / speaking answers */
  checkAnswer: `${FUNCTIONS_BASE_URL}/check-answer`,
  /** Generate curriculum modules and topics for a subject */
  generateCurriculum: `${FUNCTIONS_BASE_URL}/generate-curriculum`,
  /** Build Click.uz checkout redirect URL for Pro subscription */
  clickCheckout: `${FUNCTIONS_BASE_URL}/click-checkout`,
  /** Click.uz Prepare/Complete webhook callback */
  clickWebhook: `${FUNCTIONS_BASE_URL}/click-webhook`,
  /** Telegram Login Widget HMAC-SHA256 verification & Supabase session */
  telegramAuth: `${FUNCTIONS_BASE_URL}/telegram-auth`,
} as const;

export const APP_ROUTES = {
  home: "/",
  auth: "/auth",
  profile: "/profile",
  practice: "/practice",
  practiceSatRw: "/practice?section=rw",
  practiceSatMath: "/practice?section=math",
  test: "/test",
  customTopic: "/custom-topic",
  aiTutor: "/ai-tutor",
  games: "/games",
  leaderboard: "/leaderboard",
  friends: "/friends",
  battles: "/battles",
  universities: "/universities",
  mock: "/mock",
  mockSatRw: "/mock/sat/rw",
  mockSatMath: "/mock/sat/math",
  mockSatFull: "/mock/sat/full",
  mockDtm: (subject: string) => `/mock/dtm/${subject}`,
  mockMilliy: (subject: string) => `/mock/milliy/${subject}`,
  mockCefr: (level: string) => `/mock/cefr/${level}`,
  mockIelts: (module: string) => `/mock/ielts/${module}`,
  marketplace: "/marketplace",
  wallet: "/wallet",
  pro: "/pro",
  docs: "/docs",
  apiDocs: "/api/docs",
} as const;
