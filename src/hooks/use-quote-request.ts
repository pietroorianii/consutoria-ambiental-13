import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formSchema, stepFields, situations, type FormValues } from "@/types/quote-request";
import { catalogById } from "@/data/serviceCatalog";
import { useSpamGuard } from "@/lib/spam-guard";
import { whatsappUrl } from "@/config/company";
import { readDiagnosticHandoff, clearDiagnosticHandoff, type DiagnosticHandoff } from "@/lib/diagnostic-handoff";

export const NOT_SURE = "Não sei, quero orientação";

export const useQuoteRequest = () => {
  const [params] = useSearchParams();
  const { isLikelyBot, honeypotProps } = useSpamGuard();
  const [step, setStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  // Vindo do Diagnóstico (?origem=diagnostico), as respostas seguem junto no pedido. Só nesse caso:
  // quem abre o orçamento por outro caminho não recebe dados de um diagnóstico antigo.
  const [diagnostic, setDiagnostic] = useState<DiagnosticHandoff | null>(() =>
    params.get("origem") === "diagnostico" ? readDiagnosticHandoff() : null,
  );
  const dropDiagnostic = () => {
    setDiagnostic(null);
    clearDiagnosticHandoff();
  };

  // ?servico=<id> (página de um serviço) ou o serviço indicado pelo diagnóstico já marcam a opção.
  const preService = catalogById[params.get("servico") ?? diagnostic?.serviceId ?? ""]?.title ?? "";

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onTouched",
    defaultValues: {
      service: preService,
      situation: diagnostic?.situation,
      city: "",
      fullName: "",
      phone: "",
      email: "",
      company: "",
      message: "",
      termsAccepted: false as unknown as true,
    },
  });

  // Valida a etapa 1 direto no esquema (evita erro "preso" após uma tentativa inválida).
  const next = () => {
    const v = form.getValues();
    const r = formSchema.pick({ service: true, situation: true, city: true }).safeParse({ service: v.service, situation: v.situation, city: v.city });
    form.clearErrors(stepFields[1]);
    if (r.success) {
      setStep(2);
      return;
    }
    r.error.issues.forEach((i) => form.setError(i.path[0] as keyof FormValues, { message: i.message }));
  };
  const back = () => setStep(1);

  const summary = (d: FormValues) => {
    const sit = situations.find((s) => s.value === d.situation)?.label ?? d.situation;
    return [
      "Pedido de orçamento pelo site:",
      `• Serviço: ${d.service}`,
      `• Situação: ${sit}`,
      `• Cidade: ${d.city}`,
      `• Nome: ${d.fullName}${d.company ? ` (${d.company})` : ""}`,
      `• WhatsApp: ${d.phone}`,
      d.email ? `• E-mail: ${d.email}` : "",
      d.message ? `• Detalhes: ${d.message}` : "",
      diagnostic ? `\n${diagnostic.summary}` : "",
    ].filter(Boolean).join("\n");
  };

  const onSubmit = async (d: FormValues) => {
    setIsSubmitting(true);
    setFallbackUrl(null);

    if (isLikelyBot()) {
      setShowSuccess(true);
      setIsSubmitting(false);
      return;
    }

    const sitLabel = situations.find((s) => s.value === d.situation)?.label ?? d.situation;
    try {
      // A tabela ORÇAMENTOS tem colunas obrigatórias do formulário antigo; as que não perguntamos mais
      // recebem "Não informado" e são levantadas depois, na conversa com o cliente.
      const { error } = await supabase.from("ORÇAMENTOS").insert({
        full_name: d.fullName.trim(),
        phone: d.phone,
        email: d.email.trim().toLowerCase(),
        company: d.company?.trim() || null,
        service: d.service,
        // "Origem" aparece no e-mail de aviso: você vê de cara se o pedido veio com diagnóstico.
        service_details: `${sitLabel} | Origem: ${diagnostic ? "diagnóstico gratuito" : "pedido direto"}`,
        location: d.city.trim(),
        deadline: d.situation === "notificado" ? "Urgente (notificação recebida)" : "A combinar",
        description: [d.message?.trim(), diagnostic?.summary].filter(Boolean).join("\n\n") || "Sem detalhes adicionais",
        has_license: d.situation === "renovar" ? "sim" : "não",
        has_notifications: d.situation === "notificado" ? "sim" : "não",
        segment: diagnostic?.sector ?? "Não informado",
        size: diagnostic?.size ?? "Não informado",
        document_id: "",
        terms_accepted: true,
        created_at: new Date().toISOString(),
      });
      if (error) throw error;

      clearDiagnosticHandoff();
      setDiagnostic(null);
      setShowSuccess(true);
      form.reset();
      setStep(1);
    } catch (err) {
      console.error("Erro ao enviar pedido de orçamento:", err);
      // Plano B: o lead nunca se perde.
      setFallbackUrl(whatsappUrl(summary(d)));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { form, step, next, back, onSubmit, diagnostic, dropDiagnostic, isSubmitting, showSuccess, setShowSuccess, fallbackUrl, honeypotProps };
};
