import type { Settings } from "./api";

const publisherName = "KLR Law Publications";

// Refresh the original seeded copy while retaining edits made in the CMS.
const publisherCopy: Partial<Record<keyof Settings, [string, string]>> = {
  storeName: ["KLR Law Publishers", publisherName],
  announcement: ["Established in 1982 · Civil & Criminal Law Publications", "Making Legal Knowledge Accessible Since 1982"],
  heroHeading: ["Civil & Criminal Law, published with authority.", "Making legal knowledge accessible."],
  heroText: ["KLR Law Publishers has served the legal profession since 1982 — an extensive collection of law books, the latest legal publications, law reports and journals, and preparation material for judicial examinations, printed and manufactured in-house.", "KLR Law Publications (Key Law Reports) has served Pakistan’s legal community since 1982 with law reports, journals, professional law books and judicial examination guides."],
  heritageHeading: ["A publishing house built on the written law.", "Key Law Reports, since 1982."],
  heritageText: ["Established in 1982, KLR Law Publishers — KLR Publication — has grown into a comprehensive legal resource: civil and criminal law publications, law reports and journals, and material prepared for judicial examinations. Behind every volume stands a professional team and a professional legal environment, with printing and manufacturing carried out in-house.", "We help advocates, judges, law students and researchers find reliable case reports, accurate citations and clear case summaries. Our publications also support candidates preparing for Civil Judge, Judicial Magistrate and other judicial examinations."],
  footerText: ["KLR Publication · Established 1982 · Civil & Criminal Law Publications", "Key Law Reports · Legal publishing since 1982"],
};

export function withPublisherCopy<T extends { settings: Settings; categories: { description: string }[]; books: { demo: boolean; description: string }[] }>(data: T): T {
  const settings = { ...data.settings };
  for (const [key, [original, updated]] of Object.entries(publisherCopy)) {
    const field = key as keyof typeof publisherCopy;
    if (settings[field] === original) Object.assign(settings, { [field]: updated });
  }
  const categories = data.categories.map((category) => {
    const description = category.description
      .replace("The newest titles from KLR Law Publishers — current civil and criminal law publications.", "The newest titles from KLR Law Publications — current civil and criminal law publications.")
      .replace("Law reports and journals published by KLR Publication for chambers, courts and libraries.", "Law reports and journals published by Key Law Reports for chambers, courts and libraries.");
    return description === category.description ? category : { ...category, description };
  });
  const books = data.books.map((book) => book.demo
    ? { ...book, description: book.description.replace(/KLR Law Publishers|KLR Publication\b/g, publisherName) }
    : book);
  return { ...data, settings, categories, books };
}
