export type SupportedLang = "uz" | "ru" | "en";

export interface EmailValidationResult {
  isValid: boolean;
  error?: string;
}

export function validateRealEmail(
  email: string,
  lang: SupportedLang = "uz"
): EmailValidationResult {
  const trimmed = email.trim().toLowerCase();

  // 1. Bo'sh maydon
  if (!trimmed) {
    const messages = {
      uz: "Email manzilini kiriting.",
      ru: "Введите адрес электронной почты.",
      en: "Please enter an email address.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 2. Probel (bo'sh joy) tekshiruvi
  if (trimmed.includes(" ")) {
    const messages = {
      uz: "Email manzilida probel (bo'sh joy) bo'lmasligi kerak.",
      ru: "В адресе email не должно быть пробелов.",
      en: "Email address cannot contain spaces.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 3. Ketma-ket nuqtalar tekshiruvi
  if (trimmed.includes("..")) {
    const messages = {
      uz: "Email manzilida ketma-ket nuqta ('..') bo'lmasligi kerak.",
      ru: "В адресе email не должно быть двух точек подряд ('..').",
      en: "Email address cannot contain consecutive dots ('..').",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 4. '@' belgisi tekshiruvi (HTML5 tooltip o'rniga aniq inline xatolik)
  if (!trimmed.includes("@")) {
    const messages = {
      uz: `Email manzilida '@' belgisi bo'lishi kerak. '${trimmed}'da '@' belgisi yetishmayapti.`,
      ru: `Пожалуйста, укажите символ '@' в адресе электронной почты. В '${trimmed}' пропущен символ '@'.`,
      en: `Please include an '@' in the email address. '${trimmed}' is missing an '@'.`,
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  const parts = trimmed.split("@");
  if (parts.length > 2) {
    const messages = {
      uz: "Email manzilida faqat bitta '@' belgisi bo'lishi kerak.",
      ru: "В адресе электронной почты должен быть только один символ '@'.",
      en: "An email address can only contain one '@' symbol.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  const [localPart, domain] = parts;

  // 5. '@' dan oldingi foydalanuvchi nomi
  if (!localPart || localPart.length < 2) {
    const messages = {
      uz: "Email foydalanuvchi nomi kamida 2 ta belgidan iborat bo'lishi kerak.",
      ru: "Имя пользователя перед '@' должно содержать минимум 2 символа.",
      en: "Username before '@' must contain at least 2 characters.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }
  if (localPart.length > 64) {
    const messages = {
      uz: "Email foydalanuvchi nomi juda uzun.",
      ru: "Имя пользователя email слишком длинное.",
      en: "Email username is too long.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 6. '@' dan keyingi domen manzili
  if (!domain || domain.length < 3) {
    const messages = {
      uz: "'@' belgisidan so'ng domen manzilini kiriting (masalan: gmail.com).",
      ru: "Введите доменную часть после '@' (например: gmail.com).",
      en: "Please enter a domain after '@' (e.g. gmail.com).",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 7. Domen kengaytmasi (TLD) tekshiruvi
  const domainParts = domain.split(".");
  if (domainParts.length < 2 || !domainParts[domainParts.length - 1]) {
    const messages = {
      uz: "Email domenida nuqta va kengaytma (.com, .uz) bo'lishi kerak.",
      ru: "Укажите доменную зону (.com, .uz) в адресе email.",
      en: "Please enter a complete domain with extension (e.g. .com, .uz).",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  const tld = domainParts[domainParts.length - 1];
  if (!/^[a-z]{2,}$/i.test(tld)) {
    const messages = {
      uz: "Domen kengaytmasi noto'g'ri (masalan: .com, .uz, .org bo'lishi kerak).",
      ru: "Некорректная доменная зона (например: .com, .uz, .org).",
      en: "Invalid domain extension (e.g. .com, .uz, .org).",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 8. Keng tarqalgan harfiy xatolar (typos)
  const typoSuggestions: Record<string, string> = {
    "gmial.com": "gmail.com",
    "gamil.com": "gmail.com",
    "gmaill.com": "gmail.com",
    "gmai.com": "gmail.com",
    "gmil.com": "gmail.com",
    "gmail.con": "gmail.com",
    "gmail.co": "gmail.com",
    "yaho.com": "yahoo.com",
    "yahooo.com": "yahoo.com",
    "hotmial.com": "hotmail.com",
    "hotmai.com": "hotmail.com",
    "icluod.com": "icloud.com",
  };

  if (typoSuggestions[domain]) {
    const suggested = typoSuggestions[domain];
    const messages = {
      uz: `Email domeni xato kiritilgandek ko'rinadi (@${suggested} demoqchimisiz?)`,
      ru: `Возможно, опечатка в домене email (вы имели в виду @${suggested}?)`,
      en: `Looks like a typo in email domain (did you mean @${suggested}?)`,
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 9. Soxta / namunaviy emaillar
  const fakeEmails = new Set([
    "test@test.com",
    "admin@admin.com",
    "user@user.com",
    "123@123.com",
    "abc@abc.com",
    "asdf@asdf.com",
    "test@gmail.com",
    "admin@gmail.com",
    "a@b.com",
  ]);

  if (fakeEmails.has(trimmed)) {
    const messages = {
      uz: "Iltimos, o'zingizning haqiqiy shaxsiy email manzilingizni kiriting.",
      ru: "Пожалуйста, введите ваш реальный адрес электронной почты.",
      en: "Please enter your real personal email address.",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  // 10. RFC-5322 regex tekshiruvi
  const rfcRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!rfcRegex.test(trimmed)) {
    const messages = {
      uz: "Haqiqiy email manzilini kiriting (masalan: ism@gmail.com).",
      ru: "Введите корректный email (например: name@gmail.com).",
      en: "Please enter a valid email address (e.g. name@gmail.com).",
    };
    return { isValid: false, error: messages[lang] || messages.uz };
  }

  return { isValid: true };
}

/**
 * Tizimda hisob mavjudligini xavfsiz boshqarish.
 * Brauzer konsolida 422 va 429 xatoliklar keltirib chiqarmaslik uchun
 * tarmoq orqali soxta OTP so'rovi yuborilmaydi.
 * Haqiqiy hisob mavjudligi ro'yxatdan o'tishda (signUp) xavfsiz tekshiriladi.
 */
export async function checkEmailAlreadyRegistered(_email: string): Promise<boolean> {
  return false;
}
