import { buscarConteudos, carregarConhecimento } from "./knowledge.js";

const string = description => ({ type: "string", description });
const schema = (properties = {}, required = []) => ({ type: "object", properties, required, additionalProperties: false });
const tools = [
  {
    name: "buscar_conteudo",
    description: "Busca guias e erros da base SIG2000 por palavras, módulo ou número de menu. Retorna resumos e IDs.",
    inputSchema: schema({
      q: string("Dúvida ou palavras da busca."),
      modulo: string("Nome do módulo, por exemplo Produtos."),
      menu: string("Número do menu, como texto."),
      limite: { type: "integer", minimum: 1, maximum: 20, description: "Máximo de resultados, padrão 10." },
    }),
  },
  {
    name: "consultar_menu",
    description: "Lista os guias e erros associados a um número de menu, com módulo opcional.",
    inputSchema: schema({ menu: string("Número do menu."), modulo: string("Nome do módulo.") }, ["menu"]),
  },
  {
    name: "listar_modulos",
    description: "Lista os módulos disponíveis na base SIG2000.",
    inputSchema: schema(),
  },
  {
    name: "obter_tutorial",
    description: "Obtém o texto completo de um guia ou erro pelo ID retornado na busca.",
    inputSchema: schema({ id: string("ID do registro.") }, ["id"]),
  },
];

function validar(nome, args) {
  const tool = tools.find(t => t.name === nome);
  if (!tool || !args || typeof args !== "object" || Array.isArray(args)) throw new Error("Ferramenta ou argumentos inválidos.");
  const { properties, required } = tool.inputSchema;
  if (required.some(k => !(k in args)) || Object.keys(args).some(k => !(k in properties))) throw new Error("Argumentos inválidos.");
  for (const [k, v] of Object.entries(args)) {
    const p = properties[k];
    if ((p.type === "string" && (typeof v !== "string" || v.length > 500)) ||
        (p.type === "integer" && (!Number.isInteger(v) || v < p.minimum || v > p.maximum))) throw new Error("Argumentos inválidos.");
  }
  if (nome === "consultar_menu" && !/^\d{1,12}$/.test(args.menu)) throw new Error("Número de menu inválido.");
}

export async function executarFerramenta(nome, args, env) {
  validar(nome, args);
  const { registros, modulos } = await carregarConhecimento(env);
  if (nome === "listar_modulos") return { modulos };
  if (nome === "obter_tutorial") {
    const registro = registros.find(d => d.id === args.id);
    if (!registro) throw new Error("Registro não encontrado.");
    return registro;
  }
  if (nome === "consultar_menu" && !args.menu) throw new Error("Informe o número do menu.");
  return { resultados: buscarConteudos(registros, args) };
}

const rpc = (id, result) => ({ jsonrpc: "2.0", id, result });
const erro = (id, code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
const versoes = ["2025-06-18", "2025-03-26"];

// O transporte HTTP usa respostas JSON sem manter sessões no Worker.
export async function responderRpc(message, env) {
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" ||
      typeof message.method !== "string" || ("id" in message && !["string", "number"].includes(typeof message.id))) {
    return erro(null, -32600, "Invalid Request");
  }
  const { id, method, params } = message;
  if (!("id" in message)) return null;
  if (method === "initialize") {
    const requested = params?.protocolVersion;
    return rpc(id, {
      protocolVersion: versoes.includes(requested) ? requested : versoes[0],
      capabilities: { tools: {} },
      serverInfo: { name: "sig2000-knowledge", version: "1.0.0" },
      instructions: "Consulte a base SIG2000 e use os links dos registros como fonte.",
    });
  }
  if (method === "ping") return rpc(id, {});
  if (method === "tools/list") return rpc(id, { tools });
  if (method === "tools/call") {
    if (!tools.some(t => t.name === params?.name)) return erro(id, -32602, "Ferramenta desconhecida.");
    try {
      const result = await executarFerramenta(params.name, params.arguments ?? {}, env);
      return rpc(id, { content: [{ type: "text", text: JSON.stringify(result) }] });
    } catch (cause) {
      return rpc(id, { isError: true, content: [{ type: "text", text: cause.message || "Não foi possível consultar a base." }] });
    }
  }
  return erro(id, -32601, "Method not found");
}

export async function mcpHttp(request, env) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const version = request.headers.get("MCP-Protocol-Version");
  if (version && !versoes.includes(version)) return new Response("Versão MCP não suportada.", { status: 400 });
  let message;
  try { message = await request.json(); }
  catch { return Response.json(erro(null, -32700, "Parse error"), { status: 400 }); }
  const response = await responderRpc(message, env);
  return response === null ? new Response(null, { status: 202 }) : Response.json(response);
}
