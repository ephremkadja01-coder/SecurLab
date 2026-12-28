import type { Difficulty, LabAvailability, LabCategory } from "@securlab/types";

export const fr = {
  navigation: { labs: "Les labs", leaderboard: "Classement", dashboard: "Mon espace", login: "Se connecter", signup: "Créer un compte" },
  auth: {
    email: "Adresse e-mail", password: "Mot de passe", confirmPassword: "Confirme ton mot de passe",
    serviceUnavailable: "Le service de compte n’est pas encore connecté.",
    noAccountCreated: "Le service de compte n’est pas encore connecté. Aucun compte n’a été créé.",
    passwordMismatch: "Les deux mots de passe ne correspondent pas.",
    loginUnavailable: "Le service de connexion n’est pas encore connecté.",
    resetUnavailable: "Le service de récupération n’est pas encore connecté.",
    verificationUnavailable: "La vérification d’adresse sera activée avec le backend.",
  },
  empty: { labs: "Aucun lab trouvé", ranking: "Pas encore de score pour ce filtre" },
};

export const labCategories: { value: LabCategory; label: string }[] = [
  { value: "injection_sql", label: "Injection SQL" }, { value: "xss", label: "XSS" }, { value: "authentification", label: "Authentification et sessions" },
  { value: "idor", label: "IDOR" }, { value: "injection_commandes", label: "Injection de commandes" }, { value: "televersement", label: "Téléversement" },
  { value: "csrf", label: "CSRF" }, { value: "ssrf", label: "SSRF" },
];

export const difficulties: { value: Difficulty; label: string }[] = [
  { value: "tres_facile", label: "Très facile" }, { value: "facile", label: "Facile" }, { value: "moyen", label: "Moyen" }, { value: "difficile", label: "Difficile" },
];

export const availabilityLabels: Record<LabAvailability, string> = {
  available: "Disponible", solved: "Résolu", coming_soon: "Bientôt disponible",
};
