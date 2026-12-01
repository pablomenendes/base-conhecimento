## Fala ai Pablo, deu certo kkk













# Base de conhecimento SIG2000

## Executar localmente com banco de dados

O projeto usa Python padrão e SQLite, sem instalar pacotes adicionais. No PowerShell, abra esta pasta e execute:

```powershell
python .\server.py
```

Abra `http://127.0.0.1:8000`. Na primeira gravação, informe a senha administrativa exibida no terminal onde o servidor foi iniciado. Os novos conteúdos ficam em `instance/sig2000-knowledge.sqlite3`.

Se o comando `python` não estiver disponível no computador, instale Python 3 e habilite o comando no PATH.

## Publicar

Publique o servidor Python em um host que mantenha armazenamento persistente e configure, antes de iniciá-lo:

```powershell
$env:SIG2000_ADMIN_TOKEN = "uma-senha-longa-e-aleatoria"
$env:SIG2000_HOST = "127.0.0.1"
$env:SIG2000_PORT = "8000"
python .\server.py
```

Na hospedagem, configure `SIG2000_ADMIN_TOKEN` como segredo do serviço. Mantenha o processo atrás de um proxy HTTPS e limite o acesso de rede à aplicação. O arquivo SQLite precisa ficar em disco persistente; inclua `instance/sig2000-knowledge.sqlite3` e os arquivos `-wal`/`-shm` em uma rotina de backup consistente. Para múltiplas instâncias simultâneas ou grande volume de acessos, substitua SQLite por PostgreSQL.

O endpoint `GET /api/modules` lista os módulos adicionais e `POST /api/modules` cria um módulo de forma permanente; não existe endpoint de exclusão de módulos. `GET /api/contents` entrega os conteúdos cadastrados; `PUT /api/item` grava um ou mais registros sem sobrescrever atualizações de outras pessoas, `DELETE /api/item/{id}` remove um registro, e `PUT /api/contents` restaura um backup substituindo todos os registros. As operações de escrita exigem o token administrativo. A leitura dos conteúdos é pública por padrão; se a base não puder ser aberta ao público, coloque o site e a API atrás do login corporativo/SSO ou VPN no proxy HTTPS. O site solicita o token ao salvar; ele fica apenas em memória até a página ser fechada. O conteúdo original do arquivo de dados continua separado dos registros adicionados pela interface.

## Modo de arquivo local

Abrir o HTML diretamente (`file://`) continua usando armazenamento local do navegador. Esse modo é apenas uma cópia por navegador e não sincroniza entre pessoas. Para usar o banco central, sempre acesse o site pelo servidor publicado ou pelo `server.py` local.


## GitHub Pages e API externa

O GitHub Pages publica apenas os arquivos estáticos do site; ele não executa `server.py` nem armazena gravações do SQLite. O workflow em `.github/workflows/pages.yml` gera o `index.html`. Para a demonstração, deixe a variável `SIG2000_API_BASE` vazia: o site funcionará como apresentação e novos conteúdos ficarão salvos somente no navegador atual. O endereço do site deste repositório será `https://pablomenendes.github.io/base-conhecimento/`.

Hospede `server.py` em um serviço Python com armazenamento persistente e configure `SIG2000_HOST=0.0.0.0`, `PORT` conforme fornecida pelo serviço, `SIG2000_DB_PATH` apontando para dentro do disco persistente, `SIG2000_ADMIN_TOKEN` como segredo e `SIG2000_CORS_ORIGIN=https://pablomenendes.github.io`. Quando a API estiver disponível, defina `SIG2000_API_BASE` em GitHub > Settings > Secrets and variables > Actions > Variables com a URL HTTPS do servidor. Em Settings > Pages, selecione GitHub Actions como origem. A demonstração estática não terá gravação central: cada navegador mantém seus próprios dados localmente.
