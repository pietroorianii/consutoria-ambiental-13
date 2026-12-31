import { Controller } from "react-hook-form";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Clock, Loader2, MessageCircle, ShieldCheck } from "lucide-react";
import { PageWrapper } from "@/components/ui/page-wrapper";
import { MetaTags } from "@/components/layout/MetaTags";
import { AxisPageHero } from "@/components/brand/AxisPageHero";
import { axisImages } from "@/components/brand/assets";
import { SuccessDialog } from "@/components/quote-request/SuccessDialog";
import { useQuoteRequest, NOT_SURE } from "@/hooks/use-quote-request";
import { situations, formatPhone } from "@/types/quote-request";
import { catalog } from "@/data/serviceCatalog";
import { company, whatsappUrl } from "@/config/company";
import { LGPD_NOTICE } from "@/lib/spam-guard";
import { cn } from "@/lib/utils";

const cities = ["Ponta Grossa", "Castro", "Carambeí", "Palmeira", "Telêmaco Borba", "Tibagi", "Arapoti", "Piraí do Sul", "Jaguariaíva", "Irati", "Curitiba", "Guarapuava", "Prudentópolis", "Ipiranga", "Imbituva"];

const Err = ({ msg }: { msg?: string }) => (msg ? <p role="alert" className="mt-2 text-sm text-red-600">{msg}</p> : null);

const inputCls =
  "h-12 w-full rounded-xl border border-brand-dark/15 bg-white px-4 text-brand-dark placeholder:text-brand-dark/35 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20";

const RequestQuotePage = () => {
  const { form, step, next, back, onSubmit, diagnostic, dropDiagnostic, isSubmitting, showSuccess, setShowSuccess, fallbackUrl, honeypotProps } = useQuoteRequest();
  const { register, control, formState: { errors }, watch } = form;
  const service = watch("service");
  const situation = watch("situation");

  const serviceOptions = [...catalog.map((s) => s.title), NOT_SURE];

  return (
    <PageWrapper>
      <MetaTags
        title="Pedir orçamento | Axis Soluções Ambientais"
        description="Peça um orçamento de consultoria ambiental em menos de 1 minuto. Resposta em até 1 dia útil."
      />
      <AxisPageHero
        title={<>Peça seu orçamento <span className="font-semibold text-brand-lime">em menos de 1 minuto.</span></>}
        description="Este pedido chega direto ao engenheiro responsável, que responde com uma proposta. Três cliques sobre o seu caso e um contato; o resto a gente conversa."
        image={axisImages.seedling}
      />

      <section className="bg-brand-cream py-12 md:py-16">
        <div className="container grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
          {/* Formulário */}
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="relative overflow-hidden rounded-[1.5rem] border border-brand-dark/10 bg-white shadow-[0_30px_60px_-40px_rgba(6,24,33,0.45)]"
          >
            <input {...honeypotProps} />

            {/* Deixa claro o que é este formulário e como ele se liga ao diagnóstico */}
            {diagnostic ? (
              <div className="flex items-start justify-between gap-4 border-b border-brand-accent/20 bg-brand-accent/5 px-6 py-4 text-sm md:px-8">
                <p className="text-brand-dark/80">
                  <span className="font-semibold text-brand-dark">Seu diagnóstico vai junto com o pedido.</span> {diagnostic.headline}. Já marcamos o serviço e a situação; falta a cidade e o contato.
                </p>
                <button type="button" onClick={dropDiagnostic} className="shrink-0 font-semibold text-brand-accent underline-offset-4 hover:underline">
                  Não enviar
                </button>
              </div>
            ) : (
              <p className="border-b border-brand-dark/10 bg-brand-cream/60 px-6 py-3 text-sm text-brand-dark/70 md:px-8">
                Ainda não sabe do que precisa? <Link to="/diagnostico" className="font-semibold text-brand-accent underline-offset-4 hover:underline">Faça o diagnóstico gratuito</Link>: 2 minutos, resultado na tela e nada é enviado.
              </p>
            )}

            {/* Indicador de etapas */}
            <div className="flex items-center gap-3 border-b border-brand-dark/10 px-6 py-4 md:px-8">
              {[1, 2].map((n) => (
                <div key={n} className="flex items-center gap-2">
                  <span className={cn("grid h-7 w-7 place-items-center rounded-full text-sm font-semibold", step >= n ? "bg-brand-dark text-white" : "bg-brand-dark/10 text-brand-dark/50")}>
                    {step > n ? <Check className="h-4 w-4" /> : n}
                  </span>
                  <span className={cn("text-sm font-medium", step === n ? "text-brand-dark" : "text-brand-dark/45")}>{n === 1 ? "Seu caso" : "Contato"}</span>
                  {n === 1 && <span className="mx-1 h-px w-8 bg-brand-dark/15" />}
                </div>
              ))}
              <span className="ml-auto hidden items-center gap-1.5 text-xs text-brand-dark/50 sm:flex"><Clock className="h-3.5 w-3.5" /> menos de 1 minuto</span>
            </div>

            <div className="p-6 md:p-8">
              {step === 1 && (
                <div className="space-y-9">
                  <fieldset>
                    <legend className="font-display text-lg font-semibold text-brand-dark">1. Do que você precisa?</legend>
                    <Controller
                      control={control}
                      name="service"
                      render={({ field }) => (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {serviceOptions.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              aria-pressed={field.value === opt}
                              onClick={() => { field.onChange(opt); form.clearErrors("service"); }}
                              className={cn(
                                "rounded-full border px-4 py-2.5 text-sm font-medium transition-colors",
                                field.value === opt ? "border-brand-dark bg-brand-dark text-white" : "border-brand-dark/15 text-brand-dark/80 hover:border-brand-accent hover:text-brand-accent",
                                opt === NOT_SURE && field.value !== opt && "border-dashed",
                              )}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      )}
                    />
                    <Err msg={errors.service?.message} />
                  </fieldset>

                  <fieldset>
                    <legend className="font-display text-lg font-semibold text-brand-dark">2. Qual é a situação hoje?</legend>
                    <Controller
                      control={control}
                      name="situation"
                      render={({ field }) => (
                        <div className="mt-4 grid gap-2 sm:grid-cols-2">
                          {situations.map((s) => (
                            <button
                              key={s.value}
                              type="button"
                              aria-pressed={field.value === s.value}
                              onClick={() => { field.onChange(s.value); form.clearErrors("situation"); }}
                              className={cn(
                                "flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors",
                                field.value === s.value ? "border-brand-accent bg-brand-accent/5" : "border-brand-dark/12 hover:border-brand-accent",
                              )}
                            >
                              <span>
                                <span className="block font-display font-semibold text-brand-dark">{s.label}</span>
                                <span className="mt-0.5 block text-sm text-brand-dark/55">{s.hint}</span>
                              </span>
                              <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border", field.value === s.value ? "border-brand-accent bg-brand-accent text-white" : "border-brand-dark/20 text-transparent")}>
                                <Check className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    />
                    <Err msg={errors.situation?.message} />
                  </fieldset>

                  <div>
                    <label htmlFor="city" className="font-display text-lg font-semibold text-brand-dark">3. Em qual cidade?</label>
                    <p className="mt-1 text-sm text-brand-dark/55">Define se o processo é no IAT ou no município.</p>
                    <input id="city" list="pr-cities" autoComplete="address-level2" placeholder="Ex.: Ponta Grossa" className={cn(inputCls, "mt-3 max-w-sm")} {...register("city", { onChange: () => form.clearErrors("city") })} />
                    <datalist id="pr-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
                    <Err msg={errors.city?.message} />
                  </div>

                  <button type="button" onClick={next} className="axis-btn-solid w-full justify-center py-3.5 text-base sm:w-auto">
                    Continuar <ArrowRight className="h-5 w-5" />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="rounded-xl bg-brand-cream px-4 py-3 text-sm text-brand-dark/75">
                    <span className="font-semibold text-brand-dark">{service}</span> · {situations.find((s) => s.value === situation)?.label} · {watch("city")}
                    <button type="button" onClick={back} className="ml-2 font-semibold text-brand-accent">Alterar</button>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="fullName" className="text-sm font-semibold text-brand-dark">Seu nome</label>
                      <input id="fullName" autoComplete="name" className={cn(inputCls, "mt-2")} {...register("fullName")} />
                      <Err msg={errors.fullName?.message} />
                    </div>
                    <div>
                      <label htmlFor="phone" className="text-sm font-semibold text-brand-dark">WhatsApp</label>
                      <Controller
                        control={control}
                        name="phone"
                        render={({ field }) => (
                          <input
                            id="phone"
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel-national"
                            placeholder="(42) 99999-9999"
                            className={cn(inputCls, "mt-2")}
                            value={field.value}
                            onBlur={field.onBlur}
                            onChange={(e) => field.onChange(formatPhone(e.target.value))}
                          />
                        )}
                      />
                      <Err msg={errors.phone?.message} />
                    </div>
                    <div>
                      <label htmlFor="email" className="text-sm font-semibold text-brand-dark">E-mail <span className="font-normal text-brand-dark/45">(opcional)</span></label>
                      <input id="email" type="email" autoComplete="email" className={cn(inputCls, "mt-2")} {...register("email")} />
                      <Err msg={errors.email?.message} />
                    </div>
                    <div>
                      <label htmlFor="company" className="text-sm font-semibold text-brand-dark">Empresa <span className="font-normal text-brand-dark/45">(opcional)</span></label>
                      <input id="company" autoComplete="organization" className={cn(inputCls, "mt-2")} {...register("company")} />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="message" className="text-sm font-semibold text-brand-dark">Quer contar algo mais? <span className="font-normal text-brand-dark/45">(opcional)</span></label>
                    <textarea
                      id="message"
                      rows={3}
                      placeholder="Ex.: fábrica de móveis, 20 funcionários, licença vence em março."
                      className="mt-2 w-full rounded-xl border border-brand-dark/15 bg-white p-4 text-brand-dark placeholder:text-brand-dark/35 focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20"
                      {...register("message")}
                    />
                    <Err msg={errors.message?.message} />
                  </div>

                  <label className="flex cursor-pointer gap-3 text-xs leading-relaxed text-brand-dark/65">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" {...register("termsAccepted")} />
                    <span>
                      {LGPD_NOTICE} <a href="/privacidade" target="_blank" className="font-medium text-brand-accent underline">Política de Privacidade</a>
                    </span>
                  </label>
                  <Err msg={errors.termsAccepted?.message} />

                  {fallbackUrl && (
                    <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-brand-dark">
                      <p className="font-semibold">Não conseguimos registrar o pedido agora.</p>
                      <p className="mt-1 text-brand-dark/70">Seus dados já estão na mensagem: é só enviar pelo WhatsApp.</p>
                      <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex rounded-full bg-brand-dark px-5 py-2.5 font-semibold text-white">
                        Enviar pelo WhatsApp
                      </a>
                    </div>
                  )}

                  <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <button type="button" onClick={back} className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-brand-dark/60 hover:text-brand-dark">
                      <ArrowLeft className="h-4 w-4" /> Voltar
                    </button>
                    <button type="submit" disabled={isSubmitting} className="axis-btn-solid justify-center py-3.5 text-base disabled:opacity-60">
                      {isSubmitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Enviando...</> : <>Enviar pedido de orçamento <ArrowRight className="h-5 w-5" /></>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>

          {/* Lateral: confiança + atalho */}
          <aside className="space-y-4">
            <div className="rounded-[1.25rem] bg-white p-6">
              <p className="font-display font-semibold text-brand-dark">O que acontece depois</p>
              <ol className="mt-4 space-y-4 text-sm text-brand-dark/70">
                {[
                  `Um engenheiro analisa o seu caso em ${company.responseTime}.`,
                  "Você recebe uma ligação ou mensagem para tirar as dúvidas.",
                  "Enviamos a proposta com escopo, prazo e valor. Sem compromisso.",
                ].map((t, i) => (
                  <li key={t} className="flex gap-3">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-accent/10 text-xs font-semibold text-brand-accent">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
              <p className="mt-5 flex items-center gap-2 border-t border-brand-dark/10 pt-4 text-xs text-brand-dark/55">
                <ShieldCheck className="h-4 w-4 text-brand-accent" /> Responsável técnico: {company.crea}
              </p>
            </div>
            <a
              href={whatsappUrl("Olá! Quero um orçamento de consultoria ambiental.")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-[1.25rem] bg-brand-dark p-6 text-white transition-colors hover:bg-brand-primary"
            >
              <MessageCircle className="h-8 w-8 shrink-0 text-brand-lime" />
              <span>
                <span className="block font-display font-semibold">Prefere conversar?</span>
                <span className="text-sm text-brand-silver/75">Chame direto no WhatsApp</span>
              </span>
            </a>
          </aside>
        </div>
      </section>

      <SuccessDialog showSuccess={showSuccess} setShowSuccess={setShowSuccess} />
    </PageWrapper>
  );
};

export default RequestQuotePage;
