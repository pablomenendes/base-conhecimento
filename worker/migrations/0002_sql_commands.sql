-- Comandos SQL da tela "Comandos SQL" (só para quem está logado).
-- Tabela separada de knowledge_contents de propósito: comando SQL nunca
-- entra na listagem pública, na busca, no assistente ou no MCP.
-- O Worker também cria a tabela na primeira chamada autenticada, porque
-- o workflow de publicação faz deploy sem aplicar migrations.
CREATE TABLE IF NOT EXISTS sql_commands (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('select', 'update')),
  command_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS sql_commands_order
  ON sql_commands(kind, title);
