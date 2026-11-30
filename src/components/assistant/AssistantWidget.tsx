import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { Bot, MessageCircle, SendHorizonal, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { whatsappUrl } from "@/config/company";

/**
 * Assistente de IA da Axis. A chave do provedor fica na Edge Function `assistente` (nunca no navegador).
 * Se a função estiver fora do ar ou no limite, o chat não trava: oferece o WhatsApp com o caso já escrito.
 */
type Msg = { role: "user" | "assistant"; content: string };

const MAX_INPUT = 500;
const MAX_USER_TURNS = 8;

const starters = [
  "Preciso de licença para minha atividade?",
  "Recebi uma notificação do IAT",
  "Como renovar minha licença?",
  "Quanto tempo leva um licenciamento?",
];

const greeting: Msg = {
  role: "assistant",
  content:
    "Oi! Sou o assistente virtual da Axis. Tiro dúvidas iniciais sobre licenciamento ambiental no Paraná. Quem analisa o seu caso é o engenheiro responsável.",
};

function handoffMessage(messages: Msg[]): string {
  const mine = messages.filter((m) => m.role === "user").map((m) => m.content.replace(/\s+/g, " ").trim());
  if (mine.length === 0) return "Olá! Vim pelo site da Axis e gostaria de falar sobre um serviço ambiental.";
  const summary = mine.join(" | ").slice(0, 600);
  return `Olá! Conversei com o assistente do site da Axis. Meu caso: ${summary}`;
}

export function AssistantWidget() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([greeting]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const userTurns = useMemo(() => messages.filter((m) => m.role === "user").length, [messages]);
  const hasConversation = userTurns > 0;
  const limitReached = userTurns >= MAX_USER_TURNS;
  const hidden = pathname.startsWith("/request-quote");

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, failed]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (hidden) return null;

  const send = async (text: string) => {
    const content = text.trim().slice(0, MAX_INPUT);
    if (!content || loading || limitReached) return;
    const next: Msg[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setFailed(false);
    setLoading(true);
    try {
      // O primeiro "greeting" é só da interface: não vai para a IA.
      const payload = next.slice(1);
      const { data, error } = await supabase.functions.invoke("assistente", { body: { messages: payload } });
      if (error || !data?.reply) throw new Error("assistente_indisponivel");
      setMessages((m) => [...m, { role: "assistant", content: String(data.reply) }]);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  const waHref = whatsappUrl(handoffMessage(messages));

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir o assistente virtual da Axis"
          className="fixed bottom-24 right-4 z-50 flex items-center gap-2 rounded-full bg-brand-dark px-4 py-3 font-display text-sm font-semibold text-brand-cream shadow-2xl shadow-black/30 ring-1 ring-brand-lime/50 transition-transform hover:scale-[1.03] md:right-5"
        >
          <Bot className="h-5 w-5 text-brand-lime" aria-hidden="true" />
          Tirar dúvida com a IA
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="Assistente virtual da Axis"
          className="fixed inset-x-3 bottom-3 z-[60] flex max-h-[min(78vh,640px)] flex-col overflow-hidden rounded-2xl border border-brand-lime/30 bg-brand-abyss text-brand-cream shadow-2xl shadow-black/50 sm:inset-x-auto sm:right-5 sm:w-[400px]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-lime/15">
                <Bot className="h-4 w-4 text-brand-lime" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="font-display text-sm font-semibold">Assistente Axis</p>
                <p className="text-xs text-brand-silver/80">IA para dúvidas iniciais</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar o assistente"
              className="rounded-full p-1.5 text-brand-silver hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <p
                  className={
                    m.role === "user"
                      ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand-lime px-3.5 py-2 text-sm text-brand-dark"
                      : "max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white/10 px-3.5 py-2 text-sm leading-relaxed"
                  }
                >
                  {m.content}
                </p>
              </div>
            ))}

            {!hasConversation && (
              <div className="flex flex-wrap gap-2 pt-1">
                {starters.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void send(s)}
                    className="rounded-full border border-brand-lime/40 px-3 py-1.5 text-left text-xs text-brand-cream transition-colors hover:bg-brand-lime hover:text-brand-dark"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {loading && <p className="text-xs text-brand-silver/80">Digitando…</p>}

            {failed && (
              <p className="rounded-xl border border-amber-300/40 bg-amber-300/10 px-3 py-2 text-sm">
                Não consegui responder agora. Para não te deixar esperando, fale direto com o engenheiro: já levo o seu caso escrito.
              </p>
            )}

            {limitReached && !failed && (
              <p className="rounded-xl border border-brand-lime/30 bg-brand-lime/10 px-3 py-2 text-sm">
                Para um caso com tanto detalhe, o melhor é falar direto com o engenheiro.
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-white/10 px-4 pb-4 pt-3">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#20bd5a]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Falar com o engenheiro no WhatsApp
            </a>

            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <label htmlFor="assistente-input" className="sr-only">
                Sua pergunta
              </label>
              <input
                id="assistente-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                disabled={loading || limitReached}
                placeholder={limitReached ? "Continue pelo WhatsApp" : "Escreva sua dúvida"}
                autoComplete="off"
                className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-brand-cream placeholder:text-brand-silver/60 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={loading || limitReached || !input.trim()}
                aria-label="Enviar pergunta"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-lime text-brand-dark disabled:opacity-40"
              >
                <SendHorizonal className="h-4 w-4" />
              </button>
            </form>

            <p className="text-[11px] leading-snug text-brand-silver/70">
              Resposta gerada por IA, só orientação geral: não substitui a análise técnica. Não envie CPF, CNPJ ou senhas.
            </p>
          </div>
        </section>
      )}
    </>
  );
}
