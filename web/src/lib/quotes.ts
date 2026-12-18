import type { Locale } from "@/types";

interface Quote {
  quote: string;
  author: string;
  authorLink: string;
}

const quotes: Record<Locale, Quote[]> = {
  en: [
    {
      quote: "The best way to predict your future is to create it.",
      author: "Abraham Lincoln",
      authorLink: "https://en.wikipedia.org/wiki/Abraham_Lincoln",
    },
    {
      quote: "Success is the sum of small efforts, repeated day in and day out.",
      author: "Robert Collier",
      authorLink: "https://en.wikipedia.org/wiki/Robert_Collier_(author)",
    },
    {
      quote: "The only limit to our realization of tomorrow is our doubts of today.",
      author: "Franklin D. Roosevelt",
      authorLink: "https://en.wikipedia.org/wiki/Franklin_D._Roosevelt",
    },
    {
      quote: "In the middle of every difficulty lies opportunity.",
      author: "Albert Einstein",
      authorLink: "https://en.wikipedia.org/wiki/Albert_Einstein",
    },
    {
      quote: "Opportunities don't happen, you create them.",
      author: "Chris Grosser",
      authorLink: "",
    },
    {
      quote: "Success doesn't come from what you do occasionally, it comes from what you do consistently.",
      author: "Marie Forleo",
      authorLink: "https://en.wikipedia.org/wiki/Marie_Forleo",
    },
    {
      quote: "Act as if what you do makes a difference. It does.",
      author: "William James",
      authorLink: "https://en.wikipedia.org/wiki/William_James",
    },
    {
      quote: "Success is not final, failure is not fatal: It is the courage to continue that counts.",
      author: "Winston Churchill",
      authorLink: "https://en.wikipedia.org/wiki/Winston_Churchill",
    },
  ],
  ka: [
    {
      quote: "წარმატება არის მარცხიდან მარცხამდე შეუჩერებელი სვლა ენთუზიაზმის დაკარგვის გარეშე.",
      author: "უინსტონ ჩერჩილი",
      authorLink: "https://ka.wikipedia.org/wiki/%E1%83%A3%E1%83%98%E1%83%9C%E1%83%A1%E1%83%A2%E1%83%9D%E1%83%9C_%E1%83%A9%E1%83%94%E1%83%A0%E1%83%A9%E1%83%98%E1%83%9A%E1%83%98",
    },
    {
      quote: "რაც უფრო მეტს ვვარჯიშობ, მით უფრო იღბლიანი ვხდები.",
      author: "გერი ფლეიერი",
      authorLink: "",
    },
    {
      quote: "მხოლოდ იმ შეცდომას შეიძლება ეწოდოს ნამდვილი შეცდომა, რომლისგანაც ვერაფერს ვისწავლით.",
      author: "ჰენრი ფორდი",
      authorLink: "",
    },
    {
      quote: "მასწავლე პატარა ნაბიჯების ხელოვნება.",
      author: "ანტუან დე სენტ-ეგზიუპერი",
      authorLink: "",
    },
    {
      quote: "შვიდჯერ დაეცი, რვაჯერ ადექი.",
      author: "იაპონური სიბრძნე",
      authorLink: "",
    },
    {
      quote: "თუ დიდი საქმეების კეთება არ შეგიძლიათ, პატარები დიდებულად აკეთეთ.",
      author: "ნაპოლეონ ჰილი",
      authorLink: "",
    },
    {
      quote: "ცხოვრების ხელოვნება მუდმივ მზადყოფნასა და სიმტკიცეს მოითხოვს.",
      author: "მარკუს ავრელიუსი",
      authorLink: "",
    },
  ],
};

/** Deterministic daily quote so SSR and client hydration always match */
export function getDailyQuote(locale: Locale): Quote {
  const list = quotes[locale] || quotes.en;
  const dayOfYear = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  return list[dayOfYear % list.length];
}
