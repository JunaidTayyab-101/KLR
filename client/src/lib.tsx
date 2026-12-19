import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import coverCivilProcedure from "./assets/covers/civil-procedure.jpg";
import coverCriminalLaw from "./assets/covers/criminal-law.jpg";
import coverEvidenceLaw from "./assets/covers/evidence-law.jpg";
import coverContractLaw from "./assets/covers/contract-law.jpg";
import coverPenalCode from "./assets/covers/penal-code.jpg";
import coverAnnualDigest from "./assets/covers/annual-digest.jpg";
import coverLegalUpdates from "./assets/covers/legal-updates.jpg";
import coverLatestJudgments from "./assets/covers/latest-judgments.jpg";
import coverRecentAmendments from "./assets/covers/recent-amendments.jpg";
import coverMonthlyReview from "./assets/covers/monthly-review.jpg";
import coverReportsVolume1 from "./assets/covers/reports-volume-1.jpg";
import coverReportsVolume2 from "./assets/covers/reports-volume-2.jpg";
import coverReportsVolume3 from "./assets/covers/reports-volume-3.jpg";
import coverJournalsCompilation from "./assets/covers/journals-compilation.jpg";
import coverCourtReports from "./assets/covers/court-reports.jpg";
import coverJudicialGuide from "./assets/covers/judicial-guide.jpg";
import coverJudicialPapers from "./assets/covers/judicial-papers.jpg";
import coverJudicialEnglish from "./assets/covers/judicial-english.jpg";
import coverJudicialSubjects from "./assets/covers/judicial-subjects.jpg";
import coverJudicialInterview from "./assets/covers/judicial-interview.jpg";
import coverExtensiveCollection from "./assets/covers/extensive-collection.jpg";
import coverClassics from "./assets/covers/classics.jpg";
import coverFoundationsCivil from "./assets/covers/foundations-civil.jpg";
import coverCriminalJustice from "./assets/covers/criminal-justice.jpg";
import coverLawLibrary from "./assets/covers/law-library.jpg";
import coverLegalResources from "./assets/covers/legal-resources.jpg";
import coverResearchDrafting from "./assets/covers/research-drafting.jpg";
import coverLegalDraftingForms from "./assets/covers/legal-drafting-forms.jpg";
import coverAdvocacyHandbook from "./assets/covers/advocacy-handbook.jpg";
import coverLegalDictionary from "./assets/covers/legal-dictionary.jpg";
import coverTextbookCivilLaw from "./assets/covers/textbook-civil-law.jpg";
import coverTextbookCriminalLaw from "./assets/covers/textbook-criminal-law.jpg";
import coverTextbookConstitutionalLaw from "./assets/covers/textbook-constitutional-law.jpg";
import coverTextbookJurisprudence from "./assets/covers/textbook-jurisprudence.jpg";
import coverTextbookLegalStudies from "./assets/covers/textbook-legal-studies.jpg";
import coverEbookCivilProcedure from "./assets/covers/ebook-civil-procedure.jpg";
import coverEbookCriminalLaw from "./assets/covers/ebook-criminal-law.jpg";
import coverEbookLegalUpdates from "./assets/covers/ebook-legal-updates.jpg";
import coverEbookJudicialPreparation from "./assets/covers/ebook-judicial-preparation.jpg";
import coverEbookLawReports from "./assets/covers/ebook-law-reports.jpg";
import coverBareActPenalCode from "./assets/covers/bare-act-penal-code.jpg";
import coverBareActCivilProcedureCode from "./assets/covers/bare-act-civil-procedure-code.jpg";
import coverBareActEvidence from "./assets/covers/bare-act-evidence.jpg";
import coverBareActConstitution from "./assets/covers/bare-act-constitution.jpg";
import coverBareActContract from "./assets/covers/bare-act-contract.jpg";
import coverReferenceLegalDictionary from "./assets/covers/reference-legal-dictionary.jpg";
import coverReferenceEncyclopediaOfLaw from "./assets/covers/reference-encyclopedia-of-law.jpg";
import coverReferenceLegalMaxims from "./assets/covers/reference-legal-maxims.jpg";
import coverReferenceCitationWriting from "./assets/covers/reference-citation-writing.jpg";
import coverReferenceLawLibraryIndex from "./assets/covers/reference-law-library-index.jpg";

// Real-book product photographs for the demo catalogue: one distinct
// hardcover law book photo per demo book, owned bytes in assets/covers/.
const DEMO_COVERS: Record<string, string> = {
  "civil-procedure": coverCivilProcedure,
  "criminal-law": coverCriminalLaw,
  "evidence-law": coverEvidenceLaw,
  "contract-law": coverContractLaw,
  "penal-code": coverPenalCode,
  "annual-digest": coverAnnualDigest,
  "legal-updates": coverLegalUpdates,
  "latest-judgments": coverLatestJudgments,
  "recent-amendments": coverRecentAmendments,
  "monthly-review": coverMonthlyReview,
  "reports-volume-1": coverReportsVolume1,
  "reports-volume-2": coverReportsVolume2,
  "reports-volume-3": coverReportsVolume3,
  "journals-compilation": coverJournalsCompilation,
  "court-reports": coverCourtReports,
  "judicial-guide": coverJudicialGuide,
  "judicial-papers": coverJudicialPapers,
  "judicial-english": coverJudicialEnglish,
  "judicial-subjects": coverJudicialSubjects,
  "judicial-interview": coverJudicialInterview,
  "extensive-collection": coverExtensiveCollection,
  "classics": coverClassics,
  "foundations-civil": coverFoundationsCivil,
  "criminal-justice": coverCriminalJustice,
  "law-library": coverLawLibrary,
  "legal-resources": coverLegalResources,
  "research-drafting": coverResearchDrafting,
  "legal-drafting-forms": coverLegalDraftingForms,
  "advocacy-handbook": coverAdvocacyHandbook,
  "legal-dictionary": coverLegalDictionary,
  "textbook-civil-law": coverTextbookCivilLaw,
  "textbook-criminal-law": coverTextbookCriminalLaw,
  "textbook-constitutional-law": coverTextbookConstitutionalLaw,
  "textbook-jurisprudence": coverTextbookJurisprudence,
  "textbook-legal-studies": coverTextbookLegalStudies,
  "ebook-civil-procedure": coverEbookCivilProcedure,
  "ebook-criminal-law": coverEbookCriminalLaw,
  "ebook-legal-updates": coverEbookLegalUpdates,
  "ebook-judicial-preparation": coverEbookJudicialPreparation,
  "ebook-law-reports": coverEbookLawReports,
  "bare-act-penal-code": coverBareActPenalCode,
  "bare-act-civil-procedure-code": coverBareActCivilProcedureCode,
  "bare-act-evidence": coverBareActEvidence,
  "bare-act-constitution": coverBareActConstitution,
  "bare-act-contract": coverBareActContract,
  "reference-legal-dictionary": coverReferenceLegalDictionary,
  "reference-encyclopedia-of-law": coverReferenceEncyclopediaOfLaw,
  "reference-legal-maxims": coverReferenceLegalMaxims,
  "reference-citation-writing": coverReferenceCitationWriting,
  "reference-law-library-index": coverReferenceLawLibraryIndex,
};
export function demoCoverUrl(ref: string | null | undefined): string | null {
  if (!ref || !ref.startsWith("demo:")) return null;
  return DEMO_COVERS[ref.slice(5)] ?? null;
}

/** Design 2 heading colouring: ink text, brass italic ampersand,
 *  burgundy italic accent phrase. Falls back to plain ink if the
 *  Admin-edited heading no longer contains the accent phrase. */
export function AccentHeading({ text, accent }: { text: string; accent: string }) {
  const idx = text.indexOf(accent);
  const head = idx >= 0 ? text.slice(0, idx) : text;
  const tail = idx >= 0 ? text.slice(idx + accent.length) : "";
  const headParts = head.split("&");
  return (
    <>
      {headParts.map((part, i) => (
        <span key={i}>
          {i > 0 && <em className="italic text-[var(--brass)]">&amp;</em>}
          {part}
        </span>
      ))}
      {idx >= 0 && <em className="italic text-[var(--burg)]">{accent}</em>}
      {tail}
    </>
  );
}
import type { AdminData, Book, Category, Customer as CustomerProfile, Order, ReturnReq, Settings, StoreData } from "./api";
export type { AdminData, Book, Category, Order, ReturnReq, Settings, StoreData };
export type Customer = CustomerProfile | null;

export type CartItem = { bookId: number; qty: number };

export function rs(n: number): string {
  return `Rs. ${n.toLocaleString("en-PK")}`;
}
export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit" });
}
export const STATUS_LABEL: Record<Order["status"], string> = {
  new: "New", processing: "Processing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};
export const RETURN_LABEL: Record<ReturnReq["status"], string> = {
  requested: "Requested", approved: "Approved", rejected: "Rejected", refund_paid: "Refund Paid",
};
export function stockLabel(book: Book): string {
  if (book.unlimited) return "Available";
  if (book.stock <= 0) return "Out of Stock";
  if (book.stock <= 3) return `Only ${book.stock} left`;
  return "In Stock";
}
export function maxQty(book: Book): number {
  return book.unlimited ? 999 : Math.max(0, book.stock);
}
export function errMsg(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return "Something went wrong. Please try again.";
}

export function Seal({ size = 260 }: { size?: number }) {
  return (
    <svg className="klr-seal" viewBox="0 0 300 300" role="img" aria-label="KLR Law Publishers seal, established 1982" style={{ width: size, maxWidth: "72vw", height: "auto" }}>
      <defs><path id="klr-circ" d="M150,150 m-118,0 a118,118 0 1,1 236,0 a118,118 0 1,1 -236,0" /></defs>
      <circle cx="150" cy="150" r="146" fill="none" stroke="#8a6a24" strokeWidth="1.5" />
      <circle cx="150" cy="150" r="138" fill="none" stroke="#5e1f26" strokeWidth="1" />
      <circle cx="150" cy="150" r="92" fill="none" stroke="#8a6a24" strokeWidth="1" />
      <text fontFamily="Libre Franklin, sans-serif" fontSize="15" fontWeight="600" letterSpacing="4.2" fill="#5e1f26">
        <textPath href="#klr-circ">KLR LAW PUBLISHERS · ESTABLISHED 1982 · CIVIL &amp; CRIMINAL LAW ·</textPath>
      </text>
      <text x="150" y="138" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="62" fontWeight="700" fill="#5e1f26" letterSpacing="4">KLR</text>
      <line x1="102" y1="158" x2="198" y2="158" stroke="#b08d3e" strokeWidth="1.5" />
      <text x="150" y="186" textAnchor="middle" fontFamily="Libre Franklin, sans-serif" fontSize="11" letterSpacing="5" fill="#57453c">LAW PUBLISHERS</text>
      <text x="150" y="214" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="20" fontStyle="italic" fill="#7d5f1d">1982</text>
    </svg>
  );
}

export function BookCover({ book, large = false, compact = false }: { book: Book; large?: boolean; compact?: boolean }) {
  const coverUrl = demoCoverUrl(book.imageRef) ?? book.imageUrl;
  if (coverUrl) {
    return <img src={coverUrl} alt={`Cover of ${book.title}`} className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105" loading="lazy" />;
  }
  if (compact) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-[var(--burg2)] px-1 text-center" aria-label={`Cover plate for ${book.title}`}>
        <span className="font-display text-[15px] font-bold tracking-wide" style={{ color: "#fbf4e2" }}>KLR</span>
        <span aria-hidden="true" className="text-[9px]" style={{ color: "#b08d3e" }}>◆</span>
        <span className="label-sm" style={{ color: "#cdb287", fontSize: 7, letterSpacing: ".18em" }}>Est. 1982</span>
      </div>
    );
  }
  return (
    <div className={`flex h-full w-full flex-col items-center justify-between bg-[var(--burg2)] text-center ${large ? "px-5 py-6" : "px-3 py-4"}`} aria-label={`Cover plate for ${book.title}`}>
      <span className="label-sm" style={{ color: "#d9b96a" }}>KLR Publication</span>
      <div>
        <span aria-hidden="true" style={{ color: "#b08d3e" }}>◆</span>
        <p className="font-display font-semibold leading-tight" style={{ color: "#fbf4e2", fontSize: large ? 34 : 19 }}>{book.title}</p>
        {book.author && <p className="mt-2 text-sm italic" style={{ color: "#e2d0ac" }}>{book.author}</p>}
      </div>
      <span className="label-sm" style={{ color: "#cdb287" }}>Est. 1982</span>
    </div>
  );
}

export function QtySelector({ qty, max, onChange, label }: { qty: number; max: number; onChange: (q: number) => void; label: string }) {
  return (
    <div className="inline-flex min-h-[44px] items-stretch border border-[var(--rule2)] bg-[var(--field-bg)]">
      <button type="button" aria-label={`Decrease quantity of ${label}`} className="grid min-h-[44px] w-11 place-items-center text-[var(--burg)] disabled:opacity-35"
        disabled={qty <= 1} onClick={() => onChange(Math.max(1, qty - 1))}><Minus size={16} /></button>
      <span aria-label={`Quantity of ${label}: ${qty}`} className="grid w-12 place-items-center border-x border-[var(--rule)] font-ui text-[15px] font-semibold">{qty}</span>
      <button type="button" aria-label={`Increase quantity of ${label}`} className="grid min-h-[44px] w-11 place-items-center text-[var(--burg)] disabled:opacity-35"
        disabled={qty >= max} onClick={() => onChange(Math.min(max, qty + 1))}><Plus size={16} /></button>
    </div>
  );
}

export function BookCard({ book, wished, onOpen, onAdd, onWish }: {
  book: Book; wished: boolean; onOpen: () => void; onAdd: () => void; onWish: () => void;
}) {
  const out = !book.unlimited && book.stock <= 0;
  return (
    <article className="group flex h-full flex-col border border-[var(--rule)] bg-[var(--paper3)]">
      <div className="relative">
        <button type="button" onClick={onOpen} aria-label={`View ${book.title}`} className="block aspect-[7/8.6] w-full cursor-pointer overflow-hidden p-0 sm:aspect-[7/10]">
          <BookCover book={book} />
        </button>
        <button type="button" onClick={onWish} aria-pressed={wished}
          aria-label={wished ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`}
          className="absolute right-1.5 top-1.5 grid h-10 w-10 place-items-center border border-[var(--rule2)] bg-[var(--paper3)] text-[var(--burg)]">
          <Heart size={16} fill={wished ? "#5e1f26" : "none"} />
        </button>
        {(book.latest || book.featured) && (
          <span className="label-sm absolute left-0 top-2 bg-[var(--burg-solid)] px-2 py-1 text-[9px] text-[#fbf7ee]">
            {book.latest ? "Latest" : "Featured"}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-2.5 pb-2.5 pt-2 sm:px-3 sm:pb-3 sm:pt-2.5">
        <p className="min-h-[2.4em] break-words font-ui text-[8px] font-semibold uppercase leading-[1.45] tracking-[.12em] text-[var(--brass)] sm:min-h-[2.9em] sm:text-[9px] sm:leading-[1.55] sm:tracking-[.14em]">{book.categoryName}</p>
        <button type="button" onClick={onOpen} className="mt-0.5 text-left sm:mt-1">
          <h4 className="font-display line-clamp-2 min-h-[2.2em] break-words text-[15px] font-semibold leading-[1.12] sm:min-h-[2.3em] sm:text-[19px] sm:leading-[1.15]">{book.title}</h4>
        </button>
        {book.author && <p className="mt-0.5 line-clamp-1 break-words text-[11.5px] italic text-[var(--ink2)] sm:text-[12.5px]">{book.author}</p>}
        <p className={`label-sm mt-1 text-[8.5px] tracking-[.14em] sm:mt-1.5 sm:text-[9px] sm:tracking-[.18em] ${out ? "text-[var(--burg)]" : "text-[var(--brass)]"}`}>{stockLabel(book)}</p>
        <div className="mt-auto pt-2 sm:pt-2.5">
          <p className="flex flex-wrap items-baseline gap-x-2 sm:min-h-[26px]">
            <span className="font-display text-[17px] font-bold leading-none text-[var(--burg)] sm:text-[20px]">{rs(book.price)}</span>
            {book.compareAtPrice != null && book.compareAtPrice > book.price && (
              <span className="text-[11px] text-[var(--ink2)] line-through sm:text-xs">{rs(book.compareAtPrice)}</span>
            )}
          </p>
          <button type="button" disabled={out} onClick={onAdd} aria-label={out ? `${book.title} is out of stock` : `Add ${book.title} to cart`}
            className="btn solid small mt-1.5 min-h-[34px] w-full whitespace-nowrap px-1 py-[7px] text-[9.5px] tracking-[.07em] sm:mt-2 sm:min-h-[40px] sm:px-2 sm:py-[9px] sm:text-[10px] sm:tracking-[.12em]">
            <ShoppingBag size={13} className="shrink-0" /> {out ? "Out of Stock" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function SectionHead({ no, kicker, title, side }: { no: string; kicker: string; title: React.ReactNode; side?: string }) {
  return (
    <>
      <div className="mb-8 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-4 sm:gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-8">
        <span className="outline-no text-[40px] sm:text-[46px] md:text-[64px]" aria-hidden="true">{no}</span>
        <div className="min-w-0">
          <p className="label break-words text-[var(--brass)]">{kicker}</p>
          <h3 className="font-display break-words text-[31px] font-medium leading-[1.1] sm:text-[34px] md:text-[52px]">{title}</h3>
        </div>
        {side && <p className="label-sm hidden pb-2 text-right leading-[2.1] text-[var(--ink2)] md:block">{side}</p>}
      </div>
      <div className="sec-rule mb-10" />
    </>
  );
}

export function EmptyCatalogue() {
  return (
    <div className="border border-[var(--rule2)] bg-[var(--paper3)] px-6 py-14 text-center">
      <div className="flex justify-center"><Seal size={150} /></div>
      <h4 className="font-display mt-6 text-[32px] font-semibold leading-tight">The catalogue is being prepared</h4>
      <p className="mx-auto mt-3 max-w-[52ch] text-[15px] leading-relaxed text-[var(--ink2)]">
        Books from KLR Law Publishers will appear here as soon as they are added — civil and criminal law publications, law reports and journals, and judicial examination preparation.
      </p>
    </div>
  );
}

export function StatusPill({ status }: { status: Order["status"] }) {
  const styles: Record<Order["status"], string> = {
    new: "bg-[var(--burg-solid)] text-[#fbf7ee]",
    processing: "bg-[var(--brass2)] text-[#2a1d18]",
    shipped: "border border-[var(--burg)] text-[var(--burg)]",
    delivered: "bg-[var(--brass)] text-[#fbf7ee]",
    cancelled: "border border-[var(--rule2)] text-[var(--ink2)]",
  };
  return <span className={`label-sm inline-block px-3 py-1.5 ${styles[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function TrackTimeline({ order }: { order: Order }) {
  if (order.status === "cancelled") {
    return (
      <div className="border border-[var(--rule)] bg-[var(--paper2)] px-4 py-3 text-sm">
        <p className="font-ui font-semibold text-[var(--burg)]">This order was cancelled.</p>
        {order.cancelReason && <p className="mt-1 text-[var(--ink2)]">Reason: {order.cancelReason}</p>}
      </div>
    );
  }
  const steps: { key: Order["status"]; label: string }[] = [
    { key: "new", label: "Order Placed" },
    { key: "processing", label: "Processing" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
  ];
  const current = steps.findIndex((s) => s.key === order.status);
  return (
    <div>
      <ol className="grid grid-cols-4" aria-label={`Order tracking: ${STATUS_LABEL[order.status]}`}>
        {steps.map((s, i) => (
          <li key={s.key} className="relative text-center">
            {i > 0 && <span aria-hidden="true" className={`absolute left-[-50%] right-[50%] top-[13px] h-[2px] ${i <= current ? "bg-[var(--burg-solid)]" : "bg-[var(--rule)]"}`} />}
            <span aria-hidden="true" className={`relative z-10 mx-auto grid h-[26px] w-[26px] place-items-center rounded-full border-2 font-ui text-[11px] font-bold ${i <= current ? "border-[var(--burg-solid)] bg-[var(--burg-solid)] text-[#fbf7ee]" : "border-[var(--rule2)] bg-[var(--paper3)] text-[var(--ink2)]"}`}>{i + 1}</span>
            <span className={`label-sm mt-2 block ${i <= current ? "text-[var(--burg)]" : "text-[var(--ink2)]"}`} style={{ letterSpacing: ".08em" }}>{s.label}</span>
          </li>
        ))}
      </ol>
      {(order.deliveryEstimate || order.deliveryMessage) && (
        <div className="mt-4 border-l-2 border-[var(--brass2)] bg-[var(--paper2)] px-4 py-3 text-sm">
          {order.deliveryEstimate && <p><span className="font-ui font-semibold">Delivery estimate:</span> {order.deliveryEstimate}</p>}
          {order.deliveryMessage && <p className="mt-1 text-[var(--ink2)]">{order.deliveryMessage}</p>}
        </div>
      )}
    </div>
  );
}
