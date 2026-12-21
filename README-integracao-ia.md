# Consulta da base por IA

A API de consulta e o MCP usam os tutoriais originais de `base-conhecimento-dados.js` e os registros do banco central. Uma edição que informa `substituiId` aparece no lugar do original. Conteúdos guardados apenas no navegador não entram na consulta até serem salvos no banco central.

## Validar no computador

Com Node.js 22.13 ou mais recente, execute na pasta do projeto

```powershell
node .\worker\preview.mjs
```

A prévia atende em `http://127.0.0.1:8788`. Ela usa o SQLite local em `instance/sig2000-knowledge.sqlite3`, se existir. Sem esse arquivo, mostra apenas os originais.

Para consultar também os registros de uma API central existente, abra outro terminal e informe a URL do Worker antes de iniciar a prévia

```powershell
$env:SIG2000_API_BASE = "https://URL-DO-WORKER"
node .\worker\preview.mjs
```

Experimente a busca no navegador ou no PowerShell

```powershell
Invoke-RestMethod "http://127.0.0.1:8788/api/knowledge/search?menu=613&modulo=Produtos"
Invoke-RestMethod "http://127.0.0.1:8788/api/knowledge/modules"
```

Para conferir a conversa MCP manualmente

```powershell
$body = '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"consultar_menu","arguments":{"menu":"613","modulo":"Produtos"}}}'
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8788/mcp" -ContentType "application/json" -Body $body
```

Um cliente com suporte a MCP por HTTP pode usar `http://127.0.0.1:8788/mcp` enquanto a prévia estiver aberta. O servidor oferece transporte HTTP com respostas JSON, sem sessões persistentes, e negocia as versões 2025-06-18 e 2025-03-26.

## Consultas disponíveis

| Rota REST | Resultado |
| --- | --- |
| `GET /api/knowledge/search?q=cancelamento&modulo=Produtos` | Busca por palavras, com filtro opcional de módulo e menu |
| `GET /api/knowledge/search?menu=613&limite=10` | Busca por menu, com até 20 resultados |
| `GET /api/knowledge/modules` | Lista módulos |
| `GET /api/knowledge/tutorial/{id}` | Retorna o tutorial completo e o link do site |

As ferramentas MCP são `buscar_conteudo`, `consultar_menu`, `listar_modulos` e `obter_tutorial`. A busca retorna resumos e IDs. Use `obter_tutorial` para recuperar as seções completas.

## Depois da validação

As rotas fazem parte do Worker existente. Após publicar o Worker, o endereço MCP será a URL dele seguida de `/mcp`. A API de consulta é pública como a leitura atual da base e não altera registros. Para outro endereço do site, configure `SITE_BASE` no ambiente do Worker.

O assistente do site consulta a API de busca e recupera os tutoriais encontrados. Quando não há um modelo de IA disponível no navegador, mostra trechos dos registros e links para os tutoriais. Se a API estiver indisponível, usa a busca local do site.

O fluxo `Publicar API e MCP` publica o Worker quando o segredo `CLOUDFLARE_API_TOKEN` está disponível no GitHub. Sem ele, a etapa de publicação é ignorada e o fluxo registra um aviso. O GitHub Pages é publicado pelo fluxo separado do site.
