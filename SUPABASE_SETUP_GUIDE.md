# EduSelf — Supabase Setup Guide (To'liq Sozlash Qo'llanmasi)

> Loyiha: EduSelf Student Platform  
> Supabase Project ID: `xkxmmvqltmalswuauorj`

---

## MUHIM: Migration fayllarni RUN qilish tartibi

Migratsiyalarni **FAQAT shu tartibda** run qiling. Har birini muvaffaqiyatli bajarganingizni tekshiring.

### Supabase SQL Editor ochish:
1. https://supabase.com → Loyihangizni oching
2. Chap menuda: **SQL Editor** → **New query**
3. Har bir faylni paste qilib **Run** bosing

---

## 1-QADAM: Asosiy jadvallar va boshlang'ich ma'lumotlar

**Fayl:** `supabase/migrations/20260402180133_2310b2b5-6b26-477c-b19a-a77fe99debcb.sql`

Bu fayl nimalar qiladi:
- `update_updated_at_column()` trigger funksiyasi
- `app_role` enum tipi (admin, moderator, user)
- `user_roles`, `profiles`, `subjects`, `topics`, `questions` jadvallari
- `test_sessions`, `test_answers`, `universities`, `university_predictions`
- `user_streaks`, `daily_quests`, `friendships`, `battles`, `game_scores`, `notifications`
- `handle_new_user()` trigger — yangi foydalanuvchi ro'yxatdan o'tganda avtomatik profile yaratadi
- Boshlang'ich 12 ta fan (subjects) va 72 ta mavzu (topics) seed data
- 7 ta universitet seed data

✅ Tekshirish: `SELECT COUNT(*) FROM public.subjects;` — 12 qaytishi kerak

---

## 2-QADAM: Notifications policy tuzatish

**Fayl:** `supabase/migrations/20260402180157_a189dadf-6448-4a20-a3eb-83c300683fa9.sql`

Notifications jadvalidagi policy yangilanadi.

---

## 3-QADAM: Hearts, XP, Streak funksiyalari + Realtime

**Fayl:** `supabase/migrations/20260427181738_34df7580-3f49-4f7d-88d4-65e8d8c0fdb2.sql`

Bu fayl nimalar qiladi:
- `profiles` ga `last_heart_lost_at`, `total_xp` ustunlari qo'shiladi
- Battles uchun Realtime yoqiladi
- Leaderboard uchun indekslar
- `refill_hearts_with_gems()`, `regenerate_hearts()`, `lose_heart()`, `award_xp()` RPC funksiyalari

---

## 4-QADAM: Funksiya ruxsatlarini sozlash

**Fayl:** `supabase/migrations/20260427181805_e412c0b1-0041-4edf-92a7-3000c5cd0802.sql`

RPC funksiyalar faqat authenticated foydalanuvchilarga ruxsat beriladi.

---

## 5-QADAM: Referral, Pro obuna, Lesson progress

**Fayl:** `supabase/migrations/20260428070027_3a631bfc-4661-4498-b024-bbd07de69b4b.sql`

Bu fayl nimalar qiladi:
- `profiles` ga referral_code, is_pro, pro_expires_at ustunlari
- `lesson_progress` jadvali
- `pro_subscriptions` jadvali
- `apply_referral()`, `purchase_pro()`, `referral_discount()` RPC funksiyalari
- Topics va Subjects uchun kengaytirilgan seed data (barcha fanlar uchun)

---

## 6-QADAM: Xavfsizlik mustahkamlash

**Fayl:** `supabase/migrations/20260503065917_999c1ee2-c88e-41bf-8ffa-2f3a7acdd785.sql`

- Questions faqat adminlarga ko'rinadi
- user_roles jadvaliga admin-only policy
- Battles tamper protection trigger

---

## 7-QADAM: XP cap va battle invite

**Fayl:** `supabase/migrations/20260503074736_8620b1d2-bd80-4a35-ac28-86bba94c369c.sql`

- `award_xp()` — max 200 XP/call limit
- `send_battle_invite()` RPC
- Universities approval gate (`is_approved` ustuni)

---

## 8-QADAM: Realtime xavfsizlik

**Fayl:** `supabase/migrations/20260503080702_f0ecb94a-1693-419e-b621-2df75af4fec2.sql`

- `realtime.messages` jadvaliga RLS — faqat battle ishtirokchilari ko'radi

---

## 9-QADAM: Public profiles view

**Fayl:** `supabase/migrations/20260504021126_8028ba90-2b9c-4541-b91e-35398886bdc0.sql`

- Profiles faqat o'z profilini ko'radi (RLS)
- `public_profiles` view — leaderboard uchun ochiq ma'lumotlar

---

## 10-QADAM: Chapters (boblar) jadvali

**Fayl:** `supabase/migrations/20260506093258_a2616ec0-f96e-4926-9087-1384a61ef1b8.sql`

- `chapters` jadvali — subjects va topics orasida bo'lim tuzilmasi
- `topics` ga `chapter_id`, `ai_generated` ustunlari

---

## 11-QADAM: Subject placement va daily quests

**Fayl:** `supabase/migrations/20260507050119_fe637611-738a-4a50-aecf-95e2d7b12c16.sql`

- `public_profiles` view yangilanadi (is_pro qo'shiladi)

---

## 12-QADAM: Subject placements jadvali

**Fayl:** `supabase/migrations/20260507051450_147217cd-09a9-4a34-a590-f64e13332520.sql`

- `subject_placements` jadvali — foydalanuvchi fan darajasi
- `get_daily_quests()` RPC funksiyasi

---

## 13-QADAM: Coin economy — entitlements va transactions

**Fayl:** `supabase/migrations/20260604180630_4792c6b6-35d2-4260-91a9-d566b8b7197f.sql`

- Pro subscriptions direct insert bloklash
- Game scores append-only qilish

---

## 14-QADAM: Leaderboard funksiyasi

**Fayl:** `supabase/migrations/20260605102523_26d5ab33-65ea-4073-8eb9-66a9ea6689b5.sql`

- `get_leaderboard()` RPC funksiyasi

---

## 15-QADAM: Coin transactions va entitlements

**Fayl:** `supabase/migrations/20260609093222_02304753-ce9c-4afa-8cb3-5f951f3a622b.sql`

Bu fayl nimalar qiladi:
- `profiles` ga `coins_xp_milestones_claimed`, `last_weekly_bonus_at`
- `user_entitlements` jadvali (sotib olingan itemlar)
- `claim_xp_milestone_coins()`, `claim_weekly_bonus()`, `refill_hearts_with_coin()`
- `purchase_entitlement()`, `get_active_entitlements()`, `consume_entitlement()` RPC
- `award_xp()` yangilandi — milestone coinlarni avtomatik beradi

---

## 16-QADAM: Coin transactions ledger

**Fayl:** `supabase/migrations/20260611110015_0186758a-f4fb-462d-8aea-20083478c0ac.sql`

- `coin_transactions` jadvali — barcha coin operatsiyalar logi
- `log_coin_tx()` helper funksiya
- Barcha coin funksiyalar loglash bilan yangilanadi

---

## 17-QADAM: Pro — yangi narx modeli va charge_feature

**Fayl:** `supabase/migrations/20260703120840_f274356c-03ce-4e4a-9bfd-d35ce7791c41.sql`

- Barcha Pro obunalar bekor qilinadi (reset)
- `daily_pro_bonus_claimed_on` ustuni qo'shiladi
- Yangi foydalanuvchilarga 100 coin welcome bonus
- `charge_feature()` RPC — har bir funksiya uchun coin narxi
- `award_xp()` — Pro foydalanuvchilarga 2x XP va kunlik +5 coin

---

## 18-QADAM: View user details

**Fayl:** `supabase/migrations/20260708150802_cb3a487f-9f27-407d-96d3-199113270a23.sql`

- `view_user_details()` RPC — boshqa foydalanuvchi profilini coin evaziga ko'rish

---

## 19-QADAM: Pro reset (oxirgi)

**Fayl:** `supabase/migrations/20260711015232_d948d95e-b945-4f7d-9d27-f6c274e31f16.sql`

- Barcha Pro obunalar yana reset qilinadi

---

## EXPORT DATA — Ma'lumotlarni import qilish

Bu CSV fayllar mavjud foydalanuvchi ma'lumotlarini o'z ichiga oladi.  
Import qilish tartibi (barcha migrationlardan KEYIN):

### chapters import:
Supabase SQL Editor → New query:

```sql
-- supabase/exprot data/chapters-export-2026-07-22_22-17-07.csv
-- Chapters CSV faylini Supabase Table Editor → chapters → Import CSV orqali import qiling
-- Yoki quyidagi buyruq bilan:
```

**Table Editor orqali import (tavsiya etiladi):**
1. Supabase Dashboard → Table Editor
2. `chapters` jadvalini oching
3. Yuqori o'ngda **Insert** → **Import data from CSV**
4. CSV faylni yuklang, delimiter: `;` (semicolon)
5. Xuddi shunday qolgan jadvallar uchun ham

**Import tartibi (foreign key bog'liqliklar sababli):**
1. `chapters` (subject_id → subjects ga bog'liq — subjects allaqachon seed qilingan)
2. `topics` — **DIQQAT:** bu faylda ham topics bor, lekin migration seed qilgan. Agar import qilsangiz, avval eski topicslarni tozalang yoki UPSERT ishlating
3. `subject_placements` (user_id → auth.users; faqat mavjud userlar uchun ishlaydi)
4. `test_sessions` (user_id, subject_id ga bog'liq)
5. `user_entitlements` (user_id ga bog'liq)
6. `profiles` — **DIQQAT:** bu handle_new_user trigger tomonidan yaratiladi. Import faqat mavjud bo'lmagan profillar uchun

---

### ⚠️ MUHIM ESLATMALAR export data uchun:

- `profiles` CSV da `user_id` auth.users jadvalidagi UUID bo'lishi kerak. Yangi Supabase projectda bu userlar mavjud emas — shuning uchun profiles import qilishdan oldin auth userlarni ham restore qilish kerak. Bu murakkab jarayon. **Tavsiya:** yangi Supabase projectda profiles importini o'tkazib yuboring, foydalanuvchilar qayta ro'yxatdan o'tganda trigger yangi profile yaratadi.

- `subject_placements`, `test_sessions`, `user_entitlements` da ham xuddi shu muammo bor — eski user_id lar yangi projectda yo'q. Agar mavjud loyihani migrate qilayotgan bo'lsangiz (project tozalanmagan), import ishlaydi.

---

## TELEGRAM AUTH SOZLASH (Edge Function orqali)

Supabase da Telegram native provider yo'q. `telegram-auth` edge function yozilgan.

**Arxitektura:**
```
Widget → onTelegramAuth(user) callback
→ supabase.functions.invoke("telegram-auth", { tgData })
→ Edge function HMAC-SHA256 tekshiradi
→ Supabase user yaratadi (fake email: tg_ID@telegram.eduself.app)
→ access_token + refresh_token qaytaradi
→ supabase.auth.setSession() — kirish amalga oshadi
```

### 1. Telegram Bot yaratish

1. Telegramda [@BotFather](https://t.me/BotFather) ga murojaat qiling
2. `/newbot` → Bot nomi: `EduSelf Bot` → username kiriting (masalan `eduself_bot`)
3. Bot tokenini saqlang: `123456789:AABBccdd...`

### 2. Bot domenini sozlash (MUHIM)

```
BotFather → /setdomain → @sizning_bot → your-domain.netlify.app
```

### 3. TELEGRAM_BOT_TOKEN ni Supabase ga qo'shish

Supabase Dashboard → **Settings** → **Edge Functions** → **Add new secret**:
```
TELEGRAM_BOT_TOKEN = 123456789:AABBccddEEFFggHH...
```

### 4. Edge Function deploy qilish

```bash
supabase functions deploy telegram-auth --no-verify-jwt
```

### 5. Frontend env var

`.env` yoki `.env.local` faylida (bot username `@` siz):
```env
VITE_TELEGRAM_BOT_USERNAME=sizning_bot_username
```

Bot token sozlangandan keyin `Auth.tsx` widget ni avtomatik ko'rsatadi.

---

## GOOGLE AUTH SOZLASH

Google login `Auth.tsx` da tayyor va ishlaydi (`handleGoogleAuth` funksiyasi).

### 1. Google Cloud Console

1. [console.cloud.google.com](https://console.cloud.google.com) oching
2. **APIs & Services** → **Credentials**
3. **Create Credentials** → **OAuth 2.0 Client IDs**
4. Application type: **Web application**
5. Authorized redirect URIs ga qo'shing:
   ```
   https://xkxmmvqltmalswuauorj.supabase.co/auth/v1/callback
   ```
6. **Client ID** va **Client Secret** ni saqlang

### 2. Supabase Google Provider

1. Supabase Dashboard → **Authentication** → **Providers**
2. **Google** ni toping → Enable qiling
3. Client ID va Client Secret kiriting → **Save**

Google tugmasi `Auth.tsx` da ko'rinib turadi, qo'shimcha kod kerak emas.

---

## ENV VARIABLES

`.env` faylida bo'lishi kerak:

```env
VITE_SUPABASE_URL=https://xkxmmvqltmalswuauorj.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
```

Supabase Dashboard → **Settings** → **API** dan olish mumkin.

---

## ADMIN FOYDALANUVCHI YARATISH

Barcha migrationlardan keyin, o'zingizni admin qilish:

```sql
-- O'z email manzilingiz bilan auth.users dan user_id ni toping
SELECT id FROM auth.users WHERE email = 'your@email.com';

-- Topilgan UUID ni quyida ishlatib admin rol bering
INSERT INTO public.user_roles (user_id, role) 
VALUES ('your-user-uuid-here', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;
```

---

## TEKSHIRISH QUERIES

Barcha narsalar to'g'ri ishlashini tekshirish uchun:

```sql
-- Jadvallar soni
SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;

-- Subjects
SELECT name, category FROM public.subjects;

-- Topics soni fanga ko'ra
SELECT s.name, COUNT(t.id) as topic_count 
FROM public.subjects s 
LEFT JOIN public.topics t ON t.subject_id = s.id 
GROUP BY s.name ORDER BY s.name;

-- RPC funksiyalar
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' ORDER BY routine_name;
```

---

## XULOSA: Barcha qadamlar ro'yxati

| # | Fayl | Status |
|---|------|--------|
| 1 | 20260402180133_... | Asosiy jadvallar + seed |
| 2 | 20260402180157_... | Notifications fix |
| 3 | 20260427181738_... | Hearts/XP/Streak |
| 4 | 20260427181805_... | Function grants |
| 5 | 20260428070027_... | Referral/Pro/Topics |
| 6 | 20260503065917_... | Security hardening |
| 7 | 20260503074736_... | XP cap/Battle invite |
| 8 | 20260503080702_... | Realtime RLS |
| 9 | 20260504021126_... | Public profiles |
| 10 | 20260506093258_... | Chapters table |
| 11 | 20260507050119_... | Public profiles v2 |
| 12 | 20260507051450_... | Subject placements |
| 13 | 20260604180630_... | Pro/game restrictions |
| 14 | 20260605102523_... | Leaderboard RPC |
| 15 | 20260609093222_... | Coin economy |
| 16 | 20260611110015_... | Coin transactions |
| 17 | 20260703120840_... | Pro model v2 |
| 18 | 20260708150802_... | View user details |
| 19 | 20260711015232_... | Pro reset |
| 20 | Export: chapters | Table Editor CSV import |
| 21 | Export: subject_placements | Table Editor CSV import |
| 22 | Export: test_sessions | Table Editor CSV import |
| 23 | Export: user_entitlements | Table Editor CSV import |
| 24 | Telegram auth | Bot yaratish + Supabase config |
| 25 | Google auth | GCP + Supabase config |
| 26 | Admin user | SQL query |
