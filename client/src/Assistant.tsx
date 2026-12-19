// Ask Assistant — floating store assistant on every storefront page,
// like YOUR JEWEL HOUSE. Answers come from the live store data already
// loaded by the app (books, categories, prices, stock, settings, own
// orders), so suggested books show real price/stock with View and
// Add to Cart. Quick questions are in English; replies follow the
// customer's language (English / Roman Urdu / Urdu script).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, ShoppingBag, Sparkles, X } from "lucide-react";
import type { Book } from "./api";
import { BookCover, rs, stockLabel } from "./lib";
import { answerQuestion, GREETING_EN, QUICK_PROMPTS, type AssistantContext, type AssistantReply } from "./assistantBrain";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  books?: Book[];
  action?: AssistantReply["action"];
}

export function AskAssistant({ ctx, onOpenBook, onAdd, onGo }: {
  ctx: AssistantContext;
  onOpenBook: (id: number) => void;
  onAdd: (book: Book) => void;
  onGo: (view: "catalogue" | "cart" | "account" | "auth" | "checkout") => void;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([{ role: "assistant", text: GREETING_EN }]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setOpen(false); }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function ask(text: string) {
    const q = text.trim();
    if (!q) return;
    const reply = answerQuestion(q, ctx);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: q },
      { role: "assistant", text: reply.text, books: reply.books, action: reply.action },
    ]);
    setInput("");
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label="Open Ask Assistant"
          className="fixed bottom-3 right-3 z-[85] flex min-h-[40px] items-center gap-1.5 border border-[var(--brass2)] bg-[var(--burg-solid)] px-3 py-2 font-ui text-[10px] font-bold uppercase tracking-[.1em] text-[#fbf7ee] shadow-[0_10px_30px_rgba(42,29,24,.35)] transition hover:bg-[var(--burg2)] sm:bottom-6 sm:right-6 sm:min-h-[52px] sm:gap-2 sm:px-4 sm:py-3 sm:text-[12px] sm:tracking-[.14em] pb-safe">
          <MessageCircle size={19} aria-hidden="true" className="h-[15px] w-[15px] sm:h-[19px] sm:w-[19px]" />
          Ask Assistant
        </button>
      )}
      {open && (
        <section aria-label="Ask Assistant chat"
          className="fixed inset-x-3 bottom-3 z-[90] flex h-[min(80dvh,640px)] flex-col border border-[var(--rule2)] bg-[var(--paper3)] shadow-[0_24px_60px_rgba(42,29,24,.4)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px] md:w-[420px] pb-safe">
          <header className="flex items-center gap-3 bg-[var(--burg2)] px-4 py-3 text-[#fbf4e2]">
            <span className="grid h-10 w-10 shrink-0 place-items-center border border-[#b08d3e] text-[#d9b96a]">
              <Sparkles size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[20px] font-semibold leading-none">Ask Assistant</h2>
              <p className="mt-1 font-ui text-[10px] font-semibold uppercase tracking-[.18em] text-[#cdb287]">
                {ctx.settings.storeName}
              </p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant"
              className="grid h-10 w-10 shrink-0 place-items-center text-[#fbf4e2] hover:bg-white/10">
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3.5 py-4 sm:px-4" aria-live="polite">
            <div className="flex flex-col gap-3">
              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className={`max-w-[88%] ${m.role === "user"
                    ? "bg-[var(--burg-solid)] px-3.5 py-2.5 text-[#fbf7ee]"
                    : "border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5 text-[var(--ink)]"}`}>
                    <p className="whitespace-pre-line break-words text-[14px] leading-relaxed">{m.text}</p>
                    {m.books && m.books.length > 0 && (
                      <div className="mt-3 flex flex-col gap-2">
                        {m.books.map((b) => {
                          const out = !b.unlimited && b.stock <= 0;
                          return (
                            <div key={b.id} className="flex gap-3 border border-[var(--rule)] bg-[var(--paper3)] p-2">
                              <button type="button" onClick={() => { onOpenBook(b.id); setOpen(false); }}
                                aria-label={`View ${b.title}`} className="h-[72px] w-[52px] shrink-0 cursor-pointer overflow-hidden p-0">
                                <BookCover book={b} compact />
                              </button>
                              <div className="min-w-0 flex-1">
                                <button type="button" onClick={() => { onOpenBook(b.id); setOpen(false); }}
                                  className="block w-full cursor-pointer text-left">
                                  <span className="font-display line-clamp-2 text-[16px] font-semibold leading-tight">{b.title}</span>
                                  <span className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                                    <span className="font-display text-[16px] font-bold text-[var(--burg)]">{rs(b.price)}</span>
                                    {b.compareAtPrice != null && b.compareAtPrice > b.price && (
                                      <span className="text-[11px] text-[var(--ink2)] line-through">{rs(b.compareAtPrice)}</span>
                                    )}
                                    <span className={`font-ui text-[10px] font-semibold uppercase tracking-[.1em] ${out ? "text-[var(--burg)]" : "text-[var(--brass)]"}`}>
                                      {stockLabel(b)}
                                    </span>
                                  </span>
                                </button>
                                <span className="mt-1.5 flex gap-2">
                                  <button type="button" onClick={() => { onOpenBook(b.id); setOpen(false); }}
                                    className="border border-[var(--burg)] px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[.12em] text-[var(--burg)] transition hover:bg-[var(--burg-solid)] hover:text-[#fbf7ee]">
                                    View
                                  </button>
                                  <button type="button" disabled={out} onClick={() => onAdd(b)}
                                    className="flex items-center gap-1.5 bg-[var(--burg-solid)] px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[.12em] text-[#fbf7ee] transition hover:bg-[var(--burg2)] disabled:cursor-not-allowed disabled:opacity-45">
                                    <ShoppingBag size={12} aria-hidden="true" />
                                    {out ? "Out of Stock" : "Add to Cart"}
                                  </button>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {m.action && (
                      <button type="button" onClick={() => { onGo(m.action!.view); setOpen(false); }}
                        className="btn solid small mt-3 min-h-[38px] px-4 text-[10px]">
                        {m.action.label}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--rule)] px-3.5 pb-2 pt-2.5 sm:px-4">
            <div className="flex flex-wrap gap-1.5" aria-label="Quick questions">
              {QUICK_PROMPTS.map((p) => (
                <button key={p} type="button" onClick={() => ask(p)}
                  className="border border-[var(--rule2)] bg-[var(--paper)] px-2.5 py-1.5 font-ui text-[11px] font-semibold text-[var(--burg)] transition hover:border-[var(--burg)] hover:bg-[var(--paper2)]">
                  {p}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="mt-2.5 flex gap-2">
              <label htmlFor="klr-assistant-input" className="sr-only">Ask the assistant</label>
              <input id="klr-assistant-input" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about books, prices, delivery…"
                className="field min-h-[46px] flex-1 px-3 py-2.5 text-[15px]" autoComplete="off" />
              <button type="submit" aria-label="Send message" disabled={!input.trim()}
                className="grid min-h-[46px] w-[52px] shrink-0 place-items-center bg-[var(--burg-solid)] text-[#fbf7ee] transition hover:bg-[var(--burg2)] disabled:opacity-45">
                <Send size={18} aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  );
}
