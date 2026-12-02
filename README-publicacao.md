## Fala ai Pablo, deu certo kkk













# Base de conhecimento SIG2000

## Executar localmente com banco de dados

O projeto usa Python padrão e SQLite, sem instalar pacotes adicionais. No PowerShell, abra esta pasta e execute:

```powershell
python .\server.py
```

Abra `http://127.0.0.1:8000`. Na primeira gravação, informe a senha administrativa exibida no terminal onde o servidor foi iniciado. Os novos conteúdos ficam em `instance/sig2000-knowledge.sqlite3`.

Se o comando `python` não estiver disponível no computador, instale Python 3 e habilite o comando no PATH.

## API e banco central

O site publicado no GitHub Pages é estático. Para compartilhar os registros entre navegadores, este projeto usa uma API no Cloudflare Workers e um banco SQL Cloudflare D1. A faixa gratuita é apropriada para começar com uma base pequena; tem limites de uso e cada linha do D1 aceita até 2 MB. A API limita cada registro a 1,85 MB para deixar margem. Evite inserir imagens grandes ou muitas imagens no mesmo registro.

### Publicar a API

1. Crie ou acesse uma conta Cloudflare e instale Node.js no computador.
2. No PowerShell, na pasta do projeto, entre na pasta do Worker e autentique o Wrangler:

   ```powershell
   cd .\worker
   npx wrangler login
   ```

3. Crie o banco:

   ```powershell
   npx wrangler d1 create sig2000-knowledge
   ```

   Copie o `database_id` mostrado pelo comando para `database_id` em `worker/wrangler.jsonc`.

4. Aplique a migração e publique a API:

   ```powershell
   npx wrangler d1 migrations apply sig2000-knowledge --remote
   npx wrangler deploy
   ```

5. Gere uma senha administrativa longa e aleatória. Cadastre-a como segredo do Worker; o comando pede o valor sem gravá-lo no repositório:

   ```powershell
   npx wrangler secret put ADMIN_TOKEN
   ```

   Guarde essa senha: ela será solicitada quando alguém adicionar, editar ou excluir conteúdo. Não a coloque no HTML, em `api-config.js` ou no GitHub.

6. O Wrangler mostrará uma URL terminada em `.workers.dev`. Confira a API abrindo `<URL-DO-WORKER>/api/health`; a resposta deve conter `"ok":true`.

### Conectar o GitHub Pages à API

No repositório do GitHub, acesse **Settings → Secrets and variables → Actions → Variables → New repository variable**. Crie:

- **Name:** `SIG2000_API_BASE`
- **Value:** a URL HTTPS do Worker, sem barra no final

Depois, em **Actions**, execute novamente o workflow `Publicar no GitHub Pages`. O workflow já injeta essa variável no site e a API já aceita chamadas somente da origem `https://pablomenendes.github.io`.

A importação de backup pelo site é aditiva: mantém os registros existentes e adiciona apenas IDs que ainda não estão no banco. O site lê os registros sem autenticação e exige a senha administrativa para gravar alterações. O banco não deve receber dados confidenciais se o site precisar permanecer público. Para restringir a leitura, será necessário adicionar login à aplicação.

Os guias e erros originais do módulo Produtos podem ser editados pela página do registro. A edição fica salva como conteúdo personalizado e oculta a versão original; **Restaurar original** remove essa edição. No editor, use **＋ Quadro** para separar explicações em cartões dentro do mesmo conteúdo.

### Rotas da API

`GET /api/modules` lista os módulos personalizados; `POST /api/modules` cria um módulo. `GET /api/contents` lista os registros; `PUT /api/item` cria ou atualiza registros; `DELETE /api/item/{id}` remove um registro; `PUT /api/contents` é uma operação de substituição em lote. O botão de importação do site usa `PUT /api/item` apenas para adicionar registros cujos IDs ainda não existem. As rotas de escrita exigem `Authorization: Bearer <senha administrativa>`.

## Modo de arquivo local

Abrir o HTML diretamente (`file://`) continua usando armazenamento local do navegador. Esse modo é apenas uma cópia por navegador e não sincroniza entre pessoas. Para usar o banco central, sempre acesse o site pelo servidor publicado ou pelo `server.py` local.


## GitHub Pages sem API

Se `SIG2000_API_BASE` não estiver configurada, o site continua funcionando em modo local: os novos conteúdos ficam apenas no navegador atual e não são sincronizados entre pessoas. O workflow está em `.github/workflows/pages.yml`; em **Settings → Pages**, a origem deve ser **GitHub Actions**. O endereço deste site é `https://pablomenendes.github.io/base-conhecimento/`.
