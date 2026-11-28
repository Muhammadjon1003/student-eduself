# EduSelf API & Routes Documentation

Base URL for all backend Edge Functions:

```text
https://zdvtboghtdcgpsovivna.supabase.co/functions/v1
```

Central TypeScript constants are exported from [`src/lib/api.ts`](./src/lib/api.ts) (`API_LINKS` and `APP_ROUTES`).

---

## Authentication

All authenticated endpoints require both headers (automatically attached by `supabase.functions.invoke(...)`):

```http
Authorization: Bearer <USER_ACCESS_TOKEN>
apikey: <VITE_SUPABASE_PUBLISHABLE_KEY>
Content-Type: application/json
```

`click-webhook` and `telegram-auth` are public endpoints (`verify_jwt = false`) and validate requests via their own cryptographic signatures.

---

## Edge Function Endpoints

### 1. Generate Questions
- **URL:** `POST /functions/v1/generate-questions`
- **Link constant:** `API_LINKS.generateQuestions`
- **Auth:** Required (`Bearer <user_jwt>`)
- **Description:** Generates quiz/mock questions via Claude (`ANTHROPIC_API_KEY`) and caches/reuses questions in `public.question_bank`.

**Request Body:**
```json
{
  "subject": "SAT Math",
  "topic": "Algebra",
  "difficulty": 4,
  "count": 20,
  "mcq_only": true,
  "skip_explanations": true,
  "include_boss": false,
  "style": "sat-math",
  "language": "en",
  "source_text": "optional raw study text (max 12000 chars)",
  "force_fresh": false
}
```
- `style`: `"dtm"` | `"milliy"` | `"cefr-reading"` | `"cefr-listening"` | `"ielts-reading"` | `"ielts-listening"` | `"sat-math"` | `"sat-rw"` | `"sat-full"`
- `language`: `"uz"` | `"ru"` | `"en"`
- `count`: `1..80` (for larger mocks like 98-question Full SAT, `MockRunner` batches in chunks of 20).

**Response (`200 OK`):**
```json
{
  "questions": [
    {
      "id": "ai-1795...",
      "type": "mcq",
      "question_text": "...",
      "options": ["A", "B", "C", "D"],
      "correct_index": 1,
      "correct_answer": "1",
      "explanation": "...",
      "difficulty": 4,
      "is_boss": false,
      "time_limit": 20
    }
  ],
  "difficulty": 4,
  "cached": false
}
```

---

### 2. AI Tutor (Streaming)
- **URL:** `POST /functions/v1/ai-tutor`
- **Link constant:** `API_LINKS.aiTutor`
- **Auth:** Required (`Bearer <user_jwt>`)
- **Description:** Streams Markdown tutoring replies as OpenAI-compatible Server-Sent Events (`text/event-stream`).

**Request Body:**
```json
{
  "messages": [
    { "role": "user", "content": "Explain quadratic equations simply" }
  ],
  "language": "uz"
}
```

**Response (`200 OK`):** `text/event-stream` (`data: {"choices":[{"delta":{"content":"..."}}]}` ending with `data: [DONE]`).

---

### 3. Analyze Text / Generate Slides
- **URL:** `POST /functions/v1/analyze-text`
- **Link constant:** `API_LINKS.analyzeText`
- **Auth:** Required (`Bearer <user_jwt>`)
- **Description:** Extracts structured summary/key points/definitions or generates slide decks from uploaded study text (min `50` chars, max `20000` chars).

**Request Body:**
```json
{
  "text": "Full study text...",
  "mode": "analyze",
  "language": "uz"
}
```
- `mode`: `"analyze"` | `"slides"`

---

### 4. Check Answer (Fuzzy Grading)
- **URL:** `POST /functions/v1/check-answer`
- **Link constant:** `API_LINKS.checkAnswer`
- **Auth:** Required (`Bearer <user_jwt>`)
- **Description:** Grades `type_answer`, IELTS/CEFR Writing, and Speaking responses. Uses fast exact/normalized matching before falling back to Claude.

**Request Body:**
```json
{
  "question": "What is the capital of Uzbekistan?",
  "user_answer": "toshkent",
  "accepted_answers": ["Tashkent", "Toshkent"],
  "language": "uz"
}
```

**Response (`200 OK`):**
```json
{
  "correct": true,
  "score": 1,
  "feedback": "To'g'ri!"
}
```

---

### 5. Generate Curriculum
- **URL:** `POST /functions/v1/generate-curriculum`
- **Link constant:** `API_LINKS.generateCurriculum`
- **Auth:** Required
- **Description:** Generates chapters and topics for a subject in `chapters` / `topics` tables (idempotent unless `force: true`).

**Request Body:**
```json
{
  "subjectId": "<uuid>",
  "subjectName": "Matematika",
  "level": 1,
  "force": false
}
```

---

### 6. Click.uz Checkout
- **URL:** `POST /functions/v1/click-checkout`
- **Link constant:** `API_LINKS.clickCheckout`
- **Auth:** Required (`Bearer <user_jwt>`)
- **Description:** Builds a signed `my.click.uz` payment redirect URL server-side using `CLICK_MERCHANT_ID` and `CLICK_SERVICE_ID`.

**Request Body:**
```json
{
  "months": 1,
  "amount": 49000,
  "return_url": "https://your-domain.com/pro"
}
```

**Response (`200 OK`):**
```json
{
  "url": "https://my.click.uz/services/pay?..."
}
```

---

### 7. Click.uz Webhook
- **URL:** `POST /functions/v1/click-webhook`
- **Link constant:** `API_LINKS.clickWebhook`
- **Auth:** Public (`verify_jwt = false`, verified via Click.uz `CLICK_SECRET_KEY` signature)
- **Description:** Handles Click.uz `Prepare` (`action=0`) and `Complete` (`action=1`) callbacks to activate Pro subscriptions.

---

### 8. Telegram Login Auth
- **URL:** `POST /functions/v1/telegram-auth`
- **Link constant:** `API_LINKS.telegramAuth`
- **Auth:** Public (`verify_jwt = false`, verified via HMAC-SHA256 using `TELEGRAM_BOT_TOKEN`)
- **Description:** Validates Telegram Login Widget payload, finds/creates the user in Supabase Auth, and returns a live Supabase session.

**Request Body:**
```json
{
  "tgData": {
    "id": "123456789",
    "first_name": "Ali",
    "username": "ali_dev",
    "auth_date": "1795000000",
    "hash": "..."
  }
}
```

---

## Frontend Application Routes (`APP_ROUTES`)

| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/` | `Index` | Main dashboard & SAT Skill Path |
| `/practice` | `Practice` | Dedicated SAT Practice Hub (`?section=rw\|math&topic=...`) |
| `/mock` | `MockExams` | Mock exams hub (SAT, DTM, Milliy, CEFR, IELTS) |
| `/mock/sat/:section` | `MockSat` | SAT Mock runner (`rw`, `math`, `full`) |
| `/mock/dtm/:subject` | `MockDtm` | DTM Mock runner |
| `/mock/milliy/:subject` | `MockMilliy` | Milliy Sertifikat Mock runner |
| `/mock/cefr/:level` | `MockCefr` | CEFR Mock (`A2`, `B1`, `B2`, `C1`) |
| `/mock/ielts/:module` | `MockIelts` | IELTS Mock (`reading`, `listening`, `writing`, `speaking`) |
| `/test` | `TestPage` | Interactive practice runner (`?subject=...&topic=...` or `?custom=...`) |
| `/ai-tutor` | `AiTutorGate` | Personal AI Tutor chat |
| `/games` | `Games` | Mini-games hub |
| `/leaderboard` | `Leaderboard` | Global XP leaderboard |
| `/universities` | `Universities` | University directory |
| `/profile` | `Profile` | User profile & settings |
