import type { Locale } from "@/types";
import {
  LEGAL_APP_URL,
  LEGAL_CONTACT_EMAIL,
  LEGAL_EFFECTIVE_DATE,
  LEGAL_LOCATION,
  LEGAL_MIN_AGE,
  LEGAL_OPERATOR,
  LEGAL_VERSIONS,
  PDPS_URL,
} from "./config";

export type LegalDocSlug = "privacy" | "terms" | "cookies" | "data-protection";
export type LegalTableKey =
  | "storage"
  | "retention"
  | "lawfulBases"
  | "infrastructure";

export interface LegalSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    tone: "info" | "warning";
    title: string;
    body: string;
  };
  tableKey?: LegalTableKey;
}

export interface LegalDocument {
  slug: LegalDocSlug;
  title: string;
  shortTitle: string;
  subtitle: string;
  version: string;
  effectiveDate: string;
  summaryPoints: string[];
  callout?: {
    tone: "info" | "warning";
    title: string;
    body: string;
  };
  sections: LegalSection[];
}

export const LEGAL_DOC_SLUGS: LegalDocSlug[] = [
  "privacy",
  "terms",
  "cookies",
  "data-protection",
];

const enDocuments: Record<LegalDocSlug, LegalDocument> = {
  privacy: {
    slug: "privacy",
    title: "Privacy Notice",
    shortTitle: "Privacy",
    subtitle:
      "Plain-language disclosure explaining exactly what personal data Organizer collects, why it is processed, where it lives, and how you exercise your privacy rights.",
    version: LEGAL_VERSIONS.privacy,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "Organizer is a free, non-commercial personal project — we never sell data, show ads, or run third-party analytics trackers.",
      "Your data is stored on a self-hosted server in Tbilisi, Georgia, routed through Cloudflare for HTTPS security, with optional Google/GitHub sign-in.",
      "You can download a complete JSON copy of your personal data or permanently erase your account at any time in Settings.",
    ],
    callout: {
      tone: "info",
      title: "Personal Project Transparency Notice",
      body: "Organizer is a free personal/hobby and portfolio application operated by an independent developer (not a registered company, not monetized). Please avoid storing highly sensitive regulated data such as medical records, payment card details, or government ID numbers.",
    },
    sections: [
      {
        id: "controller",
        heading: "1. Who Controls Your Personal Data",
        paragraphs: [
          `The data controller responsible for processing personal data through Organizer (${LEGAL_APP_URL}) is ${LEGAL_OPERATOR.en}, located in ${LEGAL_LOCATION.en}.`,
          `For any privacy question, data export, correction, deletion request, or complaint, contact: ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
      {
        id: "data-collected",
        heading: "2. Personal Data We Collect",
        paragraphs: [
          "We follow strict data minimization and only collect information directly required to run your workspace and protect the service:",
        ],
        bullets: [
          "Account details: full name, email address, securely hashed password (bcrypt, omitted for OAuth-only accounts), preferred interface language (English or Georgian), and theme/appearance preferences.",
          "Optional profile photo: an image you choose to upload (PNG, JPG, or WebP, max 2 MB), stored locally under /storage/profile_images.",
          "Optional OAuth sign-in data (Google or GitHub): only when you explicitly click Continue with Google or GitHub — provider user ID, verified email address, display name, and avatar URL.",
          "Workspace content: personal and group tasks, descriptions, subtasks, comments, labels, groups, roles, activity history, and email addresses you invite to a group.",
          "Security & session records: Sanctum session token hashes, expiration/last-used timestamps, IP address (forwarded by Cloudflare via CF-Connecting-IP), user-agent string, and authentication denial logs.",
          "Legal acceptance audit logs: timestamp, document version, action (accepted/acknowledged), source, locale, IP address, and user-agent recorded when you accept the Terms of Use and acknowledge this Privacy Notice.",
        ],
      },
      {
        id: "never-collected",
        heading: "3. Data We Never Collect or Use",
        paragraphs: [
          "To stay honest and minimal, Organizer deliberately does NOT collect or run any of the following:",
        ],
        bullets: [
          "No advertising trackers, retargeting pixels, or behavioral profiling.",
          "No third-party analytics SDKs (such as Google Analytics, Hotjar, or Mixpanel).",
          "No payment card, billing, or bank account details (the app is free and non-monetized).",
          "No sale, rental, or commercial brokerage of personal data.",
          "No automated decision-making or profiling producing legal or similarly significant effects.",
          "No third-party font CDN requests — all English and Georgian fonts are self-hosted with the app.",
        ],
      },
      {
        id: "lawful-bases",
        heading: "4. Purposes & Lawful Bases for Processing",
        paragraphs: [
          "Under the Law of Georgia on Personal Data Protection (adopted June 2023, in force March 1, 2024) and the EU GDPR (Articles 6 and 13), each processing activity relies on a specific legal basis — we do not bundle Privacy Notice acknowledgement as fake consent for everything:",
        ],
        tableKey: "lawfulBases",
      },
      {
        id: "sharing",
        heading: "5. Team Visibility & Invitee Emails",
        paragraphs: [
          "Personal tasks are visible only to your account (and strictly restricted administrator maintenance access when necessary for support, security, or abuse handling). Tasks placed inside a shared Group are visible to members of that group according to their assigned role (Owner, Admin, Member, or Viewer).",
          "If you invite someone to a group using their email address, you confirm that you have a legitimate reason to share that email for collaboration and that they expect the invitation.",
        ],
      },
      {
        id: "infrastructure",
        heading: "6. Infrastructure, Third Parties & International Transfers",
        paragraphs: [
          "Organizer stores primary application records locally in Tbilisi, Georgia. Certain security and optional sign-in functions involve external providers listed below. When network traffic passes through Cloudflare or you initiate Google/GitHub OAuth, limited metadata or authentication data may be processed outside Georgia under each provider's security and privacy terms.",
        ],
        tableKey: "infrastructure",
      },
      {
        id: "retention",
        heading: "7. Data Retention & Immediate Erasure",
        paragraphs: [
          "We keep personal data only for as long as necessary to provide your workspace or protect the server against abuse:",
        ],
        tableKey: "retention",
      },
      {
        id: "rights",
        heading: "8. Your Personal Data Rights & Response Timelines",
        paragraphs: [
          "Under Chapter III of the Law of Georgia on Personal Data Protection and EU GDPR Articles 15–22, you have the following rights:",
        ],
        bullets: [
          "Right to be informed and access: inspect what data is processed and download a machine-readable JSON export anytime from Settings → Privacy & Data.",
          "Right to rectification: edit your name, email, photo, language, appearance, and task records directly in your workspace.",
          "Right to erasure: permanently delete your account, tasks, owned groups, comments, uploaded profile photo, active sessions, OAuth links, and invitations in Settings → Security → Delete Account.",
          "Right to data portability: export your structured JSON archive with zero paywalls or lock-in.",
          "Right to restrict processing, object, or withdraw consent: revoke optional OAuth connections, disable optional browser UI storage, or request restriction by emailing us.",
          "Response deadline: we respond to manual privacy requests within 10 business days (extendable by up to 10 additional business days in complex cases with advance notice), matching Georgian law and outperforming the 30-day GDPR ceiling.",
        ],
        callout: {
          tone: "info",
          title: "Right to Lodge a Complaint",
          body: `If you believe your personal data rights have been infringed, you may contact us directly at ${LEGAL_CONTACT_EMAIL}, or submit a complaint to the Personal Data Protection Service of Georgia (PDPS) at ${PDPS_URL} — or to your local EU/UK data protection supervisory authority if applicable.`,
        },
      },
      {
        id: "children",
        heading: "9. Minimum Age & Children's Privacy",
        paragraphs: [
          `Organizer is intended only for individuals who are at least ${LEGAL_MIN_AGE} years old — aligning with the minimum age for independent digital consent under the Law of Georgia on Personal Data Protection and GDPR Article 8 defaults. We do not knowingly collect personal data from children under ${LEGAL_MIN_AGE}. If you believe a minor under ${LEGAL_MIN_AGE} has created an account, email ${LEGAL_CONTACT_EMAIL} and we will delete the account promptly.`,
        ],
      },
      {
        id: "updates",
        heading: "10. Updates to This Privacy Notice",
        paragraphs: [
          "Whenever material changes are made to how data is collected or processed, we increment the document version and update the effective date. Existing signed-in users will be asked to review and acknowledge the updated Privacy Notice before continuing to use the workspace.",
        ],
      },
    ],
  },

  terms: {
    slug: "terms",
    title: "Terms of Use & Acceptable Use",
    shortTitle: "Terms",
    subtitle:
      "Clear, fair rules governing use of Organizer — honestly reflecting that this is a free, non-monetized personal project provided as-is.",
    version: LEGAL_VERSIONS.terms,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      `You must be at least ${LEGAL_MIN_AGE} years old and provide accurate account details to register.`,
      "You keep full ownership of your tasks, comments, and content; you grant only the limited technical permission needed to store and display them to you and your group.",
      "Because Organizer is a free personal hobby project, it is provided 'as is' with no commercial SLA or uptime guarantee — export important data anytime.",
    ],
    callout: {
      tone: "warning",
      title: "Non-Commercial Hobby Project — No Commercial SLA",
      body: "Organizer is free, unmonetized, and maintained as a personal project. Features may change, pause, or be retired, and the service should not be relied upon as the sole backup for mission-critical business or legally regulated records.",
    },
    sections: [
      {
        id: "acceptance",
        heading: "1. Agreement & Eligibility",
        paragraphs: [
          `By creating an account or accessing Organizer (${LEGAL_APP_URL}), you agree to these Terms of Use operated by ${LEGAL_OPERATOR.en} (${LEGAL_CONTACT_EMAIL}).`,
          `You confirm that you are at least ${LEGAL_MIN_AGE} years old (or legally permitted under applicable local law with verified guardian consent where required). If you do not agree with these terms, please do not register or use the workspace.`,
        ],
      },
      {
        id: "account-security",
        heading: "2. Account Responsibilities & Security",
        paragraphs: [
          "You are responsible for keeping your password and connected OAuth accounts secure and for actions taken under your account. Do not share credentials with others or attempt to bypass authentication, admin isolation, or rate limits.",
          "If you suspect unauthorized access, sign out from your devices, update your password, disconnect compromised OAuth links, and notify us at " +
            LEGAL_CONTACT_EMAIL +
            ".",
        ],
      },
      {
        id: "ownership",
        heading: "3. Your Content & Limited Operational License",
        paragraphs: [
          "You retain 100% ownership of all tasks, descriptions, subtasks, comments, labels, and profile photos you submit to Organizer.",
          "You grant the operator only a limited, revocable, non-exclusive license to store, back up, process, and display that content strictly as required to operate Organizer for you and the group members you authorize. This license ends when you delete the content or close your account.",
        ],
      },
      {
        id: "groups",
        heading: "4. Group Workspaces & Role Permissions",
        paragraphs: [
          "Organizer supports four group roles: Owner, Admin, Member, and Viewer. Owners and Admins control invitations, member roles, and group deletion. When inviting others by email, ensure you have permission to invite them.",
          "Deleting your account deletes groups you own together with their tasks and comments, so transfer important team data or export it beforehand.",
        ],
      },
      {
        id: "acceptable-use",
        heading: "5. Acceptable Use Rules",
        paragraphs: ["You agree not to use Organizer to:"],
        bullets: [
          "Store or share illegal, abusive, harassing, defamatory, infringing, or harmful material.",
          "Send unsolicited spam invitations to people who do not expect them.",
          "Upload malware, exploit vulnerabilities, scrape data, or conduct denial-of-service or brute-force attacks.",
          "Upload highly sensitive regulated personal data (such as medical records, payment card data, passwords/API secrets, or national ID numbers).",
          "Impersonate another person or attempt unauthorized access to another user's workspace or the administrator panel.",
        ],
      },
      {
        id: "availability",
        heading: "6. Free Service, Changes & Discontinuation",
        paragraphs: [
          "Organizer is offered free of charge without subscriptions, billing, or hidden fees. As an independent personal project, features may be modified, paused for maintenance, or discontinued.",
          "Whenever reasonably possible before any planned permanent shutdown, we will display an advance in-app notice so you can download your JSON export from Settings → Privacy & Data.",
        ],
      },
      {
        id: "termination",
        heading: "7. Suspension & Termination",
        paragraphs: [
          "You may stop using Organizer and permanently delete your account at any time in Settings → Security.",
          "The operator may suspend or remove accounts that violate these Acceptable Use rules, threaten server security, or abuse the infrastructure. Even while suspended, you may contact " +
            LEGAL_CONTACT_EMAIL +
            " to request a copy of or deletion of your personal data.",
        ],
      },
      {
        id: "liability",
        heading: "8. Disclaimers & Limitation of Liability",
        paragraphs: [
          "To the maximum extent permitted by applicable law, Organizer is provided 'AS IS' and 'AS AVAILABLE' without warranties of uninterrupted availability, fitness for a particular purpose, or error-free operation.",
          "Nothing in these Terms limits or excludes any statutory privacy, consumer, or liability rights that cannot lawfully be waived under the Laws of Georgia or mandatory laws of your country of residence.",
        ],
      },
      {
        id: "governing-law",
        heading: "9. Governing Law & Jurisdiction",
        paragraphs: [
          "These Terms are governed by the Laws of Georgia. Any dispute that cannot be resolved amicably will be subject to the competent courts of Tbilisi, Georgia, without prejudice to mandatory consumer or personal data protection rights in your home jurisdiction.",
        ],
      },
    ],
  },

  cookies: {
    slug: "cookies",
    title: "Cookie & Browser Storage Policy",
    shortTitle: "Cookies",
    subtitle:
      "A complete, verified inventory of every HTTP cookie and localStorage key Organizer sets — zero ad trackers, zero analytics cookies.",
    version: LEGAL_VERSIONS.cookies,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "Only 3 strictly necessary HTTP cookies and 1 preference-choice key are required for authentication, OAuth security, and EN/KA language routing.",
      "Optional browser UI cache keys (theme, palette, font, density) can be turned off anytime using the controls below.",
      "Organizer uses zero advertising cookies, zero analytics pixels, and self-hosts all fonts locally.",
    ],
    sections: [
      {
        id: "overview",
        heading: "1. What Browser Storage We Use",
        paragraphs: [
          "Cookies are small text files stored by your browser when visiting a website. Browser localStorage keeps simple key-value preferences inside your browser tab/device without sending them on every HTTP request.",
          "Organizer keeps browser storage minimal and transparent. You can inspect every single cookie and localStorage key actually used by the application in the table below.",
        ],
      },
      {
        id: "inventory",
        heading: "2. Exact Cookie & localStorage Inventory",
        paragraphs: [
          "Every key below has been audited directly against the Organizer source code:",
        ],
        tableKey: "storage",
      },
      {
        id: "no-trackers",
        heading: "3. Zero Advertising, Zero Analytics & Self-Hosted Fonts",
        paragraphs: [
          "Organizer sets no advertising cookies, no cross-site tracking identifiers, and no analytics cookies. All English and Georgian fonts are compiled and self-hosted under /_next/static/media/, so loading a page does not leak your IP address to external font CDNs.",
          "Note on edge security: because traffic passes through Cloudflare for HTTPS and DDoS mitigation, Cloudflare may set strictly necessary security cookies (such as __cf_bm) when evaluating automated threats.",
        ],
      },
      {
        id: "gpc",
        heading: "4. Global Privacy Control (GPC) & Equal-Choice Controls",
        paragraphs: [
          "We detect and respect the browser Global Privacy Control (GPC) signal. Because Organizer never sells or shares personal data for cross-context behavioral advertising, GPC compliance is built in by default — and your detected GPC status is displayed in the storage preference controls.",
          "You can choose 'Essential only' or 'Accept preferences' with equal prominence, or disable optional UI preference caching anytime without losing access to your workspace (your saved server-side profile theme still works once signed in).",
        ],
      },
      {
        id: "manage",
        heading: "5. Managing or Clearing Storage in Your Browser",
        paragraphs: [
          "In addition to the built-in Cookie & Storage Preferences modal above, you can clear or block cookies and localStorage via your browser settings. Blocking strictly necessary cookies (especially organizer_token and organizer_oauth_state) will prevent sign-in from working.",
        ],
      },
    ],
  },

  "data-protection": {
    slug: "data-protection",
    title: "Personal Data Protection, Security & Legal Notice",
    shortTitle: "Data Protection",
    subtitle:
      "Technical and organizational safeguards, infrastructure register, 72-hour security incident protocol, vulnerability reporting, and operator imprint.",
    version: LEGAL_VERSIONS.dataProtection,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "Aligned with the Law of Georgia on Personal Data Protection (in force March 1, 2024) and core GDPR security principles.",
      "Security controls include HTTPS/HSTS, CSP, HttpOnly cookies, OAuth PKCE S256, bcrypt password hashing, rate limits, and passwordless admin OAuth isolation.",
      "Security incidents posing substantial risk trigger notification to PDPS within 72 hours and affected users without undue delay.",
    ],
    sections: [
      {
        id: "toms",
        heading: "1. Technical & Organizational Security Measures",
        paragraphs: [
          "Even as a free personal project, Organizer applies defense-in-depth engineering controls verified directly in the production stack:",
        ],
        bullets: [
          "Transport & headers: HTTPS via Cloudflare, Strict-Transport-Security (HSTS), Content-Security-Policy (CSP), X-Frame-Options: SAMEORIGIN, X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, and Permissions-Policy disabling camera, microphone, geolocation, and payment APIs.",
          "Authentication hardening: bcrypt password hashing, Sanctum bearer tokens stored as SHA-256 hashes, HttpOnly + SameSite=Lax cookies (Secure in production), and login/register brute-force throttling in both Laravel and Nginx.",
          "OAuth security: Google sign-in uses Authorization Code + PKCE (S256) with CSRF state validation and verified email checks; GitHub validates CSRF state and verified email lookup.",
          "Role-based access control & isolation: group permissions (Owner, Admin, Member, Viewer) enforced server-side; personal tasks isolated per user; single-admin panel strictly restricted to passwordless OAuth with audit logging.",
          "Data minimization & safe erasure: account deletion transactionally removes tokens, sessions, reset tokens, invitations, tasks, owned groups, consents, and the uploaded profile photo file from disk.",
        ],
      },
      {
        id: "subprocessors",
        heading: "2. Infrastructure & External Providers Register",
        paragraphs: [
          "Below is the complete list of infrastructure and optional sign-in providers that touch traffic or data:",
        ],
        tableKey: "infrastructure",
      },
      {
        id: "breach",
        heading: "3. 72-Hour Data Breach Notification Protocol",
        paragraphs: [
          "In accordance with the Law of Georgia on Personal Data Protection and GDPR Articles 33–34, if a personal data security incident is discovered that is likely to pose a significant threat to the rights and freedoms of individuals:",
        ],
        bullets: [
          "Immediate containment: revoke compromised tokens/keys, block malicious traffic, and preserve forensic logs.",
          "Supervisory authority notice: notify the Personal Data Protection Service of Georgia (PDPS — " +
            PDPS_URL +
            ") in writing or electronically no later than 72 hours after becoming aware of the incident.",
          "User notification: inform affected users clearly and without undue delay if the breach poses a high risk, describing what happened, likely impact, and protective steps.",
        ],
      },
      {
        id: "vulnerability",
        heading: "4. Responsible Vulnerability Disclosure",
        paragraphs: [
          `If you discover a security bug or privacy issue in Organizer, please report it responsibly to ${LEGAL_CONTACT_EMAIL} before public disclosure. Avoid accessing, modifying, or deleting other users' data during testing. We aim to acknowledge reports promptly and remediate verified issues as quickly as possible.`,
        ],
      },
      {
        id: "imprint",
        heading: "5. Operator Imprint & Legal Notice",
        paragraphs: [
          `Application Name: Organizer (${LEGAL_APP_URL})`,
          `Operator: ${LEGAL_OPERATOR.en}`,
          `Location: ${LEGAL_LOCATION.en}`,
          `Legal Status: Free, non-commercial personal hobby & portfolio project (not a registered company; no VAT number or paid subscriptions).`,
          `Privacy, Legal & Security Contact: ${LEGAL_CONTACT_EMAIL}`,
          `Supervisory Authority (Georgia): Personal Data Protection Service of Georgia (PDPS) — ${PDPS_URL}`,
          `Governing Law: Laws of Georgia (competent courts of Tbilisi, Georgia), preserving non-waivable statutory rights under applicable law.`,
          "Template Notice: These documents are carefully drafted for a personal project and do not constitute formal legal advice from a retained law firm. If Organizer later becomes a commercial company or processes payments, consult qualified legal counsel.",
        ],
      },
    ],
  },
};

const kaDocuments: Record<LegalDocSlug, LegalDocument> = {
  privacy: {
    slug: "privacy",
    title: "კონფიდენციალურობის შეტყობინება",
    shortTitle: "კონფიდენციალურობა",
    subtitle:
      "მარტივი და გასაგები განმარტება იმის შესახებ, თუ რა პერსონალურ მონაცემებს აგროვებს ორგანიზატორი, რატომ ამუშავებს მათ, სად ინახება და როგორ შეგიძლიათ გამოიყენოთ თქვენი უფლებები.",
    version: LEGAL_VERSIONS.privacy,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "ორგანიზატორი უფასო, არაკომერციული პირადი პროექტია — მონაცემებს არასდროს ვყიდით, არ ვუშვებთ რეკლამას და არ ვიყენებთ მესამე მხარის ანალიტიკურ თრექერებს.",
      "მონაცემები ინახება თბილისში განთავსებულ საკუთარ სერვერზე, Cloudflare-ის HTTPS დაცვით და Google/GitHub-ის არასავალდებულო ავტორიზაციით.",
      "ნებისმიერ დროს შეგიძლიათ ჩამოტვირთოთ თქვენი მონაცემების JSON ასლი ან სამუდამოდ წაშალოთ ანგარიში პარამეტრებიდან.",
    ],
    callout: {
      tone: "info",
      title: "პირადი პროექტის გამჭვირვალობის შეტყობინება",
      body: "ორგანიზატორი არის დამოუკიდებელი დეველოპერის უფასო პირადი/პორტფოლიო პროექტი (არ არის რეგისტრირებული კომპანია და არ არის მონეტიზებული). გთხოვთ, ნუ შეინახავთ განსაკუთრებულად სენსიტიურ მონაცემებს (სამედიცინო ჩანაწერები, საბანკო ბარათები, პირადობის ნომრები).",
    },
    sections: [
      {
        id: "controller",
        heading: "1. ვინ არის მონაცემთა დამუშავებისთვის პასუხისმგებელი",
        paragraphs: [
          `ორგანიზატორის (${LEGAL_APP_URL}) ფარგლებში პერსონალურ მონაცემთა დამუშავებაზე პასუხისმგებელი პირია ${LEGAL_OPERATOR.ka}, მდებარე: ${LEGAL_LOCATION.ka}.`,
          `კონფიდენციალურობასთან, მონაცემთა ექსპორტთან, შესწორებასთან, წაშლასთან ან საჩივართან დაკავშირებით მოგვწერეთ: ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
      {
        id: "data-collected",
        heading: "2. რა პერსონალურ მონაცემებს ვაგროვებთ",
        paragraphs: [
          "ჩვენ ვიცავთ მონაცემთა მინიმიზაციის პრინციპს და ვამუშავებთ მხოლოდ იმ ინფორმაციას, რომელიც აუცილებელია სამუშაო სივრცის ფუნქციონირებისა და უსაფრთხოებისთვის:",
        ],
        bullets: [
          "ანგარიშის მონაცემები: სახელი და გვარი, ელფოსტა, უსაფრთხოდ დაჰეშილი პაროლი (bcrypt; OAuth ანგარიშებისთვის არასავალდებულო), არჩეული ენა (ქართული ან ინგლისური) და იერსახის პარამეტრები.",
          "არასავალდებულო პროფილის ფოტო: თქვენს მიერ ატვირთული სურათი (PNG, JPG ან WebP, მაქს. 2 მბ), ინახება /storage/profile_images საქაღალდეში.",
          "არასავალდებულო OAuth მონაცემები (Google ან GitHub): მხოლოდ მაშინ, როცა თავად ირჩევთ Google-ით ან GitHub-ით შესვლას — პროვაიდერის ID, დადასტურებული ელფოსტა, სახელი და ავატარის ბმული.",
          "სამუშაო სივრცის შინაარსი: პირადი და გუნდური დავალებები, აღწერები, ქვედავალებები, კომენტარები, თეგები, ჯგუფები, როლები, აქტივობის ისტორია და მოწვეული პირების ელფოსტები.",
          "უსაფრთხოებისა და სესიის ჩანაწერები: Sanctum ტოკენის ჰეშები, შექმნის/ვადის დროები, IP მისამართი (Cloudflare CF-Connecting-IP), user-agent და ავტორიზაციის უარყოფის ლოგები.",
          "სამართლებრივი თანხმობის აუდიტის ჩანაწერები: თარიღი/დრო, დოკუმენტის ვერსია, მოქმედება (მიღება/გაცნობა), წყარო, ენა, IP მისამართი და user-agent.",
        ],
      },
      {
        id: "never-collected",
        heading: "3. რა მონაცემებს არასდროს ვაგროვებთ",
        paragraphs: [
          "ორგანიზატორი შეგნებულად არ იყენებს და არ აგროვებს:",
        ],
        bullets: [
          "სარეკლამო თრექერებს, რეტარგეტინგის პიქსელებს ან ქცევით პროფილირებას.",
          "მესამე მხარის ანალიტიკურ სისტემებს (მაგ. Google Analytics, Hotjar, Mixpanel).",
          "საბანკო ბარათის ან გადახდის მონაცემებს (აპლიკაცია უფასო და არამონეტიზებულია).",
          "მონაცემთა გაყიდვას, გაქირავებას ან კომერციულ გადაცემას.",
          "ავტომატიზებულ გადაწყვეტილებებს ან პროფილირებას სამართლებრივი შედეგებით.",
          "მესამე მხარის შრიფტების CDN მოთხოვნებს — ყველა შრიფტი განთავსებულია ლოკალურად.",
        ],
      },
      {
        id: "lawful-bases",
        heading: "4. დამუშავების მიზნები და სამართლებრივი საფუძვლები",
        paragraphs: [
          "„პერსონალურ მონაცემთა დაცვის შესახებ“ საქართველოს კანონის (ამოქმედდა 2024 წლის 1 მარტიდან) და ევროკავშირის GDPR-ის (მუხლები 6 და 13) შესაბამისად, თითოეული დამუშავება ეფუძნება მკაფიო სამართლებრივ საფუძველს:",
        ],
        tableKey: "lawfulBases",
      },
      {
        id: "sharing",
        heading: "5. ხილვადობა ჯგუფებში და მოწვეულ პირთა ელფოსტა",
        paragraphs: [
          "პირადი დავალებები ხილულია მხოლოდ თქვენთვის (და გამონაკლის შემთხვევაში, სისტემური მხარდაჭერის ან უსაფრთხოების მიზნით ადმინისტრატორის შეზღუდული წვდომისთვის). ჯგუფის დავალებები ხილულია მხოლოდ ამ ჯგუფის წევრებისთვის მათი როლის მიხედვით (მფლობელი, ადმინი, წევრი, მნახველი).",
          "როდესაც ვინმეს ელფოსტით იწვევთ ჯგუფში, ადასტურებთ, რომ გაქვთ კანონიერი საფუძველი ამ მისამართის გამოსაყენებლად თანამშრომლობისთვის.",
        ],
      },
      {
        id: "infrastructure",
        heading: "6. ინფრასტრუქტურა, მესამე მხარეები და ტრანსსასაზღვრო გადაცემა",
        paragraphs: [
          "ძირითადი მონაცემთა ბაზა და ფაილები ინახება თბილისში, საქართველოში. ქვემოთ მოცემულია ყველა ინფრასტრუქტურული და არასავალდებულო ავტორიზაციის პროვაიდერი, რომლებიც შესაძლოა ჩაერთონ ქსელურ ტრაფიკში ან თქვენს მიერ არჩეულ OAuth შესვლაში.",
        ],
        tableKey: "infrastructure",
      },
      {
        id: "retention",
        heading: "7. მონაცემთა შენახვის ვადები და წაშლა",
        paragraphs: [
          "პერსონალური მონაცემები ინახება მხოლოდ საჭირო ვადით:",
        ],
        tableKey: "retention",
      },
      {
        id: "rights",
        heading: "8. მონაცემთა სუბიექტის უფლებები და ვადები",
        paragraphs: [
          "საქართველოს კანონის III თავისა და GDPR-ის მე-15–22 მუხლების მიხედვით გაქვთ შემდეგი უფლებები:",
        ],
        bullets: [
          "ინფორმირებისა და წვდომის უფლება: ნებისმიერ დროს ჩამოტვირთეთ თქვენი მონაცემების JSON ასლი განყოფილებიდან პარამეტრები → კონფიდენციალურობა.",
          "შესწორების უფლება: შეცვალეთ სახელი, ელფოსტა, ფოტო, ენა და დავალებები პირდაპირ სამუშაო სივრცეში.",
          "წაშლის უფლება: სამუდამოდ წაშალეთ ანგარიში, დავალებები, საკუთარი ჯგუფები, კომენტარები, ატვირთული ფოტო, სესიები, OAuth კავშირები და მოწვევები.",
          "მონაცემთა პორტატულობის უფლება: მიიღეთ სტრუქტურირებული JSON არქივი შეზღუდვის გარეშე.",
          "დამუშავების შეზღუდვის, გაპროტესტებისა და თანხმობის გამოთხოვის უფლება: გათიშეთ OAuth კავშირები, გამორთეთ ბრაუზერის არასავალდებულო ქეში ან მოგვწერეთ.",
          "პასუხის ვადა: ხელით მოთხოვნებზე ვპასუხობთ არაუგვიანეს 10 სამუშაო დღისა (განსაკუთრებით რთულ შემთხვევებში შესაძლებელია დამატებით 10 სამუშაო დღით გახანგრძლივება შეტყობინებით).",
        ],
        callout: {
          tone: "info",
          title: "გასაჩივრების უფლება",
          body: `თუ მიიჩნევთ, რომ თქვენი უფლებები დაირღვა, მოგვმართეთ ${LEGAL_CONTACT_EMAIL}-ზე ან შეიტანეთ საჩივარი საქართველოს პერსონალურ მონაცემთა დაცვის სამსახურში (PDPS): ${PDPS_URL} — ან თქვენი ქვეყნის შესაბამის საზედამხედველო ორგანოში.`,
        },
      },
      {
        id: "children",
        heading: "9. მინიმალური ასაკი და არასრულწლოვნები",
        paragraphs: [
          `ორგანიზატორი განკუთვნილია მხოლოდ ${LEGAL_MIN_AGE} წლის და უფროსი ასაკის პირებისთვის — „პერსონალურ მონაცემთა დაცვის შესახებ“ საქართველოს კანონისა და GDPR-ის მე-8 მუხლის შესაბამისად. თუ შეიტყობთ, რომ ${LEGAL_MIN_AGE} წლამდე პირმა შექმნა ანგარიში, მოგვწერეთ ${LEGAL_CONTACT_EMAIL}-ზე და ანგარიში დაუყოვნებლივ წაიშლება.`,
        ],
      },
      {
        id: "updates",
        heading: "10. შეტყობინების განახლება",
        paragraphs: [
          "არსებითი ცვლილებების შემთხვევაში იზრდება დოკუმენტის ვერსია და ახლდება მოქმედების თარიღი. სისტემაში შესულ მომხმარებლებს ეთხოვებათ განახლებული ვერსიის გაცნობა და ხელახლა დადასტურება.",
        ],
      },
    ],
  },

  terms: {
    slug: "terms",
    title: "გამოყენების წესები",
    shortTitle: "წესები",
    subtitle:
      "მკაფიო და სამართლიანი წესები, რომლებიც ასახავს, რომ ორგანიზატორი უფასო, არაკომერციული პირადი პროექტია.",
    version: LEGAL_VERSIONS.terms,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      `რეგისტრაციისთვის უნდა იყოთ მინიმუმ ${LEGAL_MIN_AGE} წლის და მიუთითოთ სწორი მონაცემები.`,
      "თქვენ სრულად ფლობთ საკუთარ დავალებებს, კომენტარებსა და ფაილებს; გვანიჭებთ მხოლოდ მათი შენახვისა და ჩვენების ტექნიკურ უფლებას.",
      "ვინაიდან პროექტი უფასო პირადი ინიციატივაა, იგი მოგეწოდებათ პრინციპით „როგორც არის“ კომერციული SLA გარანტიის გარეშე.",
    ],
    callout: {
      tone: "warning",
      title: "არაკომერციული პროექტი — SLA გარანტიის გარეშე",
      body: "ორგანიზატორი უფასო პირადი პროექტია. ფუნქციები შეიძლება შეიცვალოს ან შეჩერდეს; ნუ გამოიყენებთ მას კრიტიკული ბიზნეს-ჩანაწერების ერთადერთ სარეზერვო ასლად.",
    },
    sections: [
      {
        id: "acceptance",
        heading: "1. თანხმობა და ასაკობრივი მოთხოვნა",
        paragraphs: [
          `ორგანიზატორზე (${LEGAL_APP_URL}) ანგარიშის შექმნით ან მისი გამოყენებით ეთანხმებით ამ წესებს (ოპერატორი: ${LEGAL_OPERATOR.ka}, ${LEGAL_CONTACT_EMAIL}).`,
          `თქვენ ადასტურებთ, რომ ხართ მინიმუმ ${LEGAL_MIN_AGE} წლის. თუ არ ეთანხმებით წესებს, გთხოვთ ნუ გამოიყენებთ სერვისს.`,
        ],
      },
      {
        id: "account-security",
        heading: "2. ანგარიშის უსაფრთხოება",
        paragraphs: [
          "თქვენ ხართ პასუხისმგებელი პაროლისა და დაკავშირებული OAuth ანგარიშების დაცვაზე. არ გაუზიაროთ წვდომა სხვა პირებს და არ სცადოთ უსაფრთხოების მექანიზმების გვერდის ავლა.",
          `უნებართვო წვდომის ეჭვის შემთხვევაში შეცვალეთ პაროლი, გამოდით სესიებიდან და მოგვწერეთ: ${LEGAL_CONTACT_EMAIL}.`,
        ],
      },
      {
        id: "ownership",
        heading: "3. კონტენტის საკუთრება და შეზღუდული ლიცენზია",
        paragraphs: [
          "თქვენ ინარჩუნებთ 100%-იან საკუთრებას ყველა დავალებაზე, აღწერაზე, ქვედავალებაზე, კომენტარზე, თეგსა და ატვირთულ ფოტოზე.",
          "ოპერატორს აძლევთ მხოლოდ ტექნიკურ, გაუქმებად უფლებას შეინახოს და აჩვენოს ეს მასალა თქვენთვის და თქვენ მიერ დაშვებული ჯგუფის წევრებისთვის.",
        ],
      },
      {
        id: "groups",
        heading: "4. ჯგუფები და როლები",
        paragraphs: [
          "ჯგუფებში მოქმედებს 4 როლი: მფლობელი, ადმინი, წევრი და მნახველი. მფლობელები და ადმინები მართავენ მოწვევებს, როლებსა და ჯგუფის წაშლას.",
          "ანგარიშის წაშლა შლის თქვენს მფლობელობაში არსებულ ჯგუფებსა და მათ დავალებებს, ამიტომ საჭიროების შემთხვევაში წინასწარ ჩამოტვირთეთ JSON ექსპორტი.",
        ],
      },
      {
        id: "acceptable-use",
        heading: "5. დაშვებული გამოყენების წესები",
        paragraphs: ["იკრძალება ორგანიზატორის გამოყენება:"],
        bullets: [
          "უკანონო, შეურაცხმყოფელი, საავტორო უფლებების დამრღვევი ან საშიში მასალის შესანახად.",
          "არასასურველი სპამ-მოწვევების გასაგზავნად.",
          "მავნე კოდის ატვირთვის, სერვერზე შეტევის, DDoS ან პაროლის შერჩევის მცდელობებისთვის.",
          "მაღალი რისკის მქონე რეგულირებადი მონაცემების (სამედიცინო ჩანაწერები, ბარათის ნომრები, საიდუმლო API გასაღებები, პირადობის ნომრები) შესანახად.",
          "სხვა პირის იმიტაციისა ან სხვისი სამუშაო სივრცის/ადმინ პანელის უნებართვო წვდომისთვის.",
        ],
      },
      {
        id: "availability",
        heading: "6. უფასო სერვისი და ცვლილებები",
        paragraphs: [
          "ორგანიზატორი უფასოა — არ არსებობს ფასიანი გეგმები ან გამოწერები. შესაძლებელია ფუნქციების შეცვლა, ტექნიკური პაუზა ან პროექტის დახურვა.",
          "დაგეგმილი დახურვის შემთხვევაში, შეძლებისდაგვარად წინასწარ გამოვაქვეყნებთ შეტყობინებას, რათა შეძლოთ მონაცემების ექსპორტი.",
        ],
      },
      {
        id: "termination",
        heading: "7. შეჩერება და გაუქმება",
        paragraphs: [
          "ანგარიშის სამუდამოდ წაშლა ნებისმიერ დროს შეგიძლიათ პარამეტრების უსაფრთხოების განყოფილებიდან.",
          `წესების დარღვევის ან უსაფრთხოების საფრთხის შემთხვევაში შესაძლებელია ანგარიშის შეჩერება. შეჩერების დროსაც შეგიძლიათ მოგვწეროთ ${LEGAL_CONTACT_EMAIL}-ზე მონაცემების ექსპორტის ან წაშლის მოთხოვნით.`,
        ],
      },
      {
        id: "liability",
        heading: "8. პასუხისმგებლობის შეზღუდვა",
        paragraphs: [
          "კანონით დაშვებულ მაქსიმალურ ფარგლებში, სერვისი მოგეწოდებათ „როგორც არის“ და „როგორც ხელმისაწვდომია“ უწყვეტი მუშაობის გარანტიის გარეშე.",
          "ეს წესები არ ზღუდავს იმ სავალდებულო სამომხმარებლო ან მონაცემთა დაცვის უფლებებს, რომლებზეც უარის თქმა კანონით დაუშვებელია.",
        ],
      },
      {
        id: "governing-law",
        heading: "9. მოქმედი სამართალი და იურისდიქცია",
        paragraphs: [
          "წესები რეგულირდება საქართველოს კანონმდებლობით. შეუთანხმებელი დავები განიხილება თბილისის კომპეტენტურ სასამართლოებში, თქვენი ქვეყნის სავალდებულო უფლებების შელახვის გარეშე.",
        ],
      },
    ],
  },

  cookies: {
    slug: "cookies",
    title: "ქუქი-ფაილებისა და მეხსიერების პოლიტიკა",
    shortTitle: "ქუქი-ფაილები",
    subtitle:
      "ორგანიზატორის მიერ გამოყენებული თითოეული HTTP ქუქისა და localStorage გასაღების ზუსტი სია — ნული რეკლამა, ნული ანალიტიკა.",
    version: LEGAL_VERSIONS.cookies,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "მხოლოდ 3 აუცილებელი HTTP ქუქი და 1 პარამეტრის ჩანაწერი გამოიყენება ავტორიზაციის, OAuth უსაფრთხოებისა და ენის არჩევისთვის.",
      "არასავალდებულო ვიზუალური ქეში (თემა, პალიტრა, შრიფტი, სიმჭიდროვე) შეგიძლიათ ნებისმიერ დროს გამორთოთ.",
      "არ ვიყენებთ სარეკლამო ან ანალიტიკურ ქუქიებს და ყველა შრიფტს ლოკალურად ვტვირთავთ.",
    ],
    sections: [
      {
        id: "overview",
        heading: "1. რა ტიპის ბრაუზერის მეხსიერებას ვიყენებთ",
        paragraphs: [
          "ქუქი-ფაილები მცირე ტექსტური ფაილებია, რომლებსაც ბრაუზერი ინახავს სესიისა და ენის სამართავად. localStorage ინახავს მარტივ პარამეტრებს უშუალოდ თქვენს ბრაუზერში.",
        ],
      },
      {
        id: "inventory",
        heading: "2. ქუქიებისა და localStorage გასაღებების ზუსტი სია",
        paragraphs: [
          "ქვემოთ ჩამოთვლილი ყველა ჩანაწერი გადამოწმებულია უშუალოდ აპლიკაციის კოდში:",
        ],
        tableKey: "storage",
      },
      {
        id: "no-trackers",
        heading: "3. ნული რეკლამა, ნული ანალიტიკა და ლოკალური შრიფტები",
        paragraphs: [
          "ორგანიზატორი არ იყენებს სარეკლამო, კროს-საიტ თრექინგის ან ანალიტიკურ ქუქიებს. ყველა ქართული და ინგლისური შრიფტი იტვირთება ლოკალურად /_next/static/media/-დან.",
          "უსაფრთხოების შენიშვნა: Cloudflare-ის გავლით მუშაობისას, Cloudflare-მა შესაძლოა გამოიყენოს აუცილებელი უსაფრთხოების ქუქი (მაგ. __cf_bm) ავტომატიზებული შეტევებისგან დასაცავად.",
        ],
      },
      {
        id: "gpc",
        heading: "4. Global Privacy Control (GPC) და თანაბარი არჩევანი",
        paragraphs: [
          "ჩვენ ვცნობთ და პატივს ვცემთ ბრაუზერის GPC სიგნალს. მონაცემებს არასდროს ვყიდით და არ ვიყენებთ ქცევითი რეკლამისთვის. პარამეტრების ფანჯარაში „მხოლოდ აუცილებელი“ და „პარამეტრების მიღება“ ღილაკები თანაბარი მნიშვნელობითაა წარმოდგენილი.",
        ],
      },
      {
        id: "manage",
        heading: "5. მეხსიერების მართვა ბრაუზერში",
        paragraphs: [
          "ჩაშენებული პარამეტრების გარდა, შეგიძლიათ ქუქიები და localStorage გაასუფთაოთ ბრაუზერის პარამეტრებიდან. აუცილებელი ქუქიების (organizer_token, organizer_oauth_state) დაბლოკვა ხელს შეუშლის ავტორიზაციას.",
        ],
      },
    ],
  },

  "data-protection": {
    slug: "data-protection",
    title: "პერსონალურ მონაცემთა დაცვა, უსაფრთხოება და სამართლებრივი შეტყობინება",
    shortTitle: "მონაცემთა დაცვა",
    subtitle:
      "ტექნიკური და ორგანიზაციული ზომები, ინფრასტრუქტურის რეესტრი, 72-საათიანი ინციდენტის პროტოკოლი და ოპერატორის რეკვიზიტები.",
    version: LEGAL_VERSIONS.dataProtection,
    effectiveDate: LEGAL_EFFECTIVE_DATE,
    summaryPoints: [
      "შესაბამისობაშია „პერსონალურ მონაცემთა დაცვის შესახებ“ საქართველოს კანონთან (2024) და GDPR-ის უსაფრთხოების პრინციპებთან.",
      "უსაფრთხოება მოიცავს HTTPS/HSTS, CSP, HttpOnly ქუქიებს, OAuth PKCE S256, bcrypt ჰეშირებას, rate limiting-სა და პაროლის გარეშე OAuth ადმინ პანელს.",
      "მაღალი რისკის უსაფრთხოების ინციდენტის შესახებ PDPS-ს ეცნობება 72 საათში, ხოლო დაზარალებულ პირებს — დაუყოვნებლივ.",
    ],
    sections: [
      {
        id: "toms",
        heading: "1. ტექნიკური და ორგანიზაციული უსაფრთხოების ზომები",
        paragraphs: [
          "მიუხედავად იმისა, რომ ორგანიზატორი უფასო პირადი პროექტია, გამოყენებულია თანამედროვე უსაფრთხოების მექანიზმები:",
        ],
        bullets: [
          "ტრანსპორტი და ჰედერები: HTTPS (Cloudflare), HSTS, Content-Security-Policy (CSP), X-Frame-Options: SAMEORIGIN, X-Content-Type-Options: nosniff, Referrer-Policy და Permissions-Policy (კამერა, მიკროფონი, გეოლოკაცია და გადახდები გამორთულია).",
          "ავტორიზაციის დაცვა: bcrypt პაროლის ჰეშირება, Sanctum ტოკენების SHA-256 ჰეშირება, HttpOnly + SameSite=Lax ქუქიები და rate limiting Laravel-სა და Nginx-ში.",
          "OAuth უსაფრთხოება: Google იყენებს PKCE (S256) + CSRF state + დადასტურებულ ელფოსტას; GitHub იყენებს CSRF state-ს და დადასტურებულ ელფოსტას.",
          "წვდომის კონტროლი: ჯგუფის როლები მოწმდება სერვერზე; ადმინ პანელი მკაცრად შეზღუდულია პაროლის გარეშე OAuth-ზე აუდიტის ჟურნალით.",
          "სრული წაშლა: ანგარიშის წაშლა ტრანზაქციულად შლის ტოკენებს, სესიებს, აღდგენის ტოკენებს, მოწვევებს, დავალებებს, ჯგუფებს, თანხმობებსა და ატვირთულ ფოტოს დისკიდან.",
        ],
      },
      {
        id: "subprocessors",
        heading: "2. ინფრასტრუქტურა და გარე პროვაიდერები",
        paragraphs: [
          "ქვემოთ მოცემულია ყველა სისტემა, რომელიც მონაწილეობს ტრაფიკის ან არჩევითი ავტორიზაციის დამუშავებაში:",
        ],
        tableKey: "infrastructure",
      },
      {
        id: "breach",
        heading: "3. მონაცემთა გაჟონვის 72-საათიანი შეტყობინების პროტოკოლი",
        paragraphs: [
          "საქართველოს კანონისა და GDPR-ის 33–34 მუხლების შესაბამისად, ინციდენტის აღმოჩენისას:",
        ],
        bullets: [
          "მყისიერი შეკავება: ტოკენების/გასაღებების გაუქმება, მავნე ტრაფიკის დაბლოკვა და ლოგების შენახვა.",
          "PDPS-ის შეტყობინება: პერსონალურ მონაცემთა დაცვის სამსახურს (" +
            PDPS_URL +
            ") ეცნობება არაუგვიანეს 72 საათისა.",
          "მომხმარებლების შეტყობინება: მაღალი რისკის შემთხვევაში დაზარალებულ მომხმარებლებს ეცნობება დაუყოვნებლივ დამცავი რეკომენდაციებით.",
        ],
      },
      {
        id: "vulnerability",
        heading: "4. მოწყვლადობის პასუხისმგებლიანი შეტყობინება",
        paragraphs: [
          `თუ აღმოაჩინეთ უსაფრთხოების ან კონფიდენციალურობის ხარვეზი, გთხოვთ საჯარო გამოქვეყნებამდე მოგვწეროთ ${LEGAL_CONTACT_EMAIL}-ზე. ტესტირებისას ნუ შეეხებით სხვა მომხმარებელთა მონაცემებს.`,
        ],
      },
      {
        id: "imprint",
        heading: "5. ოპერატორის რეკვიზიტები (Imprint)",
        paragraphs: [
          `აპლიკაცია: ორგანიზატორი (${LEGAL_APP_URL})`,
          `ოპერატორი: ${LEGAL_OPERATOR.ka}`,
          `მდებარეობა: ${LEGAL_LOCATION.ka}`,
          "სტატუსი: უფასო, არაკომერციული პირადი/პორტფოლიო პროექტი (არ არის რეგისტრირებული კომპანია; არ გააჩნია დღგ-ს ნომერი ან ფასიანი გამოწერები).",
          `საკონტაქტო ელფოსტა: ${LEGAL_CONTACT_EMAIL}`,
          `საზედამხედველო ორგანო: საქართველოს პერსონალურ მონაცემთა დაცვის სამსახური (PDPS) — ${PDPS_URL}`,
          "მოქმედი სამართალი: საქართველოს კანონმდებლობა (თბილისის სასამართლოები).",
          "შენიშვნა: დოკუმენტები შექმნილია პირადი პროექტისთვის და არ წარმოადგენს იურიდიული ფირმის ოფიციალურ კონსულტაციას. კომერციალიზაციის შემთხვევაში რეკომენდებულია იურისტთან კონსულტაცია.",
        ],
      },
    ],
  },
};

export function getLegalDocument(
  locale: Locale,
  slug: LegalDocSlug
): LegalDocument {
  return locale === "ka" ? kaDocuments[slug] : enDocuments[slug];
}

export function getAllLegalDocuments(locale: Locale): LegalDocument[] {
  return LEGAL_DOC_SLUGS.map((slug) => getLegalDocument(locale, slug));
}
