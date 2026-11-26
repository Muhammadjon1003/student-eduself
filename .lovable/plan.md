## Overview

Three feature areas:

1. **"O'z mavzungiz" – matn/fayl asosida test yaratish**
   - CustomTopic sahifasiga tab qo'shamiz: *Mavzu kiritish* / *Matn yoki fayl*.
   - Foydalanuvchi matn yozadi yoki PDF/DOCX/TXT yuklaydi → matn ajratiladi → `generate-questions` edge function `source_text` parametri bilan chaqiriladi.
   - Yaratilgan testlar odatdagi TestPage'da ochiladi (custom topic flow).

2. **AI matn tahlilchisiga fayl yuklash**
   - TextAnalyzer'ga *Fayl yuklash* tugmasi.
   - Browserda PDF/DOCX matnga o'giriladi (`pdfjs-dist`, `mammoth`) yoki TXT to'g'ridan-to'g'ri o'qiladi.
   - Matn `Textarea`ga joylanadi; tahlil oqimi o'zgarmaydi.

3. **Mock imtihonlar — har bir tur uchun alohida test sahifasi**
   
   Yangi sahifalar:
   ```
   /mock/dtm/:subject       → MockDtm.tsx       (30 savol, 60 daqiqa, qiyin)
   /mock/milliy/:subject    → MockMilliy.tsx    (45 savol, 120 daqiqa, juda qiyin)
   /mock/cefr/:level        → MockCefr.tsx      (4 modul: Reading/Listening/Writing/Speaking)
   /mock/sat/:section       → MockSat.tsx       (Math 44, R&W 54)
   ```
   
   Har bir sahifa o'z navbatida:
   - Belgilangan sondagi savolni `generate-questions` orqali maxsus prompt bilan oladi (qiyinlik, fan, format).
   - Mustaqil timer, progress bar, navigatsiya (avval/keyin), tugatish ekrani natija bilan.
   - DTM/Milliy/SAT — MCQ asosli engine.
   - CEFR — IELTSga o'xshash 4 modul tab/strukturasi: Reading (passage + savollar), Listening (audio + savollar – TTS yoki placeholder), Writing (task + textarea + AI baholash), Speaking (savol + mikrofon yozuv yoki matn javob + AI baholash).
   
   `MockExams.tsx` qayta tuziladi — har bir kategoriya tugmasi tegishli yangi route'ga olib boradi (TestPage'dan foydalanish olib tashlanadi). Milliy fanlar ro'yxati: Fizika, Matematika, Geografiya, Kimyo, Biologiya, Ona tili va adabiyot, Tarix, Rus tili.

## Texnik detallar

- **Edge function**: `generate-questions` ga ixtiyoriy `count`, `difficulty`, `style` ('dtm' | 'milliy' | 'cefr-reading' | 'sat-math' | ...) parametrlari qo'shiladi; system prompt shu asosida moslashtiriladi. Mavjud chaqiriqlar buzilmaydi (defaultlar saqlanadi).
- **Yangi mushtarak komponent**: `src/components/mock/MockRunner.tsx` — MCQ asosli imtihonlar (DTM/Milliy/SAT) uchun umumiy timer + savol render; har bir sahifa shu komponentdan foydalanadi, faqat config (count, minutes, prompt, subject) farqli.
- **CEFR**: alohida `MockCefr.tsx` — modul tanlash va har bir modulning o'z UI-si.
- **Fayl parsing (frontend)**: `pdfjs-dist` va `mammoth` kutubxonalari `bun add` qilinadi; matn ekstraksiya helper `src/lib/extractText.ts`.
- TestPage'ga tegmaydi (regress xavfi yo'q).

## Fayllar

**Yangi**:
- `src/lib/extractText.ts`
- `src/components/mock/MockRunner.tsx`
- `src/pages/MockDtm.tsx`, `src/pages/MockMilliy.tsx`, `src/pages/MockCefr.tsx`, `src/pages/MockSat.tsx`

**O'zgartiriladi**:
- `src/pages/CustomTopic.tsx` (matn/fayl tab)
- `src/pages/TextAnalyzer.tsx` (fayl yuklash)
- `src/pages/MockExams.tsx` (yangi route'larga yo'naltirish, Milliy fanlar ro'yxati, CEFR/SAT moduli)
- `src/App.tsx` (4 ta yangi route)
- `supabase/functions/generate-questions/index.ts` (count/difficulty/style params)
- `package.json` (`pdfjs-dist`, `mammoth`)

Bu yirik ish — taxminan 8-10 ta fayl. Ma'qullaganingizdan keyin boshlayman.