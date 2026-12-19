import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

// ---------- defaults: video-only copy, no invented details ----------
const DEFAULT_SETTINGS = {
  storeName: "KLR Law Publishers",
  announcement: "Established in 1982 · Civil & Criminal Law Publications",
  heroHeading: "Civil & Criminal Law, published with authority.",
  heroText:
    "KLR Law Publishers has served the legal profession since 1982 — an extensive collection of law books, the latest legal publications, law reports and journals, and preparation material for judicial examinations, printed and manufactured in-house.",
  heroImageRef: "",
  heritageHeading: "A publishing house built on the written law.",
  heritageText:
    "Established in 1982, KLR Law Publishers — KLR Publication — has grown into a comprehensive legal resource: civil and criminal law publications, law reports and journals, and material prepared for judicial examinations. Behind every volume stands a professional team and a professional legal environment, with printing and manufacturing carried out in-house.",
  environmentHeading: "A professional legal environment",
  environmentText:
    "Professional Team & Operations, a Professional Legal Environment, and Supporting Legal Professionals — work conducted to the standards of the courts and chambers these books serve.",
  printingHeading: "In-house printing & manufacturing",
  printingText:
    "KLR prints and manufactures its own publications in-house. Keeping production within the house means every volume is made under the publisher's own eye — Quality, Precision, Production.",
  printingImageRef: "",
  footerText: "KLR Publication · Established 1982 · Civil & Criminal Law Publications",
  logoRef: "",
  contactPhone: "",
  contactEmail: "",
  contactAddress: "",
  deliveryCharge: 0,
  freeDeliveryThreshold: 0,
  codEnabled: true,
  onlinePaymentEnabled: false,
};
type Settings = typeof DEFAULT_SETTINGS;

const NEW_CATEGORIES = [
  { name: "Textbooks", description: "Textbooks for students of the law — civil, criminal and constitutional law, jurisprudence and legal studies." },
  { name: "eBooks", description: "Digital eBook editions of KLR publications for reading and study anywhere." },
  { name: "Bare Acts", description: "Bare act editions of statutes, printed for chambers, courts and study." },
  { name: "Reference Books", description: "Reference books for the law library — dictionaries, encyclopedias, maxims and citation guides." },
];

const DEFAULT_CATEGORIES = [
  { name: "Civil & Criminal Law Publications", description: "Civil and criminal law publications from an extensive collection of law books, supporting legal professionals since 1982." },
  { name: "Latest Legal Publications", description: "The newest titles from KLR Law Publishers — current civil and criminal law publications." },
  { name: "Law Reports & Journals", description: "Law reports and journals published by KLR Publication for chambers, courts and libraries." },
  { name: "Judicial Examination Preparation", description: "Preparation material for judicial examinations, drawn from the house's civil and criminal law publications." },
  { name: "Extensive Collection of Law Books", description: "An extensive collection of law books gathered under one publishing house since 1982." },
  { name: "Comprehensive Legal Resources", description: "Comprehensive legal resources: publications, reports, journals and examination preparation." },
  ...NEW_CATEGORIES,
];

async function ensureSeed(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  if (rows.length === 0) {
    await db.insert(schema.settings).values({ id: 1, data: JSON.stringify(DEFAULT_SETTINGS) });
  }
  const cats = await db.select().from(schema.categories);
  if (cats.length === 0) {
    for (let i = 0; i < DEFAULT_CATEGORIES.length; i++) {
      const c = DEFAULT_CATEGORIES[i];
      if (c) await db.insert(schema.categories).values({ name: c.name, description: c.description, sortOrder: i, active: 1 });
    }
  }
  await seedDemoOnce(ctx);
}

const DEMO_BOOKS: { title: string; category: string; price: number; compareAtPrice: number | null; stock: number; cover: string; description: string; featured: number; latest: number }[] = [
    { title: "Civil Procedure — Principles & Practice", category: "Civil & Criminal Law Publications", price: 4850, compareAtPrice: 5600, stock: 14, cover: "demo:civil-procedure", featured: 1, latest: 0, description: "Principles and practice of civil procedure, prepared for legal professionals and students of the law. Demo book — Admin can edit or replace it with a real title." },
    { title: "Criminal Law — Commentary & Case Notes", category: "Civil & Criminal Law Publications", price: 5250, compareAtPrice: null, stock: 9, cover: "demo:criminal-law", featured: 0, latest: 0, description: "Commentary and case notes on criminal law from the KLR collection. Demo book — Admin can edit or replace it with a real title." },
    { title: "Latest Legal Publications — Annual Digest 2026", category: "Latest Legal Publications", price: 3950, compareAtPrice: 4500, stock: 20, cover: "demo:annual-digest", featured: 1, latest: 1, description: "The newest titles from KLR Law Publishers gathered in one annual digest. Demo book — Admin can edit or replace it with a real title." },
    { title: "New Amendments & Legal Updates", category: "Latest Legal Publications", price: 2750, compareAtPrice: null, stock: 16, cover: "demo:legal-updates", featured: 0, latest: 1, description: "Current amendments and legal updates for practice and study. Demo book — Admin can edit or replace it with a real title." },
    { title: "Law Reports & Journals — Bound Volume I", category: "Law Reports & Journals", price: 6800, compareAtPrice: null, stock: 6, cover: "demo:reports-volume-1", featured: 1, latest: 0, description: "Law reports and journals published by KLR Publication for chambers, courts and libraries. Demo book — Admin can edit or replace it with a real title." },
    { title: "Law Reports & Journals — Bound Volume II", category: "Law Reports & Journals", price: 6800, compareAtPrice: null, stock: 0, cover: "demo:reports-volume-2", featured: 0, latest: 0, description: "The second bound volume of law reports and journals. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination Preparation — Complete Guide", category: "Judicial Examination Preparation", price: 3450, compareAtPrice: 3950, stock: 25, cover: "demo:judicial-guide", featured: 0, latest: 1, description: "Preparation material for judicial examinations, drawn from the house's civil and criminal law publications. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination — Solved Papers & Notes", category: "Judicial Examination Preparation", price: 2950, compareAtPrice: null, stock: 3, cover: "demo:judicial-papers", featured: 0, latest: 0, description: "Solved papers and notes for judicial examination candidates. Demo book — Admin can edit or replace it with a real title." },
    { title: "The Extensive Collection of Law Books — Catalogue Edition", category: "Extensive Collection of Law Books", price: 4250, compareAtPrice: null, stock: 11, cover: "demo:extensive-collection", featured: 0, latest: 0, description: "An extensive collection of law books gathered under one publishing house since 1982. Demo book — Admin can edit or replace it with a real title." },
    { title: "Classics of Civil & Criminal Law", category: "Extensive Collection of Law Books", price: 5950, compareAtPrice: null, stock: 7, cover: "demo:classics", featured: 1, latest: 0, description: "Classic civil and criminal law titles from the KLR collection. Demo book — Admin can edit or replace it with a real title." },
    { title: "Comprehensive Legal Resources — Reference Manual", category: "Comprehensive Legal Resources", price: 4650, compareAtPrice: null, stock: 12, cover: "demo:legal-resources", featured: 0, latest: 0, description: "Comprehensive legal resources: publications, reports, journals and examination preparation in one reference. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Research & Drafting Handbook", category: "Comprehensive Legal Resources", price: 3150, compareAtPrice: 3600, stock: 18, cover: "demo:research-drafting", featured: 0, latest: 1, description: "A practical handbook of legal research and drafting. Demo book — Admin can edit or replace it with a real title." },
    { title: "Evidence Law — Principles & Commentary", category: "Civil & Criminal Law Publications", price: 4950, compareAtPrice: null, stock: 10, cover: "demo:evidence-law", featured: 0, latest: 0, description: "Principles of evidence law with commentary for practice and study. Demo book — Admin can edit or replace it with a real title." },
    { title: "Contract Law — Practice & Precedents", category: "Civil & Criminal Law Publications", price: 4450, compareAtPrice: 5100, stock: 13, cover: "demo:contract-law", featured: 1, latest: 0, description: "Contract law practice and precedents from the KLR collection. Demo book — Admin can edit or replace it with a real title." },
    { title: "Penal Code — Annotated Commentary", category: "Civil & Criminal Law Publications", price: 5650, compareAtPrice: null, stock: 8, cover: "demo:penal-code", featured: 0, latest: 0, description: "Annotated commentary on the penal code for legal professionals. Demo book — Admin can edit or replace it with a real title." },
    { title: "Latest Judgments & Legal Commentary", category: "Latest Legal Publications", price: 3850, compareAtPrice: null, stock: 15, cover: "demo:latest-judgments", featured: 0, latest: 1, description: "The latest judgments with legal commentary from KLR Law Publishers. Demo book — Admin can edit or replace it with a real title." },
    { title: "Recent Amendments — Practice Update", category: "Latest Legal Publications", price: 2950, compareAtPrice: 3400, stock: 17, cover: "demo:recent-amendments", featured: 0, latest: 1, description: "A practice update on recent amendments to civil and criminal law. Demo book — Admin can edit or replace it with a real title." },
    { title: "New Legal Publications — Monthly Review", category: "Latest Legal Publications", price: 3250, compareAtPrice: null, stock: 12, cover: "demo:monthly-review", featured: 0, latest: 0, description: "A monthly review of new legal publications from the house. Demo book — Admin can edit or replace it with a real title." },
    { title: "Law Reports & Journals — Bound Volume III", category: "Law Reports & Journals", price: 6800, compareAtPrice: null, stock: 5, cover: "demo:reports-volume-3", featured: 1, latest: 0, description: "The third bound volume of law reports and journals. Demo book — Admin can edit or replace it with a real title." },
    { title: "Journals of Law — Annual Compilation", category: "Law Reports & Journals", price: 5450, compareAtPrice: null, stock: 9, cover: "demo:journals-compilation", featured: 0, latest: 0, description: "An annual compilation of law journals for chambers and libraries. Demo book — Admin can edit or replace it with a real title." },
    { title: "Court Reports — Selected Judgments", category: "Law Reports & Journals", price: 6250, compareAtPrice: 6950, stock: 4, cover: "demo:court-reports", featured: 0, latest: 0, description: "Selected judgments gathered in court reports by KLR Publication. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination — English & Essay Guide", category: "Judicial Examination Preparation", price: 2850, compareAtPrice: null, stock: 22, cover: "demo:judicial-english", featured: 0, latest: 0, description: "English and essay preparation for judicial examination candidates. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination — Law Subjects Handbook", category: "Judicial Examination Preparation", price: 3650, compareAtPrice: 4200, stock: 19, cover: "demo:judicial-subjects", featured: 1, latest: 0, description: "A handbook of law subjects for judicial examination preparation. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination — Interview & Viva Preparation", category: "Judicial Examination Preparation", price: 2650, compareAtPrice: null, stock: 14, cover: "demo:judicial-interview", featured: 0, latest: 1, description: "Interview and viva preparation for judicial examination candidates. Demo book — Admin can edit or replace it with a real title." },
    { title: "Foundations of Civil Law", category: "Extensive Collection of Law Books", price: 4750, compareAtPrice: null, stock: 10, cover: "demo:foundations-civil", featured: 0, latest: 0, description: "Foundations of civil law from the extensive KLR collection. Demo book — Admin can edit or replace it with a real title." },
    { title: "Principles of Criminal Justice", category: "Extensive Collection of Law Books", price: 5150, compareAtPrice: 5850, stock: 6, cover: "demo:criminal-justice", featured: 1, latest: 0, description: "Principles of criminal justice, published for legal professionals. Demo book — Admin can edit or replace it with a real title." },
    { title: "The Law Library — Reference Collection", category: "Extensive Collection of Law Books", price: 6450, compareAtPrice: null, stock: 5, cover: "demo:law-library", featured: 0, latest: 0, description: "A reference collection for the law library, gathered since 1982. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Drafting — Forms & Precedents", category: "Comprehensive Legal Resources", price: 4250, compareAtPrice: null, stock: 11, cover: "demo:legal-drafting-forms", featured: 0, latest: 0, description: "Legal drafting forms and precedents for everyday practice. Demo book — Admin can edit or replace it with a real title." },
    { title: "Advocacy & Court Practice Handbook", category: "Comprehensive Legal Resources", price: 4550, compareAtPrice: 5200, stock: 2, cover: "demo:advocacy-handbook", featured: 0, latest: 0, description: "A handbook of advocacy and court practice. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Dictionary & Reference Guide", category: "Comprehensive Legal Resources", price: 3550, compareAtPrice: null, stock: 16, cover: "demo:legal-dictionary", featured: 0, latest: 1, description: "A legal dictionary and reference guide for chambers and study. Demo book — Admin can edit or replace it with a real title." },
    { title: "Civil Law Textbook — Student Edition", category: "Textbooks", price: 2450, compareAtPrice: 2950, stock: 30, cover: "demo:textbook-civil-law", featured: 1, latest: 0, description: "A student textbook of civil law covering principles, procedure and practice. Demo book — Admin can edit or replace it with a real title." },
    { title: "Criminal Law Textbook — Student Edition", category: "Textbooks", price: 2650, compareAtPrice: null, stock: 26, cover: "demo:textbook-criminal-law", featured: 0, latest: 0, description: "A student textbook of criminal law with commentary and case notes. Demo book — Admin can edit or replace it with a real title." },
    { title: "Constitutional Law Textbook", category: "Textbooks", price: 2850, compareAtPrice: null, stock: 18, cover: "demo:textbook-constitutional-law", featured: 0, latest: 1, description: "Constitutional law explained for students, with principles and leading concepts. Demo book — Admin can edit or replace it with a real title." },
    { title: "Jurisprudence Textbook — Concepts & Theory", category: "Textbooks", price: 2250, compareAtPrice: 2600, stock: 15, cover: "demo:textbook-jurisprudence", featured: 0, latest: 0, description: "Concepts and theory of jurisprudence for law students. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Studies Textbook — Foundations", category: "Textbooks", price: 1950, compareAtPrice: null, stock: 3, cover: "demo:textbook-legal-studies", featured: 0, latest: 0, description: "Foundations of legal studies for beginning students of the law. Demo book — Admin can edit or replace it with a real title." },
    { title: "Civil Procedure — Digital eBook Edition", category: "eBooks", price: 1450, compareAtPrice: 1800, stock: 40, cover: "demo:ebook-civil-procedure", featured: 0, latest: 1, description: "The digital eBook edition of civil procedure principles and practice. Demo book — Admin can edit or replace it with a real title." },
    { title: "Criminal Law — Digital eBook Edition", category: "eBooks", price: 1550, compareAtPrice: null, stock: 35, cover: "demo:ebook-criminal-law", featured: 1, latest: 0, description: "The digital eBook edition of criminal law commentary and case notes. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Updates — Digital eBook Edition", category: "eBooks", price: 1250, compareAtPrice: null, stock: 28, cover: "demo:ebook-legal-updates", featured: 0, latest: 1, description: "Current amendments and legal updates in a digital eBook edition. Demo book — Admin can edit or replace it with a real title." },
    { title: "Judicial Examination Preparation — eBook Edition", category: "eBooks", price: 1650, compareAtPrice: 1950, stock: 32, cover: "demo:ebook-judicial-preparation", featured: 0, latest: 0, description: "Judicial examination preparation material in a digital eBook edition. Demo book — Admin can edit or replace it with a real title." },
    { title: "Law Reports Collection — eBook Edition", category: "eBooks", price: 2150, compareAtPrice: null, stock: 20, cover: "demo:ebook-law-reports", featured: 0, latest: 0, description: "A collection of law reports in a digital eBook edition. Demo book — Admin can edit or replace it with a real title." },
    { title: "Penal Code — Bare Act", category: "Bare Acts", price: 1850, compareAtPrice: null, stock: 24, cover: "demo:bare-act-penal-code", featured: 1, latest: 0, description: "The bare act edition of the penal code, printed for chambers and study. Demo book — Admin can edit or replace it with a real title." },
    { title: "Code of Civil Procedure — Bare Act", category: "Bare Acts", price: 1750, compareAtPrice: 2100, stock: 21, cover: "demo:bare-act-civil-procedure-code", featured: 0, latest: 0, description: "The bare act edition of the code of civil procedure. Demo book — Admin can edit or replace it with a real title." },
    { title: "Evidence Act — Bare Act", category: "Bare Acts", price: 1450, compareAtPrice: null, stock: 19, cover: "demo:bare-act-evidence", featured: 0, latest: 1, description: "The bare act edition of the evidence act for practice and study. Demo book — Admin can edit or replace it with a real title." },
    { title: "Constitution — Bare Act Edition", category: "Bare Acts", price: 1650, compareAtPrice: null, stock: 27, cover: "demo:bare-act-constitution", featured: 0, latest: 0, description: "The bare act edition of the constitution. Demo book — Admin can edit or replace it with a real title." },
    { title: "Contract Act — Bare Act", category: "Bare Acts", price: 1350, compareAtPrice: null, stock: 2, cover: "demo:bare-act-contract", featured: 0, latest: 0, description: "The bare act edition of the contract act. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Dictionary — Reference Edition", category: "Reference Books", price: 3950, compareAtPrice: 4500, stock: 12, cover: "demo:reference-legal-dictionary", featured: 1, latest: 0, description: "A legal dictionary reference edition for chambers, courts and libraries. Demo book — Admin can edit or replace it with a real title." },
    { title: "Encyclopedia of Law — Reference Volume", category: "Reference Books", price: 6950, compareAtPrice: null, stock: 5, cover: "demo:reference-encyclopedia-of-law", featured: 0, latest: 0, description: "An encyclopedia of law reference volume for the law library. Demo book — Admin can edit or replace it with a real title." },
    { title: "Legal Maxims & Phrases — Reference Book", category: "Reference Books", price: 2450, compareAtPrice: null, stock: 14, cover: "demo:reference-legal-maxims", featured: 0, latest: 1, description: "Legal maxims and phrases gathered as a reference book. Demo book — Admin can edit or replace it with a real title." },
    { title: "Citation & Legal Writing Reference", category: "Reference Books", price: 2150, compareAtPrice: 2500, stock: 16, cover: "demo:reference-citation-writing", featured: 0, latest: 0, description: "A citation and legal writing reference for students and practitioners. Demo book — Admin can edit or replace it with a real title." },
    { title: "Law Library Reference — Index & Guide", category: "Reference Books", price: 3350, compareAtPrice: null, stock: 0, cover: "demo:reference-law-library-index", featured: 0, latest: 0, description: "An index and guide reference for the law library. Demo book — Admin can edit or replace it with a real title." },
];

/** Demo catalogue, versioned by settings.demo_seeded:
 *  v1 seeded 12 demo books; v2 expanded to 30 demo books (5 per category)
 *  with real-book product photos; v3 adds 4 more categories (Textbooks,
 *  eBooks, Bare Acts, Reference Books — normal Admin-managed categories)
 *  with 5 demo books each, for 10 categories and 50 demo books total.
 *  Runs once per version: reloads never duplicate, demo books Admin
 *  deleted are never resurrected, and Admin books, settings, password
 *  and contact details are never touched. If Admin already has their
 *  own catalogue and demo was never seeded, demo books stay off but the
 *  new categories are still added for Admin to use. */
async function seedDemoOnce(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  if (!row || row.demoSeeded >= 3) return;
  // Add the new categories once, after the existing ones, as ordinary
  // Admin-managed categories (rename/edit/delete from the Admin Panel).
  let cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
  let nextSort = cats.reduce((m, c) => Math.max(m, c.sortOrder), -1) + 1;
  for (const c of NEW_CATEGORIES) {
    if (!cats.some((x) => x.name === c.name)) {
      await db.insert(schema.categories).values({ name: c.name, description: c.description, sortOrder: nextSort, active: 1 });
      nextSort += 1;
    }
  }
  cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
  const existing = await db.select().from(schema.books);
  const demoExisting = existing.filter((b) => b.demo === 1);
  if (row.demoSeeded === 0 && existing.length > 0 && demoExisting.length === 0) {
    await db.update(schema.settings).set({ demoSeeded: 3 }).where(eq(schema.settings.id, 1));
    return;
  }
  const catId = (name: string) => (cats.find((c) => c.name === name) ?? cats[0])?.id ?? 0;
  // From v2 only the 20 new-category books are seeded, so demo books
  // Admin already deleted from the first 6 categories stay deleted.
  const toSeed = row.demoSeeded >= 2
    ? DEMO_BOOKS.filter((b) => NEW_CATEGORIES.some((c) => c.name === b.category))
    : DEMO_BOOKS;
  for (const b of toSeed) {
    const found = demoExisting.find((x) => x.title === b.title);
    if (found) {
      // Refresh the cover photo only where Admin has not replaced it.
      if (!found.imageRef || found.imageRef.startsWith("demo:")) {
        await db.update(schema.books).set({ imageRef: b.cover }).where(eq(schema.books.id, found.id));
      }
    } else {
      await db.insert(schema.books).values({
        title: b.title, author: "KLR Editorial", categoryId: catId(b.category),
        price: b.price, compareAtPrice: b.compareAtPrice, stock: b.stock, unlimited: 0,
        imageRef: b.cover, description: b.description,
        featured: b.featured, latest: b.latest, active: 1, demo: 1,
      });
    }
  }
  await db.update(schema.settings).set({ demoSeeded: 3 }).where(eq(schema.settings.id, 1));
}

async function loadSettings(ctx: Ctx): Promise<{ settings: Settings; adminPasswordHash: string | null; adminSalt: string | null }> {
  await ensureSeed(ctx);
  const db = ctx.db<typeof schema>();
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.id, 1));
  let parsed: Partial<Settings> = {};
  try { parsed = JSON.parse(row?.data ?? "{}") as Partial<Settings>; } catch { parsed = {}; }
  return {
    settings: { ...DEFAULT_SETTINGS, ...parsed },
    adminPasswordHash: row?.adminPasswordHash ?? null,
    adminSalt: row?.adminSalt ?? null,
  };
}

async function saveSettings(ctx: Ctx, settings: Settings) {
  const db = ctx.db<typeof schema>();
  await db.update(schema.settings).set({ data: JSON.stringify(settings) }).where(eq(schema.settings.id, 1));
}

async function resolveImage(ctx: Ctx, ref: string | null | undefined): Promise<string | null> {
  if (!ref) return null;
  if (ref.startsWith("demo:")) return null; // bundled real-book demo photo, resolved by the client
  if (ref.startsWith("blob:")) {
    try { return await ctx.blobs.getUrl(ref.slice(5)); } catch { return null; }
  }
  return ref;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function newSalt(): string { return crypto.randomUUID().replace(/-/g, ""); }
function newToken(): string { return `${crypto.randomUUID()}.${crypto.randomUUID()}`; }

async function requireCustomer(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  const [session] = await db.select().from(schema.sessions).where(eq(schema.sessions.token, token));
  if (!session) throw new Error("Please sign in to continue.");
  const [customer] = await db.select().from(schema.customers).where(eq(schema.customers.id, session.customerId));
  if (!customer) throw new Error("Please sign in to continue.");
  return customer;
}

async function requireAdmin(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  const [session] = await db.select().from(schema.adminSessions).where(eq(schema.adminSessions.token, token));
  if (!session) throw new Error("Admin sign-in required. Please sign in again.");
}

const settingsSchema = z.object({
  storeName: z.string(), announcement: z.string(), heroHeading: z.string(), heroText: z.string(),
  heroImageRef: z.string(), heroImageUrl: z.string().nullable(),
  heritageHeading: z.string(), heritageText: z.string(),
  environmentHeading: z.string(), environmentText: z.string(),
  printingHeading: z.string(), printingText: z.string(),
  printingImageRef: z.string(), printingImageUrl: z.string().nullable(),
  footerText: z.string(), logoRef: z.string(), logoUrl: z.string().nullable(),
  contactPhone: z.string(), contactEmail: z.string(), contactAddress: z.string(),
  deliveryCharge: z.number(), freeDeliveryThreshold: z.number(),
  codEnabled: z.boolean(), onlinePaymentEnabled: z.boolean(),
});

async function publicSettings(ctx: Ctx, s: Settings): Promise<z.infer<typeof settingsSchema>> {
  return {
    ...s,
    heroImageUrl: await resolveImage(ctx, s.heroImageRef),
    printingImageUrl: await resolveImage(ctx, s.printingImageRef),
    logoUrl: await resolveImage(ctx, s.logoRef),
  };
}

const categorySchema = z.object({ id: z.number(), name: z.string(), description: z.string(), sortOrder: z.number(), active: z.boolean() });
const bookSchema = z.object({
  id: z.number(), title: z.string(), author: z.string(), categoryId: z.number(), categoryName: z.string(),
  price: z.number(), compareAtPrice: z.number().nullable(), stock: z.number(), unlimited: z.boolean(),
  imageRef: z.string().nullable(), imageUrl: z.string().nullable(), description: z.string(),
  featured: z.boolean(), latest: z.boolean(), active: z.boolean(), demo: z.boolean(), createdAt: z.string(),
});
type BookRow = typeof schema.books.$inferSelect;
async function mapBook(ctx: Ctx, b: BookRow, catNames: Map<number, string>): Promise<z.infer<typeof bookSchema>> {
  return {
    id: b.id, title: b.title, author: b.author, categoryId: b.categoryId,
    categoryName: catNames.get(b.categoryId) ?? "", price: b.price, compareAtPrice: b.compareAtPrice,
    stock: b.stock, unlimited: b.unlimited === 1, imageRef: b.imageRef,
    imageUrl: await resolveImage(ctx, b.imageRef), description: b.description,
    featured: b.featured === 1, latest: b.latest === 1, active: b.active === 1, demo: b.demo === 1,
    createdAt: b.createdAt.toISOString(),
  };
}

const orderItemSchema = z.object({
  id: z.number(), bookId: z.number().nullable(), title: z.string(), author: z.string(),
  price: z.number(), qty: z.number(), imageRef: z.string().nullable(), imageUrl: z.string().nullable(),
});
const orderSchema = z.object({
  id: z.number(), orderNumber: z.string(), customerId: z.number(),
  status: z.enum(["new", "processing", "shipped", "delivered", "cancelled"]),
  subtotal: z.number(), deliveryCharge: z.number(), total: z.number(),
  paymentMethod: z.enum(["cod", "online"]),
  customerName: z.string(), phone: z.string(), address: z.string(), area: z.string(),
  deliveryLocation: z.string(), cancelReason: z.string(),
  deliveryEstimate: z.string(), deliveryMessage: z.string(),
  createdAt: z.string(), items: z.array(orderItemSchema),
});
type OrderRow = typeof schema.orders.$inferSelect;
async function mapOrders(ctx: Ctx, rows: OrderRow[]): Promise<z.infer<typeof orderSchema>[]> {
  const db = ctx.db<typeof schema>();
  const items = await db.select().from(schema.orderItems).orderBy(asc(schema.orderItems.id));
  const out: z.infer<typeof orderSchema>[] = [];
  for (const o of rows) {
    const its = items.filter((i) => i.orderId === o.id);
    out.push({
      id: o.id, orderNumber: o.orderNumber, customerId: o.customerId, status: o.status,
      subtotal: o.subtotal, deliveryCharge: o.deliveryCharge, total: o.total,
      paymentMethod: o.paymentMethod, customerName: o.customerName, phone: o.phone,
      address: o.address, area: o.area, deliveryLocation: o.deliveryLocation,
      cancelReason: o.cancelReason, deliveryEstimate: o.deliveryEstimate,
      deliveryMessage: o.deliveryMessage, createdAt: o.createdAt.toISOString(),
      items: await Promise.all(its.map(async (i) => ({
        id: i.id, bookId: i.bookId, title: i.title, author: i.author, price: i.price, qty: i.qty,
        imageRef: i.imageRef, imageUrl: await resolveImage(ctx, i.imageRef),
      }))),
    });
  }
  return out;
}

const returnSchema = z.object({
  id: z.number(), orderId: z.number(), orderNumber: z.string(), customerId: z.number(),
  reason: z.string(), status: z.enum(["requested", "approved", "rejected", "refund_paid"]),
  adminNote: z.string(), createdAt: z.string(),
});

async function restoreStockOnce(ctx: Ctx, order: OrderRow) {
  if (order.stockRestored === 1) return;
  const db = ctx.db<typeof schema>();
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id));
  for (const item of items) {
    if (item.bookId == null) continue;
    const [book] = await db.select().from(schema.books).where(eq(schema.books.id, item.bookId));
    if (book && book.unlimited !== 1) {
      await db.update(schema.books).set({ stock: book.stock + item.qty, updatedAt: new Date() }).where(eq(schema.books.id, book.id));
    }
  }
  await db.update(schema.orders).set({ stockRestored: 1 }).where(eq(schema.orders.id, order.id));
}

const customerSchema = z.object({ id: z.number(), name: z.string(), email: z.string(), phone: z.string(), createdAt: z.string() });

export const Actions = {
  getStore: defineAction({
    description: "Loads the storefront: CMS content, settings, active categories and active books.",
    request: z.object({}),
    response: z.object({
      settings: settingsSchema,
      categories: z.array(categorySchema),
      books: z.array(bookSchema),
      adminSetupNeeded: z.boolean(),
    }),
    async handler(ctx) {
      const { settings, adminPasswordHash } = await loadSettings(ctx);
      const db = ctx.db<typeof schema>();
      const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
      const catNames = new Map(cats.map((c) => [c.id, c.name]));
      const allBooks = await db.select().from(schema.books).orderBy(desc(schema.books.id));
      const activeCats = cats.filter((c) => c.active === 1);
      const activeCatIds = new Set(activeCats.map((c) => c.id));
      return {
        settings: await publicSettings(ctx, settings),
        categories: activeCats.map((c) => ({ id: c.id, name: c.name, description: c.description, sortOrder: c.sortOrder, active: true })),
        books: await Promise.all(allBooks.filter((b) => b.active === 1 && activeCatIds.has(b.categoryId)).map((b) => mapBook(ctx, b, catNames))),
        adminSetupNeeded: !adminPasswordHash,
      };
    },
  }),

  register: defineAction({
    description: "Creates a customer account and signs the customer in.",
    request: z.object({
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(40).default(""),
      password: z.string().min(6).max(100),
    }),
    response: z.object({ token: z.string(), customer: customerSchema }),
    async handler(ctx, args) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const email = args.email.toLowerCase();
      const existing = await db.select().from(schema.customers).where(eq(schema.customers.email, email));
      if (existing.length > 0) throw new Error("An account with this email already exists. Please sign in.");
      const salt = newSalt();
      const passwordHash = await hashPassword(args.password, salt);
      const [customer] = await db.insert(schema.customers)
        .values({ name: args.name, email, phone: args.phone, passwordHash, salt }).returning();
      if (!customer) throw new Error("Could not create your account. Please try again.");
      const token = newToken();
      await db.insert(schema.sessions).values({ token, customerId: customer.id });
      ctx.invalidateQueries();
      return { token, customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, createdAt: customer.createdAt.toISOString() } };
    },
  }),

  login: defineAction({
    description: "Signs a customer in with email and password.",
    request: z.object({ email: z.string().trim().email().max(160), password: z.string().min(1).max(100) }),
    response: z.object({ token: z.string(), customer: customerSchema }),
    async handler(ctx, args) {
      await ensureSeed(ctx);
      const db = ctx.db<typeof schema>();
      const [customer] = await db.select().from(schema.customers).where(eq(schema.customers.email, args.email.toLowerCase()));
      if (!customer) throw new Error("Email or password is incorrect.");
      const hash = await hashPassword(args.password, customer.salt);
      if (hash !== customer.passwordHash) throw new Error("Email or password is incorrect.");
      const token = newToken();
      await db.insert(schema.sessions).values({ token, customerId: customer.id });
      return { token, customer: { id: customer.id, name: customer.name, email: customer.email, phone: customer.phone, createdAt: customer.createdAt.toISOString() } };
    },
  }),

  logout: defineAction({
    description: "Signs the customer out.",
    request: z.object({ token: z.string() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.sessions).where(eq(schema.sessions.token, args.token));
      return { ok: true };
    },
  }),

  me: defineAction({
    description: "Returns the signed-in customer for a session token, or null.",
    request: z.object({ token: z.string() }),
    response: z.object({ customer: customerSchema.nullable() }),
    async handler(ctx, args) {
      if (!args.token) return { customer: null };
      try {
        const c = await requireCustomer(ctx, args.token);
        return { customer: { id: c.id, name: c.name, email: c.email, phone: c.phone, createdAt: c.createdAt.toISOString() } };
      } catch { return { customer: null }; }
    },
  }),

  myOrders: defineAction({
    description: "Lists the signed-in customer's orders and return/refund requests.",
    request: z.object({ token: z.string() }),
    response: z.object({ orders: z.array(orderSchema), returns: z.array(returnSchema) }),
    async handler(ctx, args) {
      const customer = await requireCustomer(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.orders).where(eq(schema.orders.customerId, customer.id)).orderBy(desc(schema.orders.id));
      const rets = await db.select().from(schema.returnRequests).where(eq(schema.returnRequests.customerId, customer.id)).orderBy(desc(schema.returnRequests.id));
      const orderNumbers = new Map(rows.map((o) => [o.id, o.orderNumber]));
      return {
        orders: await mapOrders(ctx, rows),
        returns: rets.map((r) => ({
          id: r.id, orderId: r.orderId, orderNumber: orderNumbers.get(r.orderId) ?? "", customerId: r.customerId,
          reason: r.reason, status: r.status, adminNote: r.adminNote, createdAt: r.createdAt.toISOString(),
        })),
      };
    },
  }),

  placeOrder: defineAction({
    description: "Places an order for the signed-in customer, enforcing stock with running deduction on the server.",
    request: z.object({
      token: z.string(),
      items: z.array(z.object({ bookId: z.number().int().positive(), qty: z.number().int().positive().max(999) })).min(1).max(50),
      name: z.string().trim().min(1).max(120),
      phone: z.string().trim().min(5).max(40),
      address: z.string().trim().min(5).max(500),
      area: z.string().trim().max(160).default(""),
      deliveryLocation: z.string().trim().max(500).default(""),
      paymentMethod: z.enum(["cod", "online"]),
    }),
    response: z.object({ order: orderSchema }),
    async handler(ctx, args) {
      const customer = await requireCustomer(ctx, args.token);
      const { settings } = await loadSettings(ctx);
      if (args.paymentMethod === "cod" && !settings.codEnabled) throw new Error("Cash on Delivery is not available right now.");
      if (args.paymentMethod === "online" && !settings.onlinePaymentEnabled) throw new Error("Online Payment is coming soon and cannot be selected yet.");
      const db = ctx.db<typeof schema>();
      // merge duplicate book lines
      const merged = new Map<number, number>();
      for (const i of args.items) merged.set(i.bookId, (merged.get(i.bookId) ?? 0) + i.qty);
      const lines: { book: BookRow; qty: number }[] = [];
      for (const [bookId, qty] of merged) {
        const [book] = await db.select().from(schema.books).where(eq(schema.books.id, bookId));
        if (!book || book.active !== 1) throw new Error("One of the books in your cart is no longer available.");
        if (book.unlimited !== 1) {
          if (book.stock <= 0) throw new Error(`"${book.title}" is out of stock and cannot be ordered.`);
          if (qty > book.stock) throw new Error(`Only ${book.stock} cop${book.stock === 1 ? "y" : "ies"} of "${book.title}" ${book.stock === 1 ? "is" : "are"} in stock. Please reduce the quantity.`);
        }
        lines.push({ book, qty });
      }
      const subtotal = lines.reduce((sum, l) => sum + l.book.price * l.qty, 0);
      const deliveryCharge = settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryCharge;
      const total = subtotal + deliveryCharge;
      // deduct stock (running deduction)
      for (const l of lines) {
        if (l.book.unlimited !== 1) {
          await db.update(schema.books).set({ stock: l.book.stock - l.qty, updatedAt: new Date() }).where(eq(schema.books.id, l.book.id));
        }
      }
      const orderNumber = `KLR-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
      const [order] = await db.insert(schema.orders).values({
        orderNumber, customerId: customer.id, status: "new", subtotal, deliveryCharge, total,
        paymentMethod: args.paymentMethod, customerName: args.name, phone: args.phone,
        address: args.address, area: args.area, deliveryLocation: args.deliveryLocation,
      }).returning();
      if (!order) throw new Error("Could not place your order. Please try again.");
      for (const l of lines) {
        await db.insert(schema.orderItems).values({
          orderId: order.id, bookId: l.book.id, title: l.book.title, author: l.book.author,
          price: l.book.price, qty: l.qty, imageRef: l.book.imageRef,
        });
      }
      ctx.invalidateQueries();
      const [mapped] = await mapOrders(ctx, [order]);
      if (!mapped) throw new Error("Order placed but could not be loaded.");
      return { order: mapped };
    },
  }),

  cancelOrder: defineAction({
    description: "Cancels the customer's own New/Processing order with a reason and restores stock once.",
    request: z.object({ token: z.string(), orderId: z.number().int().positive(), reason: z.string().trim().min(1).max(500) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const customer = await requireCustomer(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, args.orderId));
      if (!order || order.customerId !== customer.id) throw new Error("Order not found.");
      if (order.status !== "new" && order.status !== "processing") throw new Error("Only New or Processing orders can be cancelled.");
      await db.update(schema.orders).set({ status: "cancelled", cancelReason: args.reason, updatedAt: new Date() }).where(eq(schema.orders.id, order.id));
      await restoreStockOnce(ctx, order);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  requestReturn: defineAction({
    description: "Requests a return/refund for a delivered order.",
    request: z.object({ token: z.string(), orderId: z.number().int().positive(), reason: z.string().trim().min(1).max(1000) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const customer = await requireCustomer(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, args.orderId));
      if (!order || order.customerId !== customer.id) throw new Error("Order not found.");
      if (order.status !== "delivered") throw new Error("Return/Refund can only be requested for delivered orders.");
      const existing = await db.select().from(schema.returnRequests).where(eq(schema.returnRequests.orderId, order.id));
      if (existing.some((r) => r.status === "requested" || r.status === "approved")) throw new Error("A return/refund request for this order is already in progress.");
      await db.insert(schema.returnRequests).values({ orderId: order.id, customerId: customer.id, reason: args.reason, status: "requested" });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSetup: defineAction({
    description: "First-open setup: creates the Admin password (only when none exists) and signs Admin in.",
    request: z.object({ password: z.string().min(6).max(100) }),
    response: z.object({ token: z.string() }),
    async handler(ctx, args) {
      // First-time setup is owner-only: a visitor who reaches the store
      // before the owner must not be able to claim the Admin Panel. The
      // owner's own agent (delegate) may also perform the setup for them.
      const viewer = ctx.viewer;
      // Only the verified owner (or the owner's authenticated agent
      // delegate) may perform first-time setup; missing/signed-out and
      // non-owner viewers are refused.
      const ownerAuthorized = !!viewer && (viewer.isOwner || (viewer.source === "local" && viewer.delegate === "agent"));
      if (!ownerAuthorized) throw new Error("Only the store owner can create the Admin password. Please open the store from the owner's account.");
      const { adminPasswordHash } = await loadSettings(ctx);
      if (adminPasswordHash) throw new Error("Admin password is already set. Please sign in.");
      const salt = newSalt();
      const hash = await hashPassword(args.password, salt);
      const db = ctx.db<typeof schema>();
      await db.update(schema.settings).set({ adminPasswordHash: hash, adminSalt: salt }).where(eq(schema.settings.id, 1));
      const token = newToken();
      await db.insert(schema.adminSessions).values({ token });
      ctx.invalidateQueries();
      return { token };
    },
  }),

  adminLogin: defineAction({
    description: "Signs Admin in with the Admin password.",
    request: z.object({ password: z.string().min(1).max(100) }),
    response: z.object({ token: z.string() }),
    async handler(ctx, args) {
      const { adminPasswordHash, adminSalt } = await loadSettings(ctx);
      if (!adminPasswordHash || !adminSalt) throw new Error("Admin password is not set yet. Please complete first-open setup.");
      const hash = await hashPassword(args.password, adminSalt);
      if (hash !== adminPasswordHash) throw new Error("Admin password is incorrect.");
      const token = newToken();
      const db = ctx.db<typeof schema>();
      await db.insert(schema.adminSessions).values({ token });
      return { token };
    },
  }),

  adminLogout: defineAction({
    description: "Signs Admin out.",
    request: z.object({ token: z.string() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.adminSessions).where(eq(schema.adminSessions.token, args.token));
      return { ok: true };
    },
  }),

  adminData: defineAction({
    description: "Loads everything for the Admin Panel: dashboard stats, books, categories, orders, returns, customers and settings.",
    request: z.object({ token: z.string() }),
    response: z.object({
      settings: settingsSchema,
      categories: z.array(categorySchema),
      books: z.array(bookSchema),
      orders: z.array(orderSchema),
      returns: z.array(returnSchema),
      customers: z.array(customerSchema),
      stats: z.object({
        totalOrders: z.number(), revenue: z.number(), totalBooks: z.number(), totalCustomers: z.number(),
        lowStock: z.array(z.object({ id: z.number(), title: z.string(), stock: z.number() })),
        counts: z.object({ new: z.number(), processing: z.number(), shipped: z.number(), delivered: z.number(), cancelled: z.number() }),
      }),
    }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const { settings } = await loadSettings(ctx);
      const db = ctx.db<typeof schema>();
      const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.id));
      const catNames = new Map(cats.map((c) => [c.id, c.name]));
      const allBooks = await db.select().from(schema.books).orderBy(desc(schema.books.id));
      const orderRows = await db.select().from(schema.orders).orderBy(desc(schema.orders.id));
      const rets = await db.select().from(schema.returnRequests).orderBy(desc(schema.returnRequests.id));
      const custs = await db.select().from(schema.customers).orderBy(desc(schema.customers.id));
      const orderNumbers = new Map(orderRows.map((o) => [o.id, o.orderNumber]));
      const counts = { new: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
      for (const o of orderRows) counts[o.status] += 1;
      return {
        settings: await publicSettings(ctx, settings),
        categories: cats.map((c) => ({ id: c.id, name: c.name, description: c.description, sortOrder: c.sortOrder, active: c.active === 1 })),
        books: await Promise.all(allBooks.map((b) => mapBook(ctx, b, catNames))),
        orders: await mapOrders(ctx, orderRows),
        returns: rets.map((r) => ({
          id: r.id, orderId: r.orderId, orderNumber: orderNumbers.get(r.orderId) ?? "", customerId: r.customerId,
          reason: r.reason, status: r.status, adminNote: r.adminNote, createdAt: r.createdAt.toISOString(),
        })),
        customers: custs.map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, createdAt: c.createdAt.toISOString() })),
        stats: {
          totalOrders: orderRows.length,
          revenue: orderRows.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0),
          totalBooks: allBooks.length,
          totalCustomers: custs.length,
          lowStock: allBooks.filter((b) => b.active === 1 && b.unlimited !== 1 && b.stock <= 3).map((b) => ({ id: b.id, title: b.title, stock: b.stock })),
          counts,
        },
      };
    },
  }),

  adminSaveBook: defineAction({
    description: "Creates or updates a book in the catalogue.",
    request: z.object({
      token: z.string(),
      id: z.number().int().positive().nullable(),
      title: z.string().trim().min(1).max(300),
      author: z.string().trim().max(200).default(""),
      categoryId: z.number().int().positive(),
      price: z.number().int().min(0).max(100000000),
      compareAtPrice: z.number().int().min(0).max(100000000).nullable(),
      stock: z.number().int().min(0).max(1000000),
      unlimited: z.boolean(),
      imageRef: z.string().trim().max(2000).nullable(),
      description: z.string().trim().max(5000).default(""),
      featured: z.boolean(), latest: z.boolean(), active: z.boolean(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [cat] = await db.select().from(schema.categories).where(eq(schema.categories.id, args.categoryId));
      if (!cat) throw new Error("Please choose a valid category.");
      const values = {
        title: args.title, author: args.author, categoryId: args.categoryId, price: args.price,
        compareAtPrice: args.compareAtPrice, stock: args.stock, unlimited: args.unlimited ? 1 : 0,
        imageRef: args.imageRef || null, description: args.description,
        featured: args.featured ? 1 : 0, latest: args.latest ? 1 : 0, active: args.active ? 1 : 0,
        updatedAt: new Date(),
      };
      if (args.id) {
        await db.update(schema.books).set(values).where(eq(schema.books.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [inserted] = await db.insert(schema.books).values(values).returning();
      if (!inserted) throw new Error("Could not save the book.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  adminDeleteBook: defineAction({
    description: "Deletes a book from the catalogue.",
    request: z.object({ token: z.string(), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.delete(schema.books).where(eq(schema.books.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSaveCategory: defineAction({
    description: "Creates or updates a category.",
    request: z.object({
      token: z.string(), id: z.number().int().positive().nullable(),
      name: z.string().trim().min(1).max(200),
      description: z.string().trim().max(1000).default(""),
      sortOrder: z.number().int().min(0).max(9999).default(0),
      active: z.boolean(),
    }),
    response: z.object({ id: z.number() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const values = { name: args.name, description: args.description, sortOrder: args.sortOrder, active: args.active ? 1 : 0 };
      if (args.id) {
        await db.update(schema.categories).set(values).where(eq(schema.categories.id, args.id));
        ctx.invalidateQueries();
        return { id: args.id };
      }
      const [inserted] = await db.insert(schema.categories).values(values).returning();
      if (!inserted) throw new Error("Could not save the category.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  adminDeleteCategory: defineAction({
    description: "Deletes a category that has no books.",
    request: z.object({ token: z.string(), id: z.number().int().positive() }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const using = await db.select().from(schema.books).where(eq(schema.books.categoryId, args.id));
      if (using.length > 0) throw new Error(`This category has ${using.length} book(s). Move or delete those books first, or set the category inactive.`);
      await db.delete(schema.categories).where(eq(schema.categories.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminUpdateOrder: defineAction({
    description: "Updates an order: forward status change, cancel with reason restoring stock, delivery estimate/message.",
    request: z.object({
      token: z.string(), orderId: z.number().int().positive(),
      status: z.enum(["new", "processing", "shipped", "delivered", "cancelled"]).nullable(),
      cancelReason: z.string().trim().max(500).default(""),
      deliveryEstimate: z.string().trim().max(300).default(""),
      deliveryMessage: z.string().trim().max(1000).default(""),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, args.orderId));
      if (!order) throw new Error("Order not found.");
      const orderFlow = ["new", "processing", "shipped", "delivered"];
      let nextStatus = order.status;
      if (args.status && args.status !== order.status) {
        if (order.status === "cancelled") throw new Error("A cancelled order cannot be changed.");
        if (args.status === "cancelled") {
          if (order.status !== "new" && order.status !== "processing") throw new Error("Only New or Processing orders can be cancelled.");
          if (!args.cancelReason) throw new Error("Please write a cancellation reason.");
          nextStatus = "cancelled";
        } else {
          if (orderFlow.indexOf(args.status) < orderFlow.indexOf(order.status)) throw new Error("Order status can only move forward.");
          nextStatus = args.status;
        }
      }
      await db.update(schema.orders).set({
        status: nextStatus,
        cancelReason: nextStatus === "cancelled" ? (args.cancelReason || order.cancelReason) : order.cancelReason,
        deliveryEstimate: args.deliveryEstimate,
        deliveryMessage: args.deliveryMessage,
        updatedAt: new Date(),
      }).where(eq(schema.orders.id, order.id));
      if (nextStatus === "cancelled" && order.status !== "cancelled") await restoreStockOnce(ctx, order);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminUpdateReturn: defineAction({
    description: "Approves, rejects, or marks refund paid for a return/refund request.",
    request: z.object({
      token: z.string(), returnId: z.number().int().positive(),
      status: z.enum(["requested", "approved", "rejected", "refund_paid"]),
      adminNote: z.string().trim().max(1000).default(""),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const db = ctx.db<typeof schema>();
      await db.update(schema.returnRequests)
        .set({ status: args.status, adminNote: args.adminNote, updatedAt: new Date() })
        .where(eq(schema.returnRequests.id, args.returnId));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSaveContent: defineAction({
    description: "Saves CMS website content: announcement, hero, heritage, environment, printing, footer, logo and store name.",
    request: z.object({
      token: z.string(),
      storeName: z.string().trim().min(1).max(160),
      announcement: z.string().trim().max(300),
      heroHeading: z.string().trim().max(300),
      heroText: z.string().trim().max(2000),
      heroImageRef: z.string().trim().max(2000),
      heritageHeading: z.string().trim().max(300),
      heritageText: z.string().trim().max(3000),
      environmentHeading: z.string().trim().max(300),
      environmentText: z.string().trim().max(3000),
      printingHeading: z.string().trim().max(300),
      printingText: z.string().trim().max(3000),
      printingImageRef: z.string().trim().max(2000),
      footerText: z.string().trim().max(500),
      logoRef: z.string().trim().max(2000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const { settings } = await loadSettings(ctx);
      const { token: _token, ...content } = args;
      await saveSettings(ctx, { ...settings, ...content });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSaveSettings: defineAction({
    description: "Saves store settings: contact details, delivery charge/threshold, payment methods on/off.",
    request: z.object({
      token: z.string(),
      contactPhone: z.string().trim().max(60),
      contactEmail: z.string().trim().max(160),
      contactAddress: z.string().trim().max(500),
      deliveryCharge: z.number().int().min(0).max(1000000),
      freeDeliveryThreshold: z.number().int().min(0).max(100000000),
      codEnabled: z.boolean(),
      onlinePaymentEnabled: z.boolean(),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const { settings } = await loadSettings(ctx);
      const { token: _token, ...rest } = args;
      await saveSettings(ctx, { ...settings, ...rest });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminChangePassword: defineAction({
    description: "Changes the Admin password after verifying the current one.",
    request: z.object({ token: z.string(), currentPassword: z.string().min(1).max(100), newPassword: z.string().min(6).max(100) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const { adminPasswordHash, adminSalt } = await loadSettings(ctx);
      if (!adminPasswordHash || !adminSalt) throw new Error("Admin password is not set.");
      const hash = await hashPassword(args.currentPassword, adminSalt);
      if (hash !== adminPasswordHash) throw new Error("Current Admin password is incorrect.");
      const salt = newSalt();
      const newHash = await hashPassword(args.newPassword, salt);
      const db = ctx.db<typeof schema>();
      await db.update(schema.settings).set({ adminPasswordHash: newHash, adminSalt: salt }).where(eq(schema.settings.id, 1));
      return { ok: true };
    },
  }),

  uploadImage: defineAction({
    description: "Uploads an Admin image (book cover, hero, printing, logo) to owned blob storage.",
    request: z.object({
      token: z.string(),
      dataBase64: z.string().min(1),
      contentType: z.string().max(100),
    }),
    response: z.object({ ref: z.string(), url: z.string() }),
    async handler(ctx, args) {
      await requireAdmin(ctx, args.token);
      const allowed: Record<string, string> = {
        "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
      };
      const ext = allowed[args.contentType];
      if (!ext) throw new Error("Please upload a JPG, PNG, WebP or GIF image.");
      if (args.dataBase64.length > 12_000_000) throw new Error("Image is too large. Please upload an image under about 9 MB.");
      const binary = atob(args.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const key = `images/${crypto.randomUUID()}.${ext}`;
      await ctx.blobs.put(key, bytes, { contentType: args.contentType });
      const url = await ctx.blobs.getUrl(key);
      return { ref: `blob:${key}`, url };
    },
  }),
} satisfies ActionsModule;
