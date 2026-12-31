/**
 * Gera supabase/functions/assistente/knowledge.ts a partir das mesmas fontes que alimentam o site
 * (src/config/company.ts, src/data/serviceCatalog.ts, src/data/legalUpdates.ts).
 * Assim o assistente nunca fala algo diferente do site.
 *
 * Rode sempre que mexer em serviços, dados da empresa ou no Radar normativo:
 *   npm run gen:assistente
 */
import { build } from "esbuild";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const tmp = mkdtempSync(join(tmpdir(), "axis-kn-"));
const out = join(tmp, "bundle.mjs");

// Os módulos do site importam ícones e imagens; aqui só queremos os textos.
const stubs = {
  name: "stubs",
  setup(b) {
    b.onResolve({ filter: /^lucide-react$/ }, () => ({ path: "lucide", namespace: "stub" }));
    b.onResolve({ filter: /^@\/components\/brand\/assets$/ }, () => ({ path: "assets", namespace: "stub" }));
    b.onResolve({ filter: /^@\// }, (a) => ({ path: join(root, "src", a.path.slice(2) + ".ts") }));
    b.onLoad({ filter: /^lucide$/, namespace: "stub" }, () => ({
      contents: "export const Leaf = null, TreePine = null, Droplets = null, ShieldCheck = null, FileText = null, Wind = null, Sprout = null, ClipboardCheck = null, Briefcase = null, GraduationCap = null;",
      loader: "js",
    }));
    b.onLoad({ filter: /^assets$/, namespace: "stub" }, () => ({
      contents: "export const axisImages = new Proxy({}, { get: () => '' });",
      loader: "js",
    }));
  },
};

await build({
  stdin: {
    contents: `
      export { company } from "@/config/company";
      export { catalog, families } from "@/data/serviceCatalog";
      export { legalUpdates, LEGAL_UPDATES_REVIEWED_AT } from "@/data/legalUpdates";
    `,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  outfile: out,
  plugins: [stubs],
  logLevel: "error",
});

const { company, catalog, families, legalUpdates, LEGAL_UPDATES_REVIEWED_AT } = await import(pathToFileURL(out).href);
rmSync(tmp, { recursive: true, force: true });

const services = catalog
  .map(
    (s) =>
      `- ${s.title}: ${s.short} (/service/${s.id})`,
  )
  .join("\n");

// Cada norma vai com o que muda, quem é afetado e a fonte: o assistente só pode citar o que estiver aqui.
const legal = legalUpdates
  .map((u) => `- [${u.date}] (${u.scope}) ${u.title}. O que muda: ${u.change} Quem é afetado: ${u.who} Fonte: ${u.sourceLabel}.`)
  .join("\n");

const knowledge = `# EMPRESA
${company.name}, consultoria ambiental de engenharia em ${company.address.city}/${company.address.state}.
Responsável técnico: engenheiro químico, ${company.crea}.
Atende: ${company.cities.join(", ")} e demais cidades do Paraná.
Atendimento: ${company.hours}. Retorno: ${company.responseTime}.

# SERVIÇOS (única lista de serviços que existe)
${services}

# RADAR NORMATIVO (única lista de normas que você pode citar; revisada em ${LEGAL_UPDATES_REVIEWED_AT}; pode estar desatualizada depois disso)
${legal}

# PÁGINAS ÚTEIS
/diagnostico (diagnóstico gratuito: orientação na tela em 2 minutos, nada é enviado à Axis), /request-quote (pedido de orçamento: chega ao engenheiro, que responde com proposta em até 1 dia útil), /services (todos os serviços), /faq, /contact.
`;

const file = `// ARQUIVO GERADO por scripts/gen-assistant-knowledge.mjs — não edite à mão.
// Rode \`npm run gen:assistente\` depois de mudar serviços, dados da empresa ou o Radar normativo.
export const KNOWLEDGE = ${JSON.stringify(knowledge)};
`;

writeFileSync(join(root, "supabase/functions/assistente/knowledge.ts"), file);
console.log(`knowledge.ts gerado (${knowledge.length} caracteres, ~${Math.round(knowledge.length / 3.5)} tokens)`);
