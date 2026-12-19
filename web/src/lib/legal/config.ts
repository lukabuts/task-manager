import type { Locale, StorageConsentPreferences } from "@/types";

export const LEGAL_VERSIONS = {
  terms: "1.0.0",
  privacy: "1.0.0",
  cookies: "1.0.0",
  dataProtection: "1.0.0",
} as const;

export const LEGAL_EFFECTIVE_DATE = "2026-12-19";
export const LEGAL_MIN_AGE = 16;
export const LEGAL_CONTACT_EMAIL = "luka@lukabuts.site";
export const LEGAL_APP_URL = "https://task-manager.lukabuts.site";
export const PDPS_URL = "https://pdps.ge";

export const LEGAL_OPERATOR: Record<Locale, string> = {
  en: "Luka Butskhrikidze (Independent Developer — Personal Project)",
  ka: "ლუკა ბუცხრიკიძე (დამოუკიდებელი დეველოპერი — პირადი პროექტი)",
};

export const LEGAL_LOCATION: Record<Locale, string> = {
  en: "Tbilisi, Georgia",
  ka: "თბილისი, საქართველო",
};

export const STORAGE_CONSENT_KEY = "organizer_storage_prefs";
export const STORAGE_CONSENT_EVENT = "organizer:storage-consent-changed";
export const OPTIONAL_STORAGE_KEYS = [
  "organizer_theme",
  "organizer_appearance",
  "organizer_custom_vars",
] as const;

export interface StorageInventoryItem {
  name: string;
  storageType: "HTTP Cookie" | "localStorage";
  category: "necessary" | "preferences";
  provider: string;
  duration: Record<Locale, string>;
  attributes: Record<Locale, string>;
  purpose: Record<Locale, string>;
}

export const STORAGE_INVENTORY: StorageInventoryItem[] = [
  {
    name: "organizer_token",
    storageType: "HTTP Cookie",
    category: "necessary",
    provider: "Organizer",
    duration: {
      en: "Up to 30 days (cleared immediately on sign-out or deletion)",
      ka: "30 დღემდე (იშლება გამოსვლის ან ანგარიშის წაშლისთანავე)",
    },
    attributes: {
      en: "HttpOnly; Secure (production); SameSite=Lax",
      ka: "HttpOnly; Secure (პროდაქშენი); SameSite=Lax",
    },
    purpose: {
      en: "Keeps your authenticated workspace session active across requests.",
      ka: "ინარჩუნებს თქვენს ავტორიზებულ სესიას მოთხოვნებს შორის.",
    },
  },
  {
    name: "organizer_oauth_state",
    storageType: "HTTP Cookie",
    category: "necessary",
    provider: "Organizer",
    duration: {
      en: "10 minutes (cleared immediately after OAuth callback)",
      ka: "10 წუთი (იშლება OAuth დაბრუნებისთანავე)",
    },
    attributes: {
      en: "HttpOnly; Secure (production); SameSite=Lax; Path=/api/auth/oauth",
      ka: "HttpOnly; Secure (პროდაქშენი); SameSite=Lax; Path=/api/auth/oauth",
    },
    purpose: {
      en: "Protects optional Google and GitHub sign-in flows against CSRF using state and PKCE parameters.",
      ka: "იცავს Google-ისა და GitHub-ის ავტორიზაციას CSRF შეტევებისგან state და PKCE პარამეტრებით.",
    },
  },
  {
    name: "organizer_locale",
    storageType: "HTTP Cookie",
    category: "necessary",
    provider: "Organizer",
    duration: {
      en: "1 year",
      ka: "1 წელი",
    },
    attributes: {
      en: "SameSite=Lax; Path=/",
      ka: "SameSite=Lax; Path=/",
    },
    purpose: {
      en: "Routes pages to your selected interface language (English or Georgian).",
      ka: "გადამისამართებას აკეთებს თქვენს არჩეულ ენაზე (ინგლისური ან ქართული).",
    },
  },
  {
    name: "organizer_storage_prefs",
    storageType: "localStorage",
    category: "necessary",
    provider: "Organizer",
    duration: {
      en: "Until cleared or policy version changes",
      ka: "ბრაუზერის მეხსიერების გასუფთავებამდე ან ვერსიის შეცვლამდე",
    },
    attributes: {
      en: "First-party browser storage",
      ka: "პირველი მხარის ბრაუზერის მეხსიერება",
    },
    purpose: {
      en: "Records your browser storage preference choice, version, timestamp, and Global Privacy Control (GPC) status.",
      ka: "ინახავს ბრაუზერის მეხსიერების პარამეტრების არჩევანს, ვერსიას, დროსა და GPC სტატუსს.",
    },
  },
  {
    name: "organizer_theme",
    storageType: "localStorage",
    category: "preferences",
    provider: "Organizer",
    duration: {
      en: "Until cleared or disabled in Storage Preferences",
      ka: "გასუფთავებამდე ან მეხსიერების პარამეტრებში გამორთვამდე",
    },
    attributes: {
      en: "First-party browser storage (optional cache)",
      ka: "პირველი მხარის ბრაუზერის მეხსიერება (არასავალდებულო)",
    },
    purpose: {
      en: "Caches your light, dark, or system theme locally to avoid a flash of the wrong theme on reload.",
      ka: "ინახავს ნათელი, მუქი ან სისტემური თემის ქეშს გვერდის ჩატვირთვისას ციმციმის თავიდან ასაცილებლად.",
    },
  },
  {
    name: "organizer_appearance",
    storageType: "localStorage",
    category: "preferences",
    provider: "Organizer",
    duration: {
      en: "Until cleared or disabled in Storage Preferences",
      ka: "გასუფთავებამდე ან მეხსიერების პარამეტრებში გამორთვამდე",
    },
    attributes: {
      en: "First-party browser storage (optional cache)",
      ka: "პირველი მხარის ბრაუზერის მეხსიერება (არასავალდებულო)",
    },
    purpose: {
      en: "Caches your chosen color palette, font, text size, corner shape, surface style, and interface density.",
      ka: "ინახავს ფერთა პალიტრის, შრიფტის, ტექსტის ზომის, კუთხეების ფორმისა და სიმჭიდროვის ქეშს.",
    },
  },
  {
    name: "organizer_custom_vars",
    storageType: "localStorage",
    category: "preferences",
    provider: "Organizer",
    duration: {
      en: "Until cleared or disabled in Storage Preferences",
      ka: "გასუფთავებამდე ან მეხსიერების პარამეტრებში გამორთვამდე",
    },
    attributes: {
      en: "First-party browser storage (optional cache)",
      ka: "პირველი მხარის ბრაუზერის მეხსიერება (არასავალდებულო)",
    },
    purpose: {
      en: "Caches computed CSS color variables when you choose a custom seed color palette.",
      ka: "ინახავს გამოთვლილ CSS ფერად ცვლადებს საკუთარი ფერთა პალიტრის არჩევისას.",
    },
  },
];

export interface RetentionScheduleItem {
  category: Record<Locale, string>;
  duration: Record<Locale, string>;
  trigger: Record<Locale, string>;
  reason: Record<Locale, string>;
}

export const RETENTION_SCHEDULE: RetentionScheduleItem[] = [
  {
    category: {
      en: "Active account profile, tasks, groups, labels & comments",
      ka: "აქტიური პროფილი, დავალებები, ჯგუფები, თეგები და კომენტარები",
    },
    duration: {
      en: "While account remains active",
      ka: "ანგარიშის აქტიურობის პერიოდში",
    },
    trigger: {
      en: "Deleted by you or upon account closure",
      ka: "იშლება თქვენს მიერ ან ანგარიშის გაუქმებისას",
    },
    reason: {
      en: "Providing the task workspace you requested",
      ka: "მოთხოვნილი სამუშაო სივრცის უზრუნველყოფა",
    },
  },
  {
    category: {
      en: "Sanctum authentication session tokens",
      ka: "Sanctum ავტორიზაციის სესიის ტოკენები",
    },
    duration: {
      en: "Up to 30 days (revoked immediately on sign-out or deletion)",
      ka: "30 დღემდე (უქმდება გამოსვლის ან წაშლისთანავე)",
    },
    trigger: {
      en: "Sign-out, token revocation, or account deletion",
      ka: "გამოსვლა, ტოკენის გაუქმება ან ანგარიშის წაშლა",
    },
    reason: {
      en: "Keeping your account signed in securely",
      ka: "უსაფრთხო ავტორიზაციის შენარჩუნება",
    },
  },
  {
    category: {
      en: "OAuth CSRF/PKCE state cookie",
      ka: "OAuth CSRF/PKCE state ქუქი",
    },
    duration: {
      en: "Maximum 10 minutes",
      ka: "მაქსიმუმ 10 წუთი",
    },
    trigger: {
      en: "Callback completion or expiration",
      ka: "ავტორიზაციის დასრულება ან ვადის გასვლა",
    },
    reason: {
      en: "Preventing login CSRF and code interception",
      ka: "CSRF და კოდის ჩაჭრის პრევენცია",
    },
  },
  {
    category: {
      en: "Legal acceptance & consent audit records",
      ka: "სამართლებრივი თანხმობის აუდიტის ჩანაწერები",
    },
    duration: {
      en: "While account exists (cascade-deleted on account erasure)",
      ka: "ანგარიშის არსებობის განმავლობაში (იშლება ანგარიშის წაშლისას)",
    },
    trigger: {
      en: "Account deletion",
      ka: "ანგარიშის წაშლა",
    },
    reason: {
      en: "Demonstrating informed acceptance of Terms and Privacy Notice",
      ka: "პირობებისა და შეტყობინების გაცნობის დადასტურება",
    },
  },
  {
    category: {
      en: "Server access, error & admin security audit logs",
      ka: "სერვერის, შეცდომებისა და უსაფრთხოების აუდიტის ჟურნალები",
    },
    duration: {
      en: "Short operational rolling retention (typically 30–90 days)",
      ka: "მოკლევადიანი როტაციული შენახვა (როგორც წესი 30–90 დღე)",
    },
    trigger: {
      en: "Log rotation and cleanup",
      ka: "ჟურნალების როტაცია და გასუფთავება",
    },
    reason: {
      en: "Debugging, rate limiting, and preventing abuse",
      ka: "დიაგნოსტიკა, ლიმიტირება და ბოროტად გამოყენების პრევენცია",
    },
  },
  {
    category: {
      en: "Account erasure (tasks, profile photo, sessions, invites)",
      ka: "ანგარიშის სრული წაშლა (დავალებები, ფოტო, სესიები, მოწვევები)",
    },
    duration: {
      en: "Immediate removal from active database and disk",
      ka: "მყისიერი წაშლა აქტიური ბაზიდან და დისკიდან",
    },
    trigger: {
      en: "Self-service deletion in Settings or manual email request",
      ka: "პარამეტრებიდან წაშლა ან ელფოსტით მოთხოვნა",
    },
    reason: {
      en: "Fulfilling the right to erasure",
      ka: "წაშლის უფლების შესრულება",
    },
  },
];

export interface LawfulBasisItem {
  activity: Record<Locale, string>;
  data: Record<Locale, string>;
  basis: Record<Locale, string>;
}

export const LAWFUL_BASES: LawfulBasisItem[] = [
  {
    activity: {
      en: "Account registration, sign-in & workspace hosting",
      ka: "რეგისტრაცია, შესვლა და სამუშაო სივრცის მუშაობა",
    },
    data: {
      en: "Name, email, password hash (bcrypt), locale, theme & preferences",
      ka: "სახელი, ელფოსტა, პაროლის ჰეში (bcrypt), ენა, თემა და პარამეტრები",
    },
    basis: {
      en: "Contract performance (Georgian PDP Law Art. 5; GDPR Art. 6(1)(b))",
      ka: "ხელშეკრულების შესრულება (საქ. კანონი მუხლი 5; GDPR მუხლი 6(1)(b))",
    },
  },
  {
    activity: {
      en: "Tasks, groups, role-based collaboration & invitations",
      ka: "დავალებები, ჯგუფები, როლებზე დაფუძნებული თანამშრომლობა და მოწვევები",
    },
    data: {
      en: "Task titles/descriptions, subtasks, comments, labels, invitee email, roles, activity log",
      ka: "დავალების სათაური/აღწერა, ქვედავალებები, კომენტარები, თეგები, მოწვევის ელფოსტა, როლები",
    },
    basis: {
      en: "Contract performance (Georgian PDP Law Art. 5; GDPR Art. 6(1)(b))",
      ka: "ხელშეკრულების შესრულება (საქ. კანონი მუხლი 5; GDPR მუხლი 6(1)(b))",
    },
  },
  {
    activity: {
      en: "Security, rate limiting, CSRF defense & abuse prevention",
      ka: "უსაფრთხოება, მოთხოვნების ლიმიტირება, CSRF დაცვა და ბოროტად გამოყენების პრევენცია",
    },
    data: {
      en: "IP address (via Cloudflare forwarding), user-agent, session token hashes, auth denial logs",
      ka: "IP მისამართი (Cloudflare-ის გავლით), user-agent, ტოკენის ჰეშები, ავტორიზაციის უარყოფის ლოგები",
    },
    basis: {
      en: "Legitimate interest (Georgian PDP Law Art. 5; GDPR Art. 6(1)(f))",
      ka: "ლეგიტიმური ინტერესი (საქ. კანონი მუხლი 5; GDPR მუხლი 6(1)(f))",
    },
  },
  {
    activity: {
      en: "Optional profile photo, Google/GitHub OAuth & browser UI cache",
      ka: "არასავალდებულო ფოტო, Google/GitHub OAuth და ბრაუზერის ვიზუალური ქეში",
    },
    data: {
      en: "Uploaded image, OAuth ID/email/name/avatar, localStorage appearance keys",
      ka: "ატვირთული სურათი, OAuth ID/ელფოსტა/სახელი/ავატარი, localStorage იერსახის გასაღებები",
    },
    basis: {
      en: "Consent / explicit user action (Georgian PDP Law Art. 5; GDPR Art. 6(1)(a))",
      ka: "თანხმობა / მომხმარებლის მკაფიო მოქმედება (საქ. კანონი მუხლი 5; GDPR მუხლი 6(1)(a))",
    },
  },
];

export interface InfrastructureItem {
  provider: string;
  role: Record<Locale, string>;
  data: Record<Locale, string>;
  location: Record<Locale, string>;
  safeguard: Record<Locale, string>;
}

export const INFRASTRUCTURE_REGISTER: InfrastructureItem[] = [
  {
    provider: "Self-Hosted Local Server (Organizer Operator)",
    role: {
      en: "Primary application server, MySQL database & uploaded profile photo storage",
      ka: "ძირითადი აპლიკაციის სერვერი, MySQL ბაზა და პროფილის ფოტოების საცავი",
    },
    data: {
      en: "Account profile, tasks, groups, comments, labels, consent logs, uploaded avatars",
      ka: "პროფილი, დავალებები, ჯგუფები, კომენტარები, თეგები, თანხმობის ლოგები, ფოტოები",
    },
    location: {
      en: "Tbilisi, Georgia",
      ka: "თბილისი, საქართველო",
    },
    safeguard: {
      en: "Direct operator control, HTTPS/HSTS, rate limiting, bcrypt & Sanctum hashed tokens",
      ka: "ოპერატორის პირდაპირი კონტროლი, HTTPS/HSTS, rate limiting, bcrypt და Sanctum ჰეშირება",
    },
  },
  {
    provider: "Cloudflare, Inc.",
    role: {
      en: "Reverse proxy, TLS termination, DDoS protection & edge routing",
      ka: "რევერს-პროქსი, TLS დაშიფვრა, DDoS დაცვა და ტრაფიკის მარშრუტიზაცია",
    },
    data: {
      en: "Network metadata, client IP (CF-Connecting-IP), country header, transient HTTP traffic",
      ka: "ქსელური მეტამონაცემები, IP (CF-Connecting-IP), ქვეყნის ჰედერი, დროებითი HTTP ტრაფიკი",
    },
    location: {
      en: "Global edge network / United States",
      ka: "გლობალური ქსელი / აშშ",
    },
    safeguard: {
      en: "Standard edge transport encryption & Cloudflare privacy/security framework",
      ka: "სტანდარტული სატრანსპორტო დაშიფვრა და Cloudflare-ის უსაფრთხოების პოლიტიკა",
    },
  },
  {
    provider: "Google LLC (Optional OAuth)",
    role: {
      en: "Federated sign-in only if you choose Continue with Google",
      ka: "ავტორიზაცია მხოლოდ მაშინ, თუ აირჩევთ Google-ით გაგრძელებას",
    },
    data: {
      en: "Google subject ID, verified email, display name, profile photo URL (scopes: openid email profile)",
      ka: "Google ID, დადასტურებული ელფოსტა, სახელი, ფოტოს ბმული (უფლებები: openid email profile)",
    },
    location: {
      en: "Global / United States (controlled by Google)",
      ka: "გლობალური / აშშ (მართავს Google)",
    },
    safeguard: {
      en: "User-initiated OAuth 2.0 / OIDC with PKCE (S256) and minimal scopes",
      ka: "მომხმარებლის ინიცირებული OAuth 2.0 / OIDC PKCE (S256) და მინიმალური წვდომით",
    },
  },
  {
    provider: "GitHub, Inc. (Optional OAuth)",
    role: {
      en: "Federated sign-in only if you choose Continue with GitHub",
      ka: "ავტორიზაცია მხოლოდ მაშინ, თუ აირჩევთ GitHub-ით გაგრძელებას",
    },
    data: {
      en: "GitHub user ID, verified email, display name/login, avatar URL (scopes: read:user user:email)",
      ka: "GitHub ID, დადასტურებული ელფოსტა, სახელი/ლოგინი, ავატარის ბმული (უფლებები: read:user user:email)",
    },
    location: {
      en: "Global / United States (controlled by GitHub)",
      ka: "გლობალური / აშშ (მართავს GitHub)",
    },
    safeguard: {
      en: "User-initiated OAuth 2.0 with CSRF state verification and minimal scopes",
      ka: "მომხმარებლის ინიცირებული OAuth 2.0 CSRF state შემოწმებით და მინიმალური წვდომით",
    },
  },
];

export function detectGpcSignal(): boolean {
  if (typeof navigator === "undefined") return false;
  return Boolean(
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  );
}

export function readStorageConsent(): StorageConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StorageConsentPreferences>;
    if (
      typeof parsed?.preferences !== "boolean" ||
      parsed.version !== LEGAL_VERSIONS.cookies
    ) {
      return null;
    }
    return {
      version: parsed.version,
      necessary: true,
      preferences: parsed.preferences,
      gpcDetected: Boolean(parsed.gpcDetected),
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function isOptionalStorageAllowed(): boolean {
  if (typeof window === "undefined") return true;
  const prefs = readStorageConsent();
  if (!prefs) return true;
  return prefs.preferences;
}

export function clearOptionalLocalStorage(): void {
  if (typeof window === "undefined") return;
  try {
    for (const key of OPTIONAL_STORAGE_KEYS) {
      window.localStorage.removeItem(key);
    }
    window.dispatchEvent(new CustomEvent(STORAGE_CONSENT_EVENT));
  } catch {
    // ignore storage access errors
  }
}

export function saveStorageConsent(
  preferences: boolean
): StorageConsentPreferences {
  const record: StorageConsentPreferences = {
    version: LEGAL_VERSIONS.cookies,
    necessary: true,
    preferences,
    gpcDetected: detectGpcSignal(),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_CONSENT_KEY, JSON.stringify(record));
      if (!preferences) {
        for (const key of OPTIONAL_STORAGE_KEYS) {
          window.localStorage.removeItem(key);
        }
      }
      window.dispatchEvent(
        new CustomEvent(STORAGE_CONSENT_EVENT, { detail: record })
      );
    } catch {
      // ignore storage access errors
    }
  }

  return record;
}
