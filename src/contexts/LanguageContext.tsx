import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "uz" | "ru" | "en";

const STORAGE_KEY = "eduself-lang";

interface LanguageContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

// Comprehensive dictionary: key -> {uz, ru, en}
const DICT: Record<string, Record<Lang, string>> = {
  // Nav
  "nav.home": { uz: "Bosh sahifa", ru: "Главная", en: "Home" },
  "nav.subjects": { uz: "Fanlar", ru: "Предметы", en: "Subjects" },
  "nav.games": { uz: "O'yinlar", ru: "Игры", en: "Games" },
  "nav.mock": { uz: "Mock", ru: "Мок", en: "Mock" },
  "nav.uni": { uz: "Muassasa", ru: "Вузы", en: "Universities" },

  // Common
  "common.loading": { uz: "Yuklanmoqda...", ru: "Загрузка...", en: "Loading..." },
  "common.error": { uz: "Xatolik", ru: "Ошибка", en: "Error" },
  "common.success": { uz: "Muvaffaqiyatli!", ru: "Успешно!", en: "Success!" },
  "common.confirm": { uz: "Tasdiqlash", ru: "Подтвердить", en: "Confirm" },
  "common.cancel": { uz: "Bekor qilish", ru: "Отмена", en: "Cancel" },
  "common.close": { uz: "Yopish", ru: "Закрыть", en: "Close" },
  "common.back": { uz: "Ortga", ru: "Назад", en: "Back" },
  "common.continue": { uz: "Davom etish", ru: "Продолжить", en: "Continue" },
  "common.save": { uz: "Saqlash", ru: "Сохранить", en: "Save" },
  "common.retry": { uz: "Qayta urinish", ru: "Повторить", en: "Retry" },
  "common.coins": { uz: "coin", ru: "монет", en: "coins" },
  "common.gems": { uz: "coin", ru: "монет", en: "coins" },
  "common.hearts": { uz: "jonlar", ru: "жизни", en: "hearts" },
  "common.xp": { uz: "XP", ru: "XP", en: "XP" },
  "common.level": { uz: "Daraja", ru: "Уровень", en: "Level" },
  "common.streak": { uz: "Streak", ru: "Стрик", en: "Streak" },
  "common.days": { uz: "kun", ru: "дн.", en: "days" },
  "common.free": { uz: "Bepul", ru: "Бесплатно", en: "Free" },

  // Coin costs
  "coin.cost": { uz: "Narxi: {n} coin", ru: "Цена: {n} монет", en: "Cost: {n} coins" },
  "coin.balance": { uz: "Balansingiz: {n} coin", ru: "Ваш баланс: {n} монет", en: "Your balance: {n} coins" },
  "coin.not_enough_title": { uz: "Coin yetarli emas", ru: "Недостаточно монет", en: "Not enough coins" },
  "coin.not_enough_desc": { uz: "Sizga {need} coin kerak, sizda {have} coin bor.", ru: "Нужно {need} монет, у вас {have}.", en: "You need {need} coins, you have {have}." },
  "coin.confirm_title": { uz: "Coin sarflashni tasdiqlang", ru: "Подтвердите списание", en: "Confirm coin spend" },
  "coin.confirm_desc": { uz: "Bu funksiya {cost} coin turadi. Davom etamizmi?", ru: "Эта функция стоит {cost} монет. Продолжить?", en: "This feature costs {cost} coins. Continue?" },
  "coin.spent": { uz: "{n} coin sarflandi", ru: "Списано {n} монет", en: "Spent {n} coins" },
  "coin.earned": { uz: "+{n} coin", ru: "+{n} монет", en: "+{n} coins" },
  "coin.pro_free": { uz: "Pro obuna — bepul", ru: "Pro — бесплатно", en: "Pro — free" },
  "coin.buy_more": { uz: "Coin sotib olish", ru: "Купить монеты", en: "Buy coins" },
  "coin.get_pro": { uz: "Pro obuna ol", ru: "Оформить Pro", en: "Get Pro" },

  // Feature labels
  "feat.test_start": { uz: "Test boshlash", ru: "Начать тест", en: "Start test" },
  "feat.mock_start": { uz: "Mock imtihon", ru: "Мок экзамен", en: "Mock exam" },
  "feat.ai_tutor_day": { uz: "AI Tutor — 1 kun", ru: "AI Tutor — 1 день", en: "AI Tutor — 1 day" },
  "feat.topic_generate": { uz: "Mavzu generatsiyasi", ru: "Генерация темы", en: "Topic generation" },
  "feat.uni_predict": { uz: "Universitet bashorati", ru: "Прогноз ВУЗа", en: "University prediction" },
  "feat.dark_week": { uz: "Qora tema — 1 hafta", ru: "Тёмная тема — 1 неделя", en: "Dark theme — 1 week" },
  "feat.heart_refill": { uz: "Jonlarni to'ldirish", ru: "Пополнить жизни", en: "Refill hearts" },
  "feat.battle_start": { uz: "Battle boshlash", ru: "Начать battle", en: "Start battle" },
  "feat.game_play": { uz: "O'yin o'ynash", ru: "Играть", en: "Play game" },
  "feat.text_analyze": { uz: "Matn tahlili", ru: "Анализ текста", en: "Text analysis" },
  "feat.slides_generate": { uz: "Slaydlar", ru: "Слайды", en: "Slides" },

  // StatusBar
  "sb.shop": { uz: "Do'kon", ru: "Магазин", en: "Shop" },
  "sb.coins_history": { uz: "Coin tarixi", ru: "История монет", en: "Coin history" },
  "sb.theme": { uz: "Tema", ru: "Тема", en: "Theme" },
  "sb.theme_locked": { uz: "1 coin / hafta", ru: "1 монета / неделя", en: "1 coin / week" },

  // Auth
  "auth.login": { uz: "Kirish", ru: "Вход", en: "Sign in" },
  "auth.signup": { uz: "Ro'yxatdan o'tish", ru: "Регистрация", en: "Sign up" },
  "auth.login_desc": { uz: "Hisobingizga kiring", ru: "Войдите в аккаунт", en: "Sign in to your account" },
  "auth.signup_desc": { uz: "Yangi hisob yarating", ru: "Создайте аккаунт", en: "Create a new account" },
  "auth.tagline": {
    uz: "O'yin orqali o'rganish platformasi — bilimingizni sinang va yuqori natijalarga erishing!",
    ru: "Платформа обучения в игровой форме — проверьте знания и достигайте высоких результатов!",
    en: "Gamified learning platform — test your knowledge and achieve top results!",
  },
  "auth.badge": {
    uz: "Aqlli ta'lim ekotizimi",
    ru: "Умная экосистема обучения",
    en: "Smart Learning Ecosystem",
  },
  "auth.feat_streak": {
    uz: "Streak va XP tizimi",
    ru: "Система стриков и XP",
    en: "Streak & XP System",
  },
  "auth.feat_tests": {
    uz: "AI adaptive testlar",
    ru: "Адаптивные AI-тесты",
    en: "AI Adaptive Tests",
  },
  "auth.feat_uni": {
    uz: "Universitet bashorati",
    ru: "Прогноз поступления",
    en: "University Prediction",
  },
  "auth.feat_games": {
    uz: "O'quv o'yinlari",
    ru: "Обучающие мини-игры",
    en: "Educational Games",
  },
  "auth.feat_gamified": {
    uz: "Zamonaviy o'yinlashtirilgan tizim (gamified)",
    ru: "Современная геймифицированная система",
    en: "Modern gamified learning system",
  },
  "auth.feat_adaptive_tests": {
    uz: "Har bir o'quvchi uchun moslashgan testlar",
    ru: "Адаптивные тесты для каждого ученика",
    en: "Adaptive tests for every student",
  },
  "auth.feat_uni_info": {
    uz: "Chet el va davlat universitetlari haqida ma'lumotlar",
    ru: "Информация о зарубежных и государственных вузах",
    en: "Info on local and international universities",
  },
  "auth.name": { uz: "Ism", ru: "Имя", en: "Name" },
  "auth.email": { uz: "Email", ru: "Email", en: "Email" },
  "auth.phone": { uz: "Telefon", ru: "Телефон", en: "Phone" },
  "auth.password": { uz: "Parol", ru: "Пароль", en: "Password" },
  "auth.password_placeholder": { uz: "Parolingizni kiriting", ru: "Введите пароль", en: "Enter your password" },
  "auth.forgot_password": { uz: "Parolni unutdingizmi?", ru: "Забыли пароль?", en: "Forgot password?" },
  "auth.reset_password_title": { uz: "Parolni tiklash", ru: "Сброс пароля", en: "Reset Password" },
  "auth.reset_password_desc": { uz: "Email manzilingizni kiriting. Biz sizga parolni yangilash havolasini yuboramiz.", ru: "Введите ваш email, и мы отправим ссылку для сброса пароля.", en: "Enter your email and we'll send you a password reset link." },
  "auth.reset_password_btn": { uz: "Havolani yuborish", ru: "Отправить ссылку", en: "Send Reset Link" },
  "auth.reset_password_success": { uz: "Parolni tiklash havolasi emailingizga yuborildi! Pochtani tekshiring.", ru: "Ссылка для сброса пароля отправлена на почту! Проверьте входящие.", en: "Password reset link sent to your email! Please check your inbox." },
  "auth.back_to_login": { uz: "Kirish sahifasiga qaytish", ru: "Вернуться ко входу", en: "Back to sign in" },
  "auth.referral": { uz: "Referral kod (ixtiyoriy)", ru: "Реферальный код (необязательно)", en: "Referral code (optional)" },
  "auth.or": { uz: "yoki", ru: "или", en: "or" },
  "auth.google": { uz: "Google bilan davom eting", ru: "Продолжить с Google", en: "Continue with Google" },
  "auth.telegram": { uz: "Telegram bilan davom etish", ru: "Продолжить с Telegram", en: "Continue with Telegram" },
  "auth.password_rule_hint": { uz: "Kamida 8 ta belgi", ru: "Минимум 8 символов", en: "At least 8 characters" },
  "auth.error_email_required": { uz: "Email manzilini kiriting.", ru: "Введите адрес электронной почты.", en: "Please enter an email address." },
  "auth.error_password_required": { uz: "Parolni kiriting.", ru: "Введите пароль.", en: "Please enter your password." },
  "auth.error_phone_required": { uz: "Telefon raqamingizni kiriting.", ru: "Введите номер телефона.", en: "Please enter your phone number." },
  "auth.error_otp_required": { uz: "6 xonali tasdiqlash kodini to'liq kiriting.", ru: "Введите 6-значный код подтверждения.", en: "Please enter the 6-digit verification code." },
  "auth.error_name_required": { uz: "Ismingizni kiriting (kamida 2 ta belgi).", ru: "Введите имя (минимум 2 символа).", en: "Please enter your name (at least 2 characters)." },
  "auth.error_password_length": { uz: "Parol kamida 8 ta belgidan iborat bo'lishi kerak.", ru: "Пароль должен состоять минимум из 8 символов.", en: "Password must be at least 8 characters long." },
  "auth.error_already_registered": { uz: "Ushbu email bilan allaqachon hisob ochilgan! Iltimos, hisobingizga kiring.", ru: "Аккаунт с таким email уже существует! Пожалуйста, войдите.", en: "An account with this email already exists! Please sign in." },
  "auth.error_rate_limit": {
    uz: "Juda ko'p urinish bo'ldi. Iltimos, 1-2 daqiqa kutib qaytadan urinib ko'ring yoki hisobingizga kiring.",
    ru: "Слишком много попыток. Пожалуйста, подождите 1-2 минуты или войдите в аккаунт.",
    en: "Too many attempts. Please wait 1-2 minutes and try again or sign in.",
  },
  "auth.already_registered_inline": { uz: "Bu emaildan oldin ro'yxatdan o'tgansiz", ru: "Этот email уже зарегистрирован", en: "This email is already registered" },
  "auth.switch_to_login": { uz: "Kirish", ru: "Войти", en: "Sign in" },
  "auth.have_account": { uz: "Hisobingiz bormi? Kiring", ru: "Есть аккаунт? Войти", en: "Have an account? Sign in" },
  "auth.no_account": { uz: "Hisobingiz yo'qmi? Ro'yxatdan o'ting", ru: "Нет аккаунта? Регистрация", en: "No account? Sign up" },
  "auth.no_account_prompt": { uz: "Hisobingiz yo'qmi?", ru: "Нет аккаунта?", en: "Don't have an account?" },
  "auth.no_account_action": { uz: "Ro'yxatdan o'ting", ru: "Зарегистрируйтесь", en: "Sign up" },
  "auth.have_account_prompt": { uz: "Hisobingiz bormi?", ru: "Уже есть аккаунт?", en: "Already have an account?" },
  "auth.have_account_action": { uz: "Kiring", ru: "Войти", en: "Sign in" },
  "auth.welcome_bonus": { uz: "Ro'yxatdan o'tganingiz uchun 100 coin taqdim etildi.", ru: "Вам начислено 100 монет за регистрацию.", en: "100 coins have been awarded for signing up." },
  "auth.avatar": { uz: "Avatar", ru: "Аватар", en: "Avatar" },
  "auth.choose_avatar": { uz: "Avatar tanlash", ru: "Выбрать аватар", en: "Choose avatar" },
  "auth.hide_avatar": { uz: "Yashirish", ru: "Скрыть", en: "Hide" },
  "auth.name_placeholder": { uz: "Ismingiz", ru: "Ваше имя", en: "Your name" },
  "auth.send_code": { uz: "SMS kod yuborish", ru: "Отправить SMS код", en: "Send SMS code" },
  "auth.sending": { uz: "Yuborilmoqda...", ru: "Отправка...", en: "Sending..." },
  "auth.verify_code": { uz: "Tasdiqlash kodi", ru: "Код подтверждения", en: "Verification code" },
  "auth.verify": { uz: "Tasdiqlash", ru: "Подтвердить", en: "Verify" },
  "auth.verifying": { uz: "Tekshirilmoqda...", ru: "Проверка...", en: "Verifying..." },
  "auth.code_sent_to_phone": { uz: "Telefon raqamingizga 6 xonali tasdiqlash kodi yuborildi:", ru: "6-значный код подтверждения отправлен на ваш номер:", en: "A 6-digit verification code was sent to your phone:" },
  "auth.code_sent_to_email": { uz: "Emailingizga 6 xonali tasdiqlash kodi yuborildi:", ru: "6-значный код подтверждения отправлен на вашу почту:", en: "A 6-digit verification code was sent to your email:" },
  "auth.change_phone": { uz: "← Raqamni o'zgartirish", ru: "← Изменить номер", en: "← Change number" },
  "auth.change_email": { uz: "← Emailni o'zgartirish", ru: "← Изменить email", en: "← Change email" },
  "auth.resend_code": { uz: "Qayta yuborish", ru: "Отправить снова", en: "Resend code" },
  "auth.error_invalid_otp": { uz: "Kiritilgan kod noto'g'ri yoki eskirgan", ru: "Неверный или устаревший код", en: "Invalid or expired code" },
  "auth.phone_format": { uz: "Xalqaro formatda (+998...)", ru: "В международном формате (+998...)", en: "International format (+998...)" },
  "auth.signup_step_1_title": { uz: "Hisob yaratish", ru: "Создание аккаунта", en: "Create account" },
  "auth.signup_step_1_desc": { uz: "Email yoki telefon raqamingiz va parolingizni kiriting", ru: "Введите email или телефон и пароль", en: "Enter your email or phone and password" },
  "auth.signup_step_2_title": { uz: "Tasdiqlash", ru: "Подтверждение", en: "Verification" },
  "auth.signup_step_2_desc": { uz: "Yuborilgan 6 xonali tasdiqlash kodini kiriting", ru: "Введите 6-значный код подтверждения", en: "Enter the 6-digit verification code" },
  "auth.signup_step_3_title": { uz: "Profilingizni sozlang", ru: "Настройте профиль", en: "Personalize profile" },
  "auth.signup_step_3_desc": { uz: "Ismingizni kiriting va o'zingizga mos avatar tanlang", ru: "Укажите имя и выберите подходящий аватар", en: "Enter your name and pick your avatar" },
  "auth.step_credentials": { uz: "Hisob", ru: "Аккаунт", en: "Account" },
  "auth.step_verification": { uz: "Tasdiqlash", ru: "Подтверждение", en: "Verification" },
  "auth.step_profile": { uz: "Profil", ru: "Профиль", en: "Profile" },
  "auth.step_bonus": { uz: "Bonus", ru: "Бонус", en: "Bonus" },
  "auth.step_credentials_label": { uz: "Hisob", ru: "Аккаунт", en: "Account" },
  "auth.step_verification_label": { uz: "Tasdiqlash", ru: "Подтверждение", en: "Verification" },
  "auth.step_profile_label": { uz: "Profil", ru: "Профиль", en: "Profile" },
  "auth.step_ready_label": { uz: "Tayyor", ru: "Готово", en: "Ready" },
  "auth.have_promocode_question": { uz: "Promokodingiz bormi?", ru: "Есть промокод?", en: "Have a promo code?" },
  "auth.verify_email_title": { uz: "Emailingizni tasdiqlang", ru: "Подтвердите вашу почту", en: "Verify your email" },
  "auth.verify_email_sent_to": { uz: "Tasdiqlash havolasi quyidagi emailga yuborildi:", ru: "Ссылка для подтверждения отправлена на:", en: "A confirmation link was sent to:" },
  "auth.verify_email_instructions": { uz: "Pochtani (shu jumladan 'Spam' jildini) tekshiring va havola orqali hisobingizni faollashtiring.", ru: "Проверьте входящие (включая папку «Спам») и перейдите по ссылке.", en: "Check your inbox (including the Spam folder) and click the link to activate your account." },
  "auth.open_inbox": { uz: "Pochtani ochish", ru: "Открыть почту", en: "Open inbox" },
  "auth.resend_verification": { uz: "Tasdiqlash xatini qayta yuborish", ru: "Отправить письмо повторно", en: "Resend verification email" },
  "auth.resend_success": { uz: "Yangi tasdiqlash xati yuborildi! 📬", ru: "Новое письмо с подтверждением отправлено! 📬", en: "New confirmation email sent! 📬" },
  "auth.next_step": { uz: "Davom etish", ru: "Продолжить", en: "Continue" },
  "auth.back_step": { uz: "Orqaga", ru: "Назад", en: "Back" },
  "auth.skip_step": { uz: "O'tkazib yuborish", ru: "Пропустить", en: "Skip" },
  "auth.finish_signup": { uz: "Ro'yxatdan o'tish", ru: "Зарегистрироваться", en: "Sign up" },
  "auth.congratulations_title": { uz: "Tabriklaymiz, {name}.", ru: "Поздравляем, {name}.", en: "Congratulations, {name}." },
  "auth.registered_success_note": { uz: "Siz ro'yxatdan o'tdingiz", ru: "Вы успешно зарегистрировались", en: "You have successfully registered" },
  "auth.registered_success_desc": { uz: "Barcha darslar va o'quv materiallari siz uchun tayyor.", ru: "Все уроки и учебные материалы готовы для вас.", en: "All lessons and learning materials are ready for you." },
  "auth.go_to_lessons": { uz: "Darslarga o'tish", ru: "Перейти к урокам", en: "Go to lessons" },

  // Marketplace
  "shop.title": { uz: "Do'kon", ru: "Магазин", en: "Shop" },
  "shop.desc": { uz: "Coinlaringiz bilan ajoyib narsalar oling", ru: "Тратьте монеты на классные вещи", en: "Spend your coins on cool perks" },
  "shop.buy": { uz: "Sotib olish", ru: "Купить", en: "Buy" },
  "shop.owned": { uz: "Sizda bor", ru: "Есть", en: "Owned" },

  // Wallet
  "wallet.title": { uz: "Coin tarixi", ru: "История монет", en: "Coin history" },
  "wallet.balance": { uz: "Balans", ru: "Баланс", en: "Balance" },
  "wallet.empty": { uz: "Hali tranzaksiya yo'q", ru: "Нет транзакций", en: "No transactions yet" },

  // Pro
  "pro.title": { uz: "Pro obuna", ru: "Pro подписка", en: "Pro subscription" },
  "pro.subtitle": { uz: "Cheksiz funksiyalar va bonuslar", ru: "Все функции и бонусы", en: "Unlimited features and bonuses" },
  "pro.b_free": { uz: "Barcha funksiyalar bepul", ru: "Все функции бесплатно", en: "All features free" },
  "pro.b_xp": { uz: "2x XP", ru: "2x XP", en: "2x XP" },
  "pro.b_daily": { uz: "Har kuni +5 coin", ru: "Каждый день +5 монет", en: "+5 coins every day" },
  "pro.b_ads": { uz: "Reklamasiz", ru: "Без рекламы", en: "Ad-free" },
  "pro.b_hearts": { uz: "Cheksiz jonlar", ru: "Безлимитные жизни", en: "Unlimited hearts" },
  "pro.cta": { uz: "Pro obunani yoqish", ru: "Оформить Pro", en: "Activate Pro" },
  "pro.active": { uz: "Pro faol", ru: "Pro активен", en: "Pro active" },
  "pro.expires": { uz: "Amal qilish muddati: {date}", ru: "Действует до: {date}", en: "Valid until: {date}" },

  // AI Tutor
  "ai.title": { uz: "AI Tutor", ru: "AI Tutor", en: "AI Tutor" },
  "ai.gate_desc": { uz: "AI Tutor sizga fanlarni tushuntiradi va mashqlar beradi", ru: "AI Tutor объясняет предметы и даёт упражнения", en: "AI Tutor explains subjects and gives exercises" },
  "ai.buy_day": { uz: "1 kun uchun 3 coin", ru: "1 день за 3 монеты", en: "1 day for 3 coins" },
  "ai.activated": { uz: "AI Tutor 24 soatga yoqildi", ru: "AI Tutor активен на 24 часа", en: "AI Tutor active for 24 hours" },
  "ai.input_placeholder": { uz: "Savolingizni yozing...", ru: "Напишите вопрос...", en: "Type your question..." },
  "ai.send": { uz: "Yuborish", ru: "Отправить", en: "Send" },

  // Profile / Settings
  "profile.settings": { uz: "Sozlamalar", ru: "Настройки", en: "Settings" },
  "profile.language": { uz: "Til", ru: "Язык", en: "Language" },
  "profile.language_desc": { uz: "Ilova va AI javoblari tili", ru: "Язык приложения и ответов AI", en: "App and AI response language" },
  "profile.signout": { uz: "Chiqish", ru: "Выйти", en: "Sign out" },
  "profile.edit": { uz: "Tahrirlash", ru: "Редактировать", en: "Edit" },
  "profile.referral": { uz: "Referral kodingiz", ru: "Ваш реферальный код", en: "Your referral code" },
  "profile.copy": { uz: "Nusxa olish", ru: "Копировать", en: "Copy" },

  "lang.uz": { uz: "O'zbek", ru: "Узбекский", en: "Uzbek" },
  "lang.ru": { uz: "Ruscha", ru: "Русский", en: "Russian" },
  "lang.en": { uz: "English", ru: "Английский", en: "English" },

  // Dashboard / Index
  "dash.hello": { uz: "Salom", ru: "Привет", en: "Hello" },
  "dash.continue": { uz: "Davom eting", ru: "Продолжайте", en: "Keep going" },
  "dash.daily_quests": { uz: "Kunlik topshiriqlar", ru: "Ежедневные задания", en: "Daily quests" },
  "dash.leaderboard": { uz: "Reyting", ru: "Рейтинг", en: "Leaderboard" },
  "dash.friends": { uz: "Do'stlar", ru: "Друзья", en: "Friends" },
  "dash.battles": { uz: "Battle", ru: "Battle", en: "Battles" },

  // Home page
  "home.custom_topic": { uz: "O'z mavzungiz bo'yicha test", ru: "Тест по вашей теме", en: "Test on your topic" },
  "home.custom_topic_desc": { uz: "AI siz uchun tuzib beradi", ru: "AI создаст для вас", en: "AI will create it for you" },
  "home.text_analyzer": { uz: "AI Matn tahlilchisi", ru: "AI Анализ текста", en: "AI Text Analyzer" },
  "home.text_analyzer_desc": { uz: "Matnni tushuntiradi va slaydlar yaratadi", ru: "Объясняет текст и делает слайды", en: "Explains text and creates slides" },
  "home.shop": { uz: "Do'kon 🛍️", ru: "Магазин 🛍️", en: "Shop 🛍️" },
  "home.shop_desc": { uz: "Boost, ramka, streak freeze, Dark mode", ru: "Бусты, рамки, заморозка стрика, тёмная тема", en: "Boosts, frames, streak freeze, Dark mode" },
  "home.global_lb": { uz: "Global reyting", ru: "Глобальный рейтинг", en: "Global leaderboard" },
  "home.see_all": { uz: "Hammasi →", ru: "Все →", en: "See all →" },
  "home.friends_battles": { uz: "Do'stlar va Battlelar", ru: "Друзья и Battle", en: "Friends & Battles" },
  "home.friends_battles_desc": { uz: "Do'stlar bilan raqobatlashing", ru: "Соревнуйтесь с друзьями", en: "Compete with friends" },
  "home.uni_desc": { uz: "Balingiz asosida qaysi OTM ga kirishingiz mumkinligini bilib oling", ru: "Узнайте, в какие вузы вы можете поступить", en: "Find out which universities you can enter" },
  "home.view": { uz: "Ko'rish →", ru: "Смотреть →", en: "View →" },

  // Leaderboard
  "lb.title": { uz: "Reyting jadvali", ru: "Рейтинг", en: "Leaderboard" },
  "lb.search": { uz: "Ism yoki email bo'yicha qidirish...", ru: "Поиск по имени или email...", en: "Search by name or email..." },
  "lb.your_rank": { uz: "Sizning o'rningiz", ru: "Ваше место", en: "Your rank" },
  "lb.not_found": { uz: "Foydalanuvchi topilmadi", ru: "Пользователь не найден", en: "User not found" },
  "lb.detail_title": { uz: "Foydalanuvchi profili", ru: "Профиль пользователя", en: "User profile" },
  "lb.detail_cost": { uz: "Ma'lumot yuklanmoqda... (5 coin)", ru: "Загрузка... (5 монет)", en: "Loading... (5 coins)" },

  // Errors
  "err.rate_limit": { uz: "Juda tez-tez so'rov. Biroz kuting.", ru: "Слишком часто. Подождите.", en: "Rate limit. Try again shortly." },
  "err.ai": { uz: "AI xatosi. Qayta urinib ko'ring.", ru: "Ошибка AI. Попробуйте снова.", en: "AI error. Try again." },
};

const LanguageContext = createContext<LanguageContextType>({
  lang: "uz",
  setLang: () => {},
  t: (k) => k,
});

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const v = localStorage.getItem(STORAGE_KEY) as Lang | null;
      if (v === "uz" || v === "ru" || v === "en") return v;
    } catch {}
    return "uz";
  });

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);

  const t = (key: string, vars?: Record<string, string | number>) => {
    const entry = DICT[key];
    let s = entry ? (entry[lang] ?? entry.uz ?? key) : key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return s;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};
