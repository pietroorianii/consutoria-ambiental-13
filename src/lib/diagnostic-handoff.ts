/**
 * Ponte entre o Diagnóstico gratuito (/diagnostico) e o Pedido de orçamento (/request-quote).
 *
 * Regra do site:
 *  - Diagnóstico = orientação na tela. NADA é enviado para a Axis.
 *  - Orçamento   = pedido que chega ao engenheiro. Se vier do diagnóstico, as respostas vão junto.
 */
export interface DiagnosticHandoff {
  summary: string; // texto pronto (vai na descrição do pedido e no WhatsApp)
  headline: string; // "Caminho provável: ..."
  serviceId?: string; // serviço do catálogo mais indicado
  situation?: "novo" | "renovar" | "sem_licenca" | "notificado";
  sector?: string; // rótulo legível
  size?: string; // rótulo legível
}

const KEY = "axis-diagnostico-v2";

export const saveDiagnosticHandoff = (h: DiagnosticHandoff) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* armazenamento indisponível: o pedido segue sem pré-preencher */
  }
};

export const readDiagnosticHandoff = (): DiagnosticHandoff | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const h = JSON.parse(raw) as DiagnosticHandoff;
    return typeof h?.summary === "string" && typeof h?.headline === "string" ? h : null;
  } catch {
    return null;
  }
};

export const clearDiagnosticHandoff = () => {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.removeItem("axis-diagnostico"); // chave da versão anterior
  } catch {
    /* ignore */
  }
};
