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
  workbench: {
    area: "Espace de pratique",
    title: "Ton lab",
    status: { ready: "Prêt · démo", starting: "En démarrage", error: "Indisponible", expired: "Session expirée", stopped: "Arrêté" },
    expiredMessage: "La session de démonstration a expiré.",
    demoNote: "Mode démonstration : les commandes illustrent le parcours. Le service réel de lancement n’est pas connecté.",
    localUrl: "URL du lab (exemple local)",
    expiresIn: "Expire dans",
    start: "Démarrer le lab",
    starting: "Démarrage…",
    stop: "Arrêter",
    reset: "Réinitialiser",
    startFailed: "Le démarrage a échoué. Réessaie dans un instant.",
    stopFailed: "L’arrêt a échoué. Réessaie dans un instant.",
    resetFailed: "La réinitialisation a échoué. Réessaie dans un instant.",
    quota: "Quota prévu : 1 lab gratuit · 3 labs Premium. Le contrôle sera appliqué par le backend.",
    unavailable: "Ce lab est encore en préparation et n’est pas lançable.",
    flagLabel: "Soumettre un flag",
    flagPlaceholder: "Colle le flag obtenu",
    verify: "Vérifier",
    verifying: "Vérification…",
    flagServerNote: "La vérification et l’attribution des points se feront côté serveur.",
    flagFailed: "La vérification a échoué. Réessaie dans un instant.",
    needHelp: "Besoin d’un coup de pouce ?",
    assistantTitle: "Assistant de pratique",
    hintCost: "Indices progressifs · coût affiché",
    assistantIntro: "Assistant de démonstration : je peux t’orienter sans donner la solution. Choisis un indice si tu bloques.",
    hintSearch: "Recherche…",
    hint: "Indice",
    points: "pts",
    hintFailed: "L’indice n’a pas pu être chargé. Réessaie.",
    hintPenalty: "Démonstration · pénalité prévue :",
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
