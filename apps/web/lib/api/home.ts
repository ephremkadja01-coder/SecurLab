import type {
  DashboardOverview,
  HomeOverview,
  LabDetail,
  LabFilters,
  LabSession,
  LeaderboardEntry,
  LeaderboardPeriod,
  UserProfile,
} from "@securlab/types";

const labs: LabDetail[] = [
  {
    id: "sqli-1", title: "Connexion de la boutique", category: "injection_sql", difficulty: "tres_facile", points: 100, durationMinutes: 15, solves: 128, status: "available", keywords: ["connexion", "sqlite", "formulaire"],
    scenario: "Une petite boutique fictive te confie sa page de connexion. Observe ses réponses et comprends ce qui se passe quand une entrée n’est pas traitée correctement.",
    objectives: ["Observer les réponses du formulaire.", "Repérer une erreur liée à la requête.", "Expliquer le risque à partir de tes observations."], prerequisites: ["Aucune expérience préalable requise."],
  },
  {
    id: "xss-1", title: "Le mur des messages", category: "xss", difficulty: "facile", points: 150, durationMinutes: 20, solves: 86, status: "coming_soon", keywords: ["messages", "navigateur", "contenu"],
    scenario: "Un tableau de messages de démonstration affiche du contenu fourni par ses visiteurs.", objectives: ["Comparer le contenu saisi et le contenu affiché.", "Identifier les contrôles manquants."], prerequisites: ["Savoir naviguer dans une page web."],
  },
  {
    id: "auth-1", title: "Session oubliée", category: "authentification", difficulty: "moyen", points: 250, durationMinutes: 30, solves: 42, status: "coming_soon", keywords: ["session", "authentification", "cookie"],
    scenario: "Un portail fictif gère des sessions utilisateur avec des règles à examiner.", objectives: ["Observer le cycle de vie d’une session.", "Identifier une règle de session fragile."], prerequisites: ["Connaître les bases des cookies web."],
  },
];

const leaderboard: LeaderboardEntry[] = [
  { rank: 1, username: "NayaSec", country: "Sénégal", points: 1840, solvedLabs: 14 },
  { rank: 2, username: "ByteKora", country: "Côte d’Ivoire", points: 1620, solvedLabs: 12 },
  { rank: 3, username: "MboaFox", country: "Cameroun", points: 1490, solvedLabs: 11 },
  { rank: 4, username: "AwaCodes", country: "Sénégal", points: 1310, solvedLabs: 10 },
  { rank: 5, username: "KivuRoot", country: "RDC", points: 1190, solvedLabs: 9 },
];

const leaderboardByPeriod: Record<LeaderboardPeriod, LeaderboardEntry[]> = {
  week: [
    { rank: 1, username: "NayaSec", country: "Sénégal", points: 320, solvedLabs: 3 },
    { rank: 2, username: "ByteKora", country: "Côte d’Ivoire", points: 290, solvedLabs: 3 },
    { rank: 3, username: "MboaFox", country: "Cameroun", points: 250, solvedLabs: 2 },
    { rank: 4, username: "AwaCodes", country: "Sénégal", points: 220, solvedLabs: 2 },
    { rank: 5, username: "KivuRoot", country: "RDC", points: 190, solvedLabs: 1 },
  ],
  month: [
    { rank: 1, username: "NayaSec", country: "Sénégal", points: 950, solvedLabs: 8 },
    { rank: 2, username: "ByteKora", country: "Côte d’Ivoire", points: 820, solvedLabs: 7 },
    { rank: 3, username: "MboaFox", country: "Cameroun", points: 740, solvedLabs: 6 },
    { rank: 4, username: "AwaCodes", country: "Sénégal", points: 690, solvedLabs: 5 },
    { rank: 5, username: "KivuRoot", country: "RDC", points: 610, solvedLabs: 4 },
  ],
  global: leaderboard,
};

const profile: UserProfile = {
  username: "SidickDev", email: "sidick@example.test", avatarUrl: undefined,
  country: "Côte d’Ivoire", bio: "J’apprends la sécurité web en construisant et en pratiquant.",
  githubUrl: "https://github.com/", linkedInUrl: "https://www.linkedin.com/",
  level: 3, points: 420, badges: ["Premier pas", "Curieux du web", "3 jours de pratique"],
  history: [
    { labId: "sqli-1", labTitle: "Connexion de la boutique", solvedAt: "2025-12-18", durationMinutes: 19, hintsUsed: 1, points: 90 },
    { labId: "http-1", labTitle: "Première requête", solvedAt: "2025-12-12", durationMinutes: 12, hintsUsed: 0, points: 100 },
  ],
};

export async function getHomeOverview(): Promise<HomeOverview> {
  return { featuredLabs: labs, leaderboard: leaderboard.slice(0, 3) };
}

export async function getLabs(filters: LabFilters = {}): Promise<LabDetail[]> {
  const query = filters.query?.trim().toLocaleLowerCase("fr") ?? "";
  return labs.filter((lab) => {
    const matchesCategory = !filters.category || lab.category === filters.category;
    const matchesDifficulty = !filters.difficulty || lab.difficulty === filters.difficulty;
    const matchesStatus = !filters.status || lab.status === filters.status;
    const searchable = `${lab.title} ${lab.keywords.join(" ")}`.toLocaleLowerCase("fr");
    return matchesCategory && matchesDifficulty && matchesStatus && (!query || searchable.includes(query));
  });
}

export async function getLab(slug: string): Promise<LabDetail | undefined> {
  return labs.find((lab) => lab.id === slug);
}

export async function getLeaderboard(options: { country?: string; period?: LeaderboardPeriod } = {}) {
  return (leaderboardByPeriod[options.period ?? "global"] ?? leaderboard)
    .filter((entry) => !options.country || entry.country === options.country)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function getDashboardOverview(): Promise<DashboardOverview> {
  return { profile, activeLabs: labs.filter((lab) => lab.status === "available"), recommendedLabs: labs.slice(1), weeklyProgress: 68 };
}

export async function getProfile(): Promise<UserProfile> {
  return profile;
}

export async function startLabSession(slug: string): Promise<LabSession> {
  await new Promise((resolve) => window.setTimeout(resolve, 500));
  const lab = await getLab(slug);
  if (!lab || lab.status === "coming_soon") {
    return { id: `demo-${slug}`, status: "error", message: "Ce lab n’est pas encore disponible.", demo: true };
  }
  return {
    id: `demo-${slug}`, status: "ready", url: "http://127.0.0.1:8080",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), demo: true,
    message: "Session simulée. Le service de lancement réel n’est pas connecté.",
  };
}

export async function stopLabSession(slug: string): Promise<LabSession> {
  return { id: `demo-${slug}`, status: "stopped", demo: true, message: "Session de démonstration arrêtée." };
}

export async function resetLabSession(slug: string): Promise<LabSession> {
  return { id: `demo-${slug}`, status: "ready", url: "http://127.0.0.1:8080", expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(), demo: true, message: "Session de démonstration réinitialisée." };
}

export async function requestLabHint(level: 1 | 2 | 3) {
  const hints: Record<1 | 2 | 3, string> = {
    1: "Compare le comportement du formulaire avec une entrée habituelle et une entrée qui sort du format attendu.",
    2: "Observe le message affiché quand l’application traite un caractère spécial.",
    3: "Demande-toi comment une requête de base de données peut réagir à une entrée qui en modifie la structure.",
  };
  return { level, text: hints[level], pointsPenalty: level * 10, demo: true };
}

export async function submitLabFlag(submittedFlag: string) {
  void submittedFlag;
  return { correct: false, pointsAwarded: 0, demo: true, message: "La vérification du flag est réservée au backend et n’est pas encore connectée." };
}

export const countries = [...new Set(leaderboard.map((entry) => entry.country))];
