import { z } from "zod";

/**
 * Pedido de orçamento enxuto: só o necessário para a equipe responder com uma proposta inicial.
 * Documentos (CPF/CNPJ, porte, licenças anteriores etc.) são pedidos depois, na conversa.
 */
export const situations = [
  { value: "novo", label: "Vou abrir ou ampliar", hint: "Ainda não tenho licença" },
  { value: "renovar", label: "Preciso renovar", hint: "Já tenho licença" },
  { value: "sem_licenca", label: "Opero sem licença", hint: "Quero regularizar" },
  { value: "notificado", label: "Recebi notificação", hint: "Multa, auto ou ofício" },
] as const;

export type Situation = (typeof situations)[number]["value"];

const onlyDigits = (v: string) => v.replace(/\D/g, "");

export const formSchema = z.object({
  service: z.string().min(1, "Escolha um serviço ou \"Não sei\""),
  situation: z.enum(["novo", "renovar", "sem_licenca", "notificado"], { errorMap: () => ({ message: "Escolha a situação" }) }),
  city: z.string().trim().min(2, "Informe a cidade").max(80),
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome")
    .max(100)
    .regex(/^[\p{L}\s'.-]+$/u, "Use apenas letras no nome"),
  phone: z
    .string()
    .refine((v) => onlyDigits(v).length >= 10 && onlyDigits(v).length <= 11, "Informe o WhatsApp com DDD"),
  email: z.union([z.literal(""), z.string().trim().email("E-mail inválido")]),
  company: z.string().trim().max(120).optional().default(""),
  message: z.string().trim().max(1500, "Use no máximo 1.500 caracteres").optional().default(""),
  termsAccepted: z.literal(true, { errorMap: () => ({ message: "Precisamos do seu aceite para responder" }) }),
});

export type FormValues = z.infer<typeof formSchema>;

/** Campos de cada etapa (para validar só o que está na tela). */
export const stepFields: Record<1 | 2, (keyof FormValues)[]> = {
  1: ["service", "situation", "city"],
  2: ["fullName", "phone", "email", "company", "message", "termsAccepted"],
};

/** Máscara (42) 99999-9999 */
export const formatPhone = (v: string) => {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};
