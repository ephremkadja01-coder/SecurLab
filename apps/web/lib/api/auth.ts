import type { ApiActionResult, LoginInput, RegistrationInput } from "@securlab/types";
import { fr } from "@/lib/i18n/fr";

// Replace these demo responses with the backend contract before enabling auth.
export async function registerUser(input: RegistrationInput): Promise<ApiActionResult> {
  void input;
  return { ok: false, message: fr.auth.noAccountCreated };
}

export async function loginUser(input: LoginInput): Promise<ApiActionResult> {
  void input;
  return { ok: false, message: fr.auth.loginUnavailable };
}

export async function requestPasswordReset(email: string): Promise<ApiActionResult> {
  void email;
  return { ok: false, message: fr.auth.resetUnavailable };
}

export async function verifyEmail(email: string, token: string): Promise<ApiActionResult> {
  void email;
  void token;
  return { ok: false, message: fr.auth.verificationUnavailable };
}

export async function loginWithProvider(provider: "github" | "google"): Promise<ApiActionResult> {
  void provider;
  return { ok: false, message: "La connexion sociale sera activée avec le backend." };
}
