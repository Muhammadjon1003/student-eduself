import { supabase } from "@/integrations/supabase/client";

export interface PasswordResetResponse {
  success: boolean;
  message?: string;
}

/**
 * Sends a password reset link to the given email address via Supabase Auth.
 * 
 * @param email - The user's registered email address
 * @returns Object with success status and optional error/success message
 */
export async function sendPasswordResetEmail(email: string): Promise<PasswordResetResponse> {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail) {
    return {
      success: false,
      message: "Email manzilini kiriting.",
    };
  }

  // Basic email regex validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmedEmail)) {
    return {
      success: false,
      message: "Noto'g'ri email formati. Masalan: misol@gmail.com",
    };
  }

  try {
    const redirectUrl = `${window.location.origin}/auth?reset_password=true`;
    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: redirectUrl,
    });

    if (error) {
      // Human-friendly error translation for common Supabase messages
      if (error.message.includes("rate limit") || error.status === 429) {
        return {
          success: false,
          message: "Juda ko'p so'rov yuborildi. Iltimos, birozdan so'ng qayta urinib ko'ring.",
        };
      }
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: true,
      message: "Parolni tiklash havolasi emailingizga yuborildi.",
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Kutilmagan xatolik yuz berdi. Qayta urinib ko'ring.",
    };
  }
}

/**
 * Updates user password after navigating through the reset link.
 * 
 * @param newPassword - New password to set
 */
export async function updateForgottenPassword(newPassword: string): Promise<PasswordResetResponse> {
  if (!newPassword || newPassword.length < 6) {
    return {
      success: false,
      message: "Parol kamida 6 ta belgidan iborat bo'lishi kerak.",
    };
  }

  try {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      return {
        success: false,
        message: error.message,
      };
    }

    return {
      success: true,
      message: "Parolingiz muvaffaqiyatli yangilandi!",
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Parolni yangilashda xatolik yuz berdi.",
    };
  }
}
