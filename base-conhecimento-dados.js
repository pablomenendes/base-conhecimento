// Registros da base no formato único v2 (ver base-conhecimento-formato.js).
// Para incluir um item, copie um objeto e mantenha: schemaVersion, id único,
// tipo (guia/erro), mod, menu, titulo (com o prefixo do menu), resumo e
// secoes [{titulo, papel, texto}]. Erros usam papel sintoma/causa/solucao e
// podem trazer mensagemErro (texto literal do sistema), tags e relacionados.
globalThis.SIG2000_BASE = [
  {
    "schemaVersion": 2,
    "id": "b613-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "613",
    "titulo": "613 – Cancelamento de entrada",
    "resumo": "Use quando uma nota fiscal de entrada foi lançada com informação incorreta (tipo de entrada, prazo de pagamento ou outro dado) e precisa ser lançada de novo. O cancelamento é só do lançamento dentro do SIG2000. Ele não cancela a nota na Secretaria da Fazenda, porque a nota foi emitida pelo fornecedor. Ao cancelar, as movimentações da nota são desfeitas: o estoque da entrada é retirado e o título correspondente no financeiro é desfeito. Antes de cancelar, confira se a nota já teve movimentação.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use quando uma nota fiscal de entrada foi lançada com informação incorreta (tipo de entrada, prazo de pagamento ou outro dado) e precisa ser lançada de novo.\nO cancelamento é só do lançamento dentro do SIG2000. Ele não cancela a nota na Secretaria da Fazenda, porque a nota foi emitida pelo fornecedor.\nAo cancelar, as movimentações da nota são desfeitas: o estoque da entrada é retirado e o título correspondente no financeiro é desfeito.\nAntes de cancelar, confira se a nota já teve movimentação. Exemplo: entraram 50 caixas e parte já saiu; cancelar a entrada retira essa quantidade do estoque de novo. Avalie se o cancelamento pode ser feito naquele momento."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 613.\n2. Informe o código do fornecedor e localize a nota que será cancelada.\n3. O sistema mostra a nota correspondente. Confira as informações.\n4. Clique em OK para confirmar o cancelamento.\n5. Depois do cancelamento, faça uma nova entrada com as informações corrigidas."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "Se o sistema avisar que a nota está vinculada a um documento já baixado no financeiro, veja o registro de erro do menu 613.\nConfira sempre estoque e financeiro antes de cancelar, para evitar impacto na empresa."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cancelamento",
      "entrada"
    ],
    "relacionados": [
      "b613-erro"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b613-erro",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "613",
    "titulo": "613 – Nota não pode ser cancelada: documento já baixado no financeiro",
    "resumo": "Ao confirmar o cancelamento no menu 613, o sistema informa que a nota fiscal não pode ser cancelada porque está vinculada a um documento que já foi baixado no financeiro.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Ao confirmar o cancelamento no menu 613, o sistema informa que a nota fiscal não pode ser cancelada porque está vinculada a um documento que já foi baixado no financeiro."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "Os títulos vinculados à nota estão liquidados. Enquanto estiverem assim, o sistema não permite cancelar a entrada."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Peça a autorização necessária antes de seguir.\n2. Acesse os títulos vinculados à nota e confira a situação (liquidado).\n3. Estorne as parcelas liquidadas.\n4. Volte ao menu 613, informe de novo os dados da nota e confirme. Agora o cancelamento é permitido.\n5. Faça a nova entrada com as informações corretas."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "nota",
      "cancelada",
      "documento",
      "baixado"
    ],
    "relacionados": [
      "b613-guia"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b533-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "533",
    "titulo": "533 – Alteração de preço manual",
    "resumo": "Use para consultar e alterar, de forma prática, os preços dos produtos nas tabelas de preço cadastradas no sistema. O menu mostra os produtos e o valor de cada tabela. Exemplo: ver quanto o açúcar cristal está sendo vendido na tabela ST e na tabela Consumidor Final.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use para consultar e alterar, de forma prática, os preços dos produtos nas tabelas de preço cadastradas no sistema.\nO menu mostra os produtos e o valor de cada tabela. Exemplo: ver quanto o açúcar cristal está sendo vendido na tabela ST e na tabela Consumidor Final."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 533.\n2. Use os filtros para achar os produtos: grupo de produto, fornecedor, tabela de preço, status da tabela, família, produto por desconto e quantidade.\n3. Confira o preço do produto em cada tabela.\n4. Se for necessário, faça o desconto ou a alteração manual do preço na tabela escolhida.\n5. Clique em Salvar.\n6. Consulte o histórico de alterações para acompanhar o que foi mudado."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "Status da tabela: é possível definir se ela está normal ou em promoção. Filtrar pelo status de promoção mostra só os produtos em promoção.\nDesconto por quantidade: informe uma quantidade e veja a porcentagem de desconto aplicada. Ajuda nas condições comerciais que variam conforme a quantidade comprada.\nO histórico de alterações guarda as mudanças feitas nos preços."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "alteração",
      "preço",
      "manual"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b1-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "1",
    "titulo": "1 – Cadastro de grupo e família",
    "resumo": "O grupo é a categoria à qual o produto pertence e é a base para organizar as famílias. Em uma fábrica, por exemplo, pode haver o grupo matéria-prima (materiais usados na produção) e o grupo produto acabado (item finalizado). A família é cadastrada dentro de um grupo: ao cadastrar a família, você define a qual grupo ela pertence.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "O grupo é a categoria à qual o produto pertence e é a base para organizar as famílias. Em uma fábrica, por exemplo, pode haver o grupo matéria-prima (materiais usados na produção) e o grupo produto acabado (item finalizado).\nA família é cadastrada dentro de um grupo: ao cadastrar a família, você define a qual grupo ela pertence."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos, menu 1.\n2. Cadastre primeiro o grupo (exemplo do tutorial: Teste SIG).\n3. Depois cadastre a família e escolha o grupo ao qual ela pertence (exemplo: Teste SIG2).\n4. Salve.\n5. Para mudar um produto de grupo e família, localize-o na listagem, clique com o botão direito e escolha a transferência para o grupo e a família desejados.\n6. Confirme a operação. O produto passa a fazer parte do grupo e da família escolhidos.\n7. Se quiser conferir, abra o cadastro do produto e veja o grupo e a família novos."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "Dentro do cadastro do grupo dá para configurar: status do grupo (produtos fora de linha podem ser transferidos para um grupo específico), desconto máximo, comissão paga na emissão, comissão paga na baixa, configurações de pedidos web e histórico de alterações.\nA transferência muda só o grupo e a família. O código do produto continua o mesmo.\nNão é preciso abrir o cadastro completo do produto para transferir; abrir serve só para conferir.\nSe o produto estiver sem valor unitário, ajuste esse dado para a transferência ser possível.\nNa listagem, use os filtros para ver só os produtos de uma família. A transferência pode ser repetida a qualquer momento com o botão direito."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cadastro",
      "grupo",
      "família"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b3-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "3",
    "titulo": "3 – Cadastro de almoxarifado e doca",
    "resumo": "O menu 3 do módulo Produtos cadastra os almoxarifados (locais de estoque) e as docas. O sistema já traz almoxarifados pré-definidos, cada um com sua função: Central, Produção, Perdas, Quarentena, Transferências, Terceiros e estoques separados por cidade (como Petrópolis e Rio). Mantenha bem definidos principalmente os almoxarifados de central, perdas e avarias. Isso permite ao SIG2000 informar com precisão a quantidade em estoque, o controle de perdas e as movimentações dos produtos.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "O menu 3 do módulo Produtos cadastra os almoxarifados (locais de estoque) e as docas.\nO sistema já traz almoxarifados pré-definidos, cada um com sua função: Central, Produção, Perdas, Quarentena, Transferências, Terceiros e estoques separados por cidade (como Petrópolis e Rio).\nMantenha bem definidos principalmente os almoxarifados de central, perdas e avarias. Isso permite ao SIG2000 informar com precisão a quantidade em estoque, o controle de perdas e as movimentações dos produtos."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 3 do módulo Produtos.\n2. Informe o nome do almoxarifado (exemplo do tutorial: MC SIG – Estoque Faculdade).\n3. Escolha o tipo de produto (produto final, matéria-prima, perda, avaria etc.).\n4. Defina a situação: ativo ou não.\n5. Marque, se precisar, a disponibilidade no pré-vendas e a validação da quantidade estatística do produto.\n6. Salve.\n7. Se tiver a localização física, preencha logo abaixo o código de barras e o tipo de localização (picking, pulmão ou nenhum)."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "Doca: no mesmo menu há o cadastro de doca, usado para controlar a entrada e a saída de caminhões (onde o veículo para para carregar ou descarregar). Cada doca tem descrição, código de barras e o uso (entrada, saída ou ambos). Também dá para informar se está livre ou ocupada e registrar o número do romaneio ou mapa de carga.\nA localização física é opcional. Sem essa informação, cancele essa parte e mantenha só o almoxarifado cadastrado.\nCadastro correto gera relatórios confiáveis e um controle de estoque mais eficiente.\nFonte: tutorial de Anna Beatriz Oliveira, Técnica de Suporte & Sucesso do Cliente da SIG 2000 Informática."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cadastro",
      "almoxarifado",
      "doca"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b41-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "41",
    "titulo": "41 – Cadastro de produtos",
    "resumo": "No menu 41 você pesquisa os produtos cadastrados. Por padrão a tela mostra só os produtos com status normal, ou seja, os ativos. Para cadastrar um produto novo, clique em Inserir. Informação obrigatória antes de salvar: unidade de compra. O sistema também alerta sobre preço e classificação fiscal, que são ajustados ao longo do cadastro.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "No menu 41 você pesquisa os produtos cadastrados. Por padrão a tela mostra só os produtos com status normal, ou seja, os ativos.\nInformação obrigatória antes de salvar: unidade de compra. O sistema também alerta sobre preço e classificação fiscal, que são ajustados ao longo do cadastro."
      },
      {
        "titulo": "Passo a passo (cadastro básico)",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 41 e clique em Inserir.\n2. Na primeira tela, defina o grupo e a família do produto (no tutorial: grupo 100 – Teste SIG e família Teste SIG 2).\n3. Informe a descrição, que é o nome do produto.\n4. Preencha os campos de identificação e de compra (veja a seção Campos da tela principal).\n5. Salve. O sistema vai alertar que faltam a classificação fiscal e os valores de preço.\n6. Complete as abas Preços, Definições, Fiscal e Fornecedores."
      },
      {
        "titulo": "Campos da tela principal",
        "papel": "conteudo",
        "texto": "Código EAN: código de barras, ou DUN-14, conforme o padrão da empresa.\nDescrição: nome do produto.\nReferência do produto: mantenha uma referência fixa aqui e trate as variações de cada fornecedor na aba Fornecedores.\nTambém há código similar 1 e 2, descrição complementar, peso do produto e tipo de produto (por exemplo, produto acabado ou amostra grátis).\nFornecedor padrão: usado nas operações de compra (no tutorial, SIG 2000 Informática).\nUnidade de compra: unidade em que o produto dá entrada no sistema. Se houver conversão (compra em unidade e venda em caixa), configure no cadastro e também na aba Fornecedores.\nOutros campos: quantidade mínima e máxima por pedido, quantidade estatística, peso líquido e bruto, confirmação de peso, código de barras usado no XML (EAN, DUN-14 ou ambos) e integração com balança no ponto de venda."
      },
      {
        "titulo": "Aba Preços",
        "papel": "conteudo",
        "texto": "Configurações: produto disponível para troca, desconto máximo permitido, desconto máximo em verba, comissão do produto e markup.\nValores: custo unitário, preço de venda, custo imputado, custo contábil, custo de aquisição e custo médio. O sistema usa esses dados para calcular margem e controlar custos. Se o produto ainda não teve movimentação, alguns valores não aparecem.\nA aba também lista as tabelas de preço: dá para ativar ou desativar tabelas e ver margens, markup e comissões de vendedores, supervisores e gerentes."
      },
      {
        "titulo": "Aba Definições",
        "papel": "conteudo",
        "texto": "Última compra: fornecedor, nota fiscal, quantidade, custo unitário e estado de origem.\nReposição: venda em quantidade inteira ou decimal, quantidade mínima de segurança, ponto de pedido, quantidade máxima em estoque e segurança mínima em dias. Esses dados ajudam a definir quando repor o estoque, considerando o tempo de reposição e o consumo médio.\nOutros: prazo de entrega e tipo de prazo (dias, meses ou anos), almoxarifado padrão, regras de negócio, pedido web, integrações, localização física no estoque, controle de lote e controle de validade.\nICMS ST retido: use quando o imposto já foi recolhido antes. Se isso for registrado corretamente na entrada da nota, o sistema calcula sozinho na saída."
      },
      {
        "titulo": "Aba Fiscal",
        "papel": "conteudo",
        "texto": "Dados fiscais: NCM, código contábil de entrada e saída, valor de pauta, código ANP, indicador de escala relevante, FCI e dados da ANVISA (motivo de isenção, código e preço ao consumidor). São essenciais para gerar arquivos como o SPED Fiscal.\nLinhas fiscais: representam as operações feitas com o produto (compra, venda, devolução, transferência, bonificação e remessa). Para cada operação defina o tipo de operação, a situação tributária, o tipo de entrada ou saída e o tipo de contribuinte (revenda ou consumidor final).\nDica: parametrize as operações mais usadas para evitar ajustes manuais na emissão de documentos fiscais."
      },
      {
        "titulo": "Aba Fornecedores",
        "papel": "conteudo",
        "texto": "Aba muito importante: guarda os dados para comprar o produto de cada fornecedor.\nInforme o fornecedor, a referência do fornecedor, a unidade de compra, a quantidade por embalagem e a conversão de unidades.\nSem conversão de unidades, basta cadastrar o fornecedor e a referência."
      },
      {
        "titulo": "Outras abas",
        "papel": "conteudo",
        "texto": "Estoque: mostra o estoque do produto e é atualizado depois das movimentações.\nAplicação: ficha técnica do produto. É só informativa e não afeta o faturamento.\nOutras abas mostram última compra, consumo dos últimos 12 meses, pedidos pendentes e vendas diárias, mensais e anuais.\nTambém dá para inserir a imagem do produto, para catálogos, e cadastrar produtos relacionados, que ajudam em vendas complementares."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cadastro",
      "produtos"
    ],
    "relacionados": [
      "b41-markup"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b41-markup",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "41",
    "titulo": "41 – Margem e markup: conceitos e aplicações",
    "resumo": "Explica o que são markup e margem, como calcular cada um e em que eles diferem. Serve de consulta para quem trabalha com preço nas áreas financeira, comercial e administrativa.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Markup e margem parecem iguais, mas não são. Os dois usam o preço de venda e o preço de custo, só que cada um divide por um valor diferente. Entender isso evita erro na hora de formar o preço.\nNo cadastro de produtos (menu 41), a aba Preços mostra markup e margem. Veja também o guia 41 – Cadastro de produtos."
      },
      {
        "titulo": "O que é markup",
        "papel": "conteudo",
        "texto": "É um índice aplicado sobre o custo de um produto ou serviço para definir o preço de venda. Ele garante que todos os custos sejam cobertos e que a margem de lucro desejada seja alcançada. Mostra o percentual de aumento entre o preço de compra e o de venda.\nFórmula: Markup (%) = ((Preço de venda – Preço de custo) / Preço de custo) × 100\nOutra forma de escrever: ((Venda / Custo) × 100) – 100"
      },
      {
        "titulo": "Exemplo de cálculo do markup",
        "papel": "conteudo",
        "texto": "Valores: preço de venda R$ 126,00 e preço de custo R$ 100,00.\n1. Diferença entre venda e custo: 126 – 100 = 26.\n2. Dividir pelo custo: 26 / 100 = 0,26.\n3. Multiplicar por 100: markup de 26%.\nA rentabilidade, ou seja, o lucro em reais, é R$ 26,00."
      },
      {
        "titulo": "O que é margem",
        "papel": "conteudo",
        "texto": "É o percentual de lucro em relação ao preço de venda. Mostra quanto a empresa realmente ganha sobre o valor vendido. Em outras palavras, é a diferença entre o preço pago pelo consumidor e o preço pago ao fornecedor.\nFórmula: Margem (%) = ((Preço de venda – Preço de custo) / Preço de venda) × 100\nOutra forma de escrever: 100 – ((Custo / Venda) × 100)"
      },
      {
        "titulo": "Exemplo de cálculo da margem",
        "papel": "conteudo",
        "texto": "Mesmos valores: preço de venda R$ 126,00 e preço de custo R$ 100,00.\n1. Diferença entre venda e custo: 126 – 100 = 26.\n2. Dividir pelo preço de venda: 26 / 126 = cerca de 0,2063.\n3. Multiplicar por 100: margem de 20,63%."
      },
      {
        "titulo": "Diferença entre markup e margem",
        "papel": "conteudo",
        "texto": "Markup: é calculado sobre o custo e serve para formar o preço de venda.\nMargem: é calculada sobre o preço de venda e mostra o lucro efetivo.\nNo exemplo, a mesma operação dá markup de 26% e margem de 20,63%. O lucro em reais é o mesmo, o que muda é a base da conta.\nUsar cada indicador no lugar certo evita erros de precificação e dá mais segurança financeira."
      },
      {
        "titulo": "Vantagens de usar corretamente",
        "papel": "conteudo",
        "texto": "Mais precisão na formação de preços.\nMenos risco de prejuízo por preço abaixo do necessário.\nMelhor planejamento financeiro.\nMais competitividade, ao equilibrar custo, lucro e preço de mercado."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "margem",
      "markup",
      "conceitos",
      "aplicações"
    ],
    "relacionados": [
      "b41-guia"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b431-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "431",
    "titulo": "431 – Cadastro de inventário",
    "resumo": "Use quando um produto já cadastrado ainda está sem linha de estoque. A linha de estoque é um recurso do cadastro de produtos. No exemplo do tutorial, o produto é o mesmo cadastrado antes no menu 41, que estava sem linha de estoque.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use quando um produto já cadastrado ainda está sem linha de estoque. A linha de estoque é um recurso do cadastro de produtos.\nNo exemplo do tutorial, o produto é o mesmo cadastrado antes no menu 41, que estava sem linha de estoque."
      },
      {
        "titulo": "Inserindo o produto no inventário",
        "papel": "conteudo",
        "texto": "1. Localize o produto cadastrado.\n2. Insira o produto novamente para gerar a linha de estoque.\n3. Em Forçar custo, defina o custo unitário (no exemplo, R$ 10,00) para garantir que o valor seja mantido corretamente.\n4. Salve as informações."
      },
      {
        "titulo": "Itens e lotes",
        "papel": "conteudo",
        "texto": "O sistema permite informar o lote de cada item.\nNo exemplo do tutorial, lote não foi usado. Nesse caso, basta salvar e, se precisar, adicionar observações."
      },
      {
        "titulo": "Consolidação",
        "papel": "conteudo",
        "texto": "Depois de salvar, consolide o inventário.\nAo consultar o produto de novo, a linha de estoque já aparece registrada no sistema."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cadastro",
      "inventário"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b481-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "481",
    "titulo": "481 – Campanha de bonificação",
    "resumo": "A campanha de bonificação gera um pedido automaticamente quando o cliente alcança os requisitos definidos. Não precisa de nenhum procedimento manual: basta liberar o pedido de venda e o sistema gera a bonificação conforme os parâmetros da campanha.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "A campanha de bonificação gera um pedido automaticamente quando o cliente alcança os requisitos definidos.\nNão precisa de nenhum procedimento manual: basta liberar o pedido de venda e o sistema gera a bonificação conforme os parâmetros da campanha."
      },
      {
        "titulo": "Como a campanha é configurada",
        "papel": "conteudo",
        "texto": "No menu 481, filtre a campanha e abra o cabeçalho.\nCabeçalho: volume mínimo de compra, prazo de pagamento, modo de cobrança, comissão e a descrição da campanha. A descrição aparece no AFV e em outros módulos, para os vendedores identificarem a campanha.\nExemplo do tutorial: compre 10 da família Premium e ganhe um saco de SIGDOG Júnior.\nRequisito: define o subgrupo (família de produtos).\nBenefício: define a quantidade bonificada. O sistema aplica a bonificação sozinho quando o cliente atinge o volume mínimo exigido."
      },
      {
        "titulo": "Como funciona na prática",
        "papel": "conteudo",
        "texto": "1. No módulo de vendas, lance o pedido do cliente.\n2. Se a quantidade não atinge o requisito da campanha, a bonificação não é aplicada. O sistema faz as validações de estoque e de ficha financeira normalmente.\n3. Quando a quantidade atinge o requisito mínimo, libere o pedido.\n4. Ao liberar, o sistema faz as verificações necessárias e aplica a campanha automaticamente.\n5. O pedido de venda é gerado e segue para a montagem de carga, e um pedido bonificado é criado de forma automática."
      },
      {
        "titulo": "Pedido bonificado",
        "papel": "conteudo",
        "texto": "No exemplo, ele fica bloqueado no crédito, conforme a parametrização, para ser analisado antes da liberação. Esse comportamento pode ser ajustado conforme a necessidade da empresa.\nNo pedido aparecem o CFOP específico de bonificação e o modo de cobrança e o prazo de pagamento configurados para esse tipo de operação.\nNo item do pedido, o tipo de saída aparece como bonificado, indicando que se trata de uma bonificação vinculada à campanha."
      },
      {
        "titulo": "Se o pedido de venda for estornado",
        "papel": "conteudo",
        "texto": "A bonificação está sempre ligada ao pedido que a gerou.\nSe o pedido de venda for estornado, o sistema exclui automaticamente o pedido de bonificação vinculado a ele. Assim, nenhuma bonificação é enviada sem o pedido de venda correspondente.\nDepois do estorno, permanece só o pedido de venda original."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "campanha",
      "bonificação"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b51-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "51",
    "titulo": "51 – Tabela de preços e administração de preços",
    "resumo": "A Administração de Preços fica no módulo Produtos, menu 51, onde está a Tabela de Preços. Alterações feitas ali impactam diretamente o funcionamento de todo o sistema.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "A Administração de Preços fica no módulo Produtos, menu 51. Nesse menu está a Tabela de Preços.\nNo exemplo do tutorial a empresa tem cinco tabelas, ou seja, cinco possibilidades de precificação: Rio (Empresa do Rio), São Paulo, Consumidor Final, Atacado e Custo.\nAtenção: alterações feitas aqui impactam diretamente o funcionamento de todo o sistema.\nPara mudar o preço de um produto em várias tabelas de forma prática, veja também o guia 533 – Alteração de preço manual."
      },
      {
        "titulo": "Configurações essenciais da tabela",
        "papel": "conteudo",
        "texto": "Ao abrir a tabela desejada, dá para configurar:\nPeríodo de vigência (início e fim).\nStatus de ativação: se a tabela será usada no pré-venda, em promoções ou no sistema web.\nFlag VIP, para integração com o FV (Palm Top) ou com o pedido web.\nGeração de verba.\nAlteração automática ou manual dos valores.\nForçar custo da tabela.\nRateio de comissão para vendedores.\nPrazo de pagamento e modo de cobrança (à vista, cartão, pagamento antecipado etc.).\nVariações de valores e a sequência de aplicação de preço.\nDepois de preencher, salve: a tabela passa a valer para todo o sistema e serve como referência padrão."
      },
      {
        "titulo": "Como alterar preços",
        "papel": "conteudo",
        "texto": "O SIG2000 tem três formas de atualizar preços: manual, automática ou por planilha Excel. Elas estão explicadas nas próximas seções."
      },
      {
        "titulo": "Alteração manual",
        "papel": "conteudo",
        "texto": "1. Selecione o produto.\n2. Defina o novo valor.\n3. Se precisar, aplique descontos por quantidade (por exemplo, 2 por 3 ou 2 por 6).\n4. Salve as mudanças."
      },
      {
        "titulo": "Alteração automática",
        "papel": "conteudo",
        "texto": "Você define um fator multiplicativo, grupo, subgrupo, fornecedor, custo atual e o tipo de tabela que será aplicado.\nÉ ideal para atualizar várias faixas de preço de uma só vez."
      },
      {
        "titulo": "Alteração por planilha Excel",
        "papel": "conteudo",
        "texto": "1. Exporte a lista de produtos para o Excel.\n2. Preencha os valores conforme a necessidade.\n3. No sistema, informe a linha inicial e a linha final da planilha.\n4. Escolha o método de busca (código reduzido, código de barras, grupos, custo da lista etc.).\n5. Confirme a operação e importe a planilha de volta para o sistema.\nAs planilhas podem ser solicitadas à equipe da SIG2000, que também orienta como preencher e importar corretamente."
      },
      {
        "titulo": "Recursos adicionais",
        "papel": "conteudo",
        "texto": "Colocar produtos como fora de linha.\nConsultar o cálculo interno do produto.\nVisualizar o preço médio e o custo médio, para validar o impacto da alteração direto no sistema.\nGerenciar comissões e condições de venda."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "tabela",
      "preços",
      "administração"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b531-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "531",
    "titulo": "531 – Atualização de preços em massa",
    "resumo": "Permite atualizar preços de vários produtos de uma vez, de três jeitos: manual (grade parecida com o Excel), automática (por fator sobre uma base de cálculo) e por importação de planilha Excel.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Permite atualizar preços de vários produtos de uma vez, de três jeitos: manual (grade parecida com o Excel), automática (por fator sobre uma base de cálculo) e por importação de planilha Excel.\nAntes de alterar qualquer coisa, use os filtros do sistema (por exemplo, uma linha de produtos) para mexer só nos itens certos.\nVeja também os guias 51 – Tabela de preços e 533 – Alteração de preço manual."
      },
      {
        "titulo": "Alteração manual na grade",
        "papel": "conteudo",
        "texto": "A tela funciona de forma parecida com uma grade do Excel: você edita os valores direto nela.\n1. Use os filtros para achar os produtos (por exemplo, uma linha de produtos).\n2. Altere na grade os preços e, se precisar, os percentuais de comissão.\n3. Salve.\nDá para alternar entre tabelas de preço, ordenar as informações e filtrar por status do produto (por exemplo, mostrar só os de status normal)."
      },
      {
        "titulo": "Alteração automática",
        "papel": "conteudo",
        "texto": "1. Use os filtros: por exemplo, intervalo de fornecedor (a informação vem do campo fornecedor ou fabricante do cadastro de produtos), grupo e família.\n2. Escolha a base de cálculo: preço atual, custo atual, custo médio ou última compra, entre outras opções (no exemplo, preço atual).\n3. Defina de qual tabela o sistema busca esse preço (no exemplo, Atacado).\n4. Defina qual tabela será alterada. Pode ser a mesma ou outra: dá para usar uma tabela como base e atualizar outra.\n5. Informe o fator multiplicativo. Exemplos do tutorial: desconto 0,10 e acréscimo 1,10. O valor 1,10 representa um aumento de 10%.\n6. Se quiser, escreva uma descrição (por exemplo, Solicitação do diretor). Ela serve só para registrar o motivo no log do sistema.\n7. Confirme. O sistema executa a alteração automaticamente.\nSe a base for o custo atual, o sistema busca esse custo na aba Preços do cadastro de produtos."
      },
      {
        "titulo": "Se a alteração automática não for aplicada",
        "papel": "conteudo",
        "texto": "Confira os filtros. No tutorial, a alteração não foi aplicada de início porque havia um filtro que não correspondia a nenhum produto. Depois de corrigir o filtro e confirmar de novo, o sistema atualizou os preços."
      },
      {
        "titulo": "Importação por planilha Excel",
        "papel": "conteudo",
        "texto": "1. Informe a linha inicial e a linha final da planilha.\n2. Informe qual coluna tem o código do produto.\n3. Informe qual coluna tem o preço de venda.\n4. Se precisar atualizar custos, escolha qual custo será atualizado: custo unitário, custo imputado ou outros tipos disponíveis.\n5. Defina como o sistema acha os produtos: por código reduzido ou por código de barras, conforme o que existe na planilha.\n6. Se quiser, filtre por grupo e família e escolha qual tabela de preço será atualizada.\nAtenção ao nome da aba da planilha: ele precisa ser um dos nomes aceitos pelo sistema, como Cadastro, Alfa ou Beta. Com outro nome, a importação não funciona.\nEsse padrão veio de pedidos de clientes, para dar flexibilidade e manter a padronização no sistema."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "atualização",
      "preços",
      "massa"
    ],
    "relacionados": [
      "b531-erro1",
      "b531-erro2"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b531-erro1",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "531",
    "titulo": "531 – Alteração automática de preço não é aplicada",
    "resumo": "Você confirma a alteração automática no menu 531, mas os preços não mudam.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Você confirma a alteração automática no menu 531, mas os preços não mudam."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "Algum filtro não corresponde a nenhum produto (por exemplo, intervalo de fornecedor, grupo ou família sem itens)."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Revise os filtros usados na alteração.\n2. Corrija o filtro que não corresponde a nenhum produto.\n3. Confirme de novo. Depois disso, o sistema atualiza os preços."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "alteração",
      "automática",
      "preço"
    ],
    "relacionados": [
      "b531-guia",
      "b531-erro2"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b531-erro2",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "531",
    "titulo": "531 – Importação da planilha de preços não funciona",
    "resumo": "Ao importar a planilha Excel no menu 531, a importação não funciona.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Ao importar a planilha Excel no menu 531, a importação não funciona."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "O nome da aba da planilha não é um dos nomes aceitos pelo sistema."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Confira o nome da aba da planilha.\n2. Renomeie para um nome aceito, como Cadastro, Alfa ou Beta.\n3. Importe de novo."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "importação",
      "planilha",
      "preços"
    ],
    "relacionados": [
      "b531-guia",
      "b531-erro1"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b56-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "56",
    "titulo": "56 – Cadastro de promoções",
    "resumo": "No menu 56 (Promoções) são cadastradas todas as promoções dos produtos, com o período de vigência e o valor promocional. Promoção é diferente de campanha.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "No módulo Produtos, menu 56 (Promoções), são cadastradas todas as promoções dos produtos, definindo o período de vigência e o valor promocional que será aplicado.\nImportante: promoção é diferente de campanha. A promoção define um preço promocional para um produto durante um período específico. A campanha aplica condições comerciais e descontos conforme as suas regras e é um recurso à parte dentro do SIG2000. Veja também o guia 481 – Campanha de bonificação."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos, menu 56 (Promoções).\n2. Informe ou pesquise o código do produto e selecione-o para começar o cadastro da promoção.\n3. Informe a data de início: a partir dela o sistema pode aplicar o preço promocional.\n4. Informe a duração, ou seja, a quantidade de dias em que a promoção fica ativa.\n5. Confira a data de término. O sistema preenche sozinho a data final a partir da duração. Veja se o período está como o planejado antes de seguir.\n6. Informe o preço promocional: o valor praticado enquanto a promoção estiver valendo.\n7. Se a empresa usa o Pedido Web (AFV), preencha os campos correspondentes. Se não usa, pode deixá-los em branco.\n8. Clique em Salvar."
      },
      {
        "titulo": "Depois de salvar",
        "papel": "conteudo",
        "texto": "A promoção fica registrada no sistema e passa a valer de acordo com a data de início informada.\n1. Confirme as informações da promoção.\n2. Verifique se o produto aparece com a promoção cadastrada e se o preço promocional foi gravado para o período de vigência.\n3. Valide os dados do produto, como custo unitário, custo médio e preço promocional, para confirmar que o cadastro está correto."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "cadastro",
      "promoções"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b57-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "57",
    "titulo": "57 – Mix de produtos",
    "resumo": "O mix de produtos relaciona produtos complementares para que o sistema sugira outros itens durante a elaboração de uma venda. É uma sugestão comercial, não uma venda obrigatória.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "O mix de produtos relaciona produtos complementares para que o sistema sugira outros itens durante a elaboração de uma venda.\nMix é um conjunto de produtos com alguma relação comercial ou de utilização. Exemplos: vaso e terra, equipamento e acessório, produto e refil, ração e produto complementar, dois sabores ou modelos que costumam ser vendidos juntos.\nO mix é uma sugestão comercial, não uma venda obrigatória: os produtos relacionados não precisam ser vendidos juntos, e o vendedor decide se inclui os itens sugeridos."
      },
      {
        "titulo": "Para que serve",
        "papel": "conteudo",
        "texto": "Ajuda o vendedor a ver oportunidades de venda adicional. Quando um produto entra na venda, o sistema pode sugerir outro item relacionado, o que permite:\nComplementar a necessidade do cliente.\nAumentar o valor do pedido.\nAmpliar o mix vendido.\nEvitar que um item necessário seja esquecido.\nMelhorar a experiência de compra."
      },
      {
        "titulo": "Passo a passo (cadastro do mix)",
        "papel": "conteudo",
        "texto": "1. Acesse a rotina de Mix de produtos (menu 57).\n2. Crie um novo cadastro.\n3. Informe uma descrição para o mix.\n4. Adicione o produto principal.\n5. Inclua os produtos relacionados (complementares).\n6. Informe as quantidades sugeridas.\n7. Clique em Salvar."
      },
      {
        "titulo": "Produto principal e complementares",
        "papel": "conteudo",
        "texto": "Produto principal: é o item que origina a sugestão. Ao selecioná-lo no pedido, o sistema pode mostrar os outros itens do mesmo mix.\nProdutos complementares: pesquise o produto, selecione, informe a quantidade sugerida e salve. Dá para adicionar mais de um produto complementar ao mesmo mix."
      },
      {
        "titulo": "Exemplos",
        "papel": "conteudo",
        "texto": "Aromas: o cliente compra um aroma, o sistema sugere outro aroma relacionado e mostra a quantidade recomendada. Os dois passam a fazer parte do mesmo conjunto de sugestões.\nRações: um mix pode combinar rações diferentes, por exemplo três unidades de uma ração e uma unidade de outra ração complementar de 15 kg."
      },
      {
        "titulo": "Sugestão no AFV",
        "papel": "conteudo",
        "texto": "Depois de configurar o mix, a sugestão pode aparecer no AFV durante o pedido. Ao incluir o produto principal, o vendedor vê os produtos relacionados, as quantidades sugeridas, as possibilidades de venda adicional e os itens que complementam a compra.\nA sugestão também pode ser consultada nas rotinas do próprio SIG2000, conforme a configuração usada."
      },
      {
        "titulo": "Vários mixes",
        "papel": "conteudo",
        "texto": "A empresa pode cadastrar diferentes mixes, de acordo com linha de produtos, família, tipo de cliente, aplicação, campanha comercial ou estratégia de venda. Cada mix tem os seus próprios produtos e quantidades recomendadas."
      },
      {
        "titulo": "Boas práticas",
        "papel": "conteudo",
        "texto": "Relacione produtos que realmente se complementam.\nInforme quantidades coerentes.\nRevise os mixes periodicamente.\nEvite incluir produtos sem relação comercial.\nOriente os vendedores sobre como usar as sugestões."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "produtos"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b58-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "58",
    "titulo": "58 – Catálogo de produtos",
    "resumo": "O Catálogo de Produtos fica no menu 58 do módulo Produtos e monta um catálogo conforme a necessidade, para imprimir ou enviar ao cliente. É uma novidade das últimas atualizações.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "O Catálogo de Produtos fica no menu 58, no módulo Produtos. É uma inovação trazida nas últimas atualizações.\nEle monta um catálogo dos produtos conforme a sua necessidade, para imprimir ou enviar ao cliente."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 58 do módulo Produtos.\n2. Escolha a tabela de preços. É o único campo obrigatório do filtro.\n3. Se quiser, filtre também por categoria e por família.\n4. Faça a filtragem. O sistema mostra o catálogo completo dos produtos."
      },
      {
        "titulo": "O que o catálogo mostra",
        "papel": "conteudo",
        "texto": "Código do produto.\nCódigo de barras (EAN).\nValor de venda."
      },
      {
        "titulo": "Como usar o catálogo",
        "papel": "conteudo",
        "texto": "Imprimir ou enviar direto ao cliente, para apresentar os produtos de forma organizada e profissional.\nEnviar pelo WhatsApp, assim como os relatórios.\nAlternar a visualização entre o modo Grid e o modo SQL, o que permite exportar as informações para o Excel."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "catálogo",
      "produtos"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6112-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "6112",
    "titulo": "6112 – Entrada de devolução",
    "resumo": "Use quando um cliente devolve um produto que já foi faturado. A entrada de devolução registra a devolução para ajustar o estoque e atender às exigências fiscais.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use quando um cliente devolve um produto que já foi faturado. O sistema precisa registrar a devolução corretamente para ajustar o estoque e atender às exigências fiscais.\nNo SIG2000, todas as devoluções, de entrada ou de saída, são tratadas no módulo Produtos. O módulo NF-e é exclusivo para emitir notas fiscais de saída, e não serve para devolução."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 6112 do módulo Produtos. O caminho é Movimentações > Entradas > Cadastro > Devoluções.\n2. Preencha os campos obrigatórios: tipo de documento, código do cliente e tipo de entrada.\n3. Consulte as notas fiscais de saída disponíveis para devolução.\n4. Informe o motivo da devolução e selecione a nota.\n5. Importe os dados da nota original. Dá para fazer a devolução total ou parcial.\n6. Se precisar, faça ajustes manuais: quantidade, valor unitário, tipo de entrada e situação tributária."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "Seguir esse procedimento mantém o estoque atualizado e deixa a empresa em conformidade com a legislação fiscal."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "entrada",
      "devolução"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6114-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "6114",
    "titulo": "6114 – Importação de CTe",
    "resumo": "Importa o CT-e (conhecimento de transporte eletrônico) de uma transportadora. O processo é parecido com a entrada de uma nota fiscal de mercadoria, com particularidades do transporte. A importação é feita no menu 211.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Importa o CT-e (conhecimento de transporte eletrônico) de uma transportadora. O processo é bastante parecido com a entrada de uma nota fiscal de mercadoria, mas tem particularidades relacionadas ao transporte.\nEste tutorial é identificado como 6114, e a importação é feita pelo menu 211 – Entrada de Notas Fiscais.\nO método mais indicado é importar o arquivo XML, porque é mais rápido e seguro."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 211 – Entrada de Notas Fiscais.\n2. Clique em Importar XML e selecione o arquivo do CT-e salvo no computador.\n3. O sistema identifica sozinho o CNPJ da transportadora (emitente) e carrega os valores do frete.\n4. Confira os dados. É fundamental ver se o CFOP de entrada está correto.\n5. Na parte de baixo da tela, informe o prazo de pagamento.\n6. Confira os valores e clique em Confirmar.\n7. O sistema mostra a mensagem Documento gravado com sucesso."
      },
      {
        "titulo": "Integração com o financeiro",
        "papel": "conteudo",
        "texto": "Ao gravar o documento, o sistema abre automaticamente o menu 311 – Contas a Pagar e gera o título financeiro.\nAssim, o setor responsável faz o agendamento do pagamento à transportadora."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "importação"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6211-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "6211",
    "titulo": "6211 – Nota de complemento",
    "resumo": "A nota de complemento corrige ou adiciona impostos que faltaram ou saíram errados em uma nota fiscal já emitida. Ela não altera valores de produtos: só complementa informações fiscais.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "A nota de complemento corrige ou adiciona impostos que faltaram ou saíram errados em uma nota fiscal já emitida.\nEla não altera valores de produtos: só complementa informações fiscais, como os impostos.\nDiferente da nota de devolução, o sistema não consulta automaticamente as notas anteriores. Todas as informações são preenchidas manualmente.\nOnde fazer: módulo Produtos > Movimentações."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos no SIG2000.\n2. Vá em Movimentações > Nota de Saída > Inserir Nota.\n3. Mude o tipo de documento para Nota de Complemento.\n4. Informe o cliente e o tipo de saída.\n5. Referencie a nota original: o sistema pede o número dela ao salvar. Digite o número ou localize pelo número do documento.\n6. No cabeçalho da nota, insira só 1 item, independentemente da quantidade real.\n7. Defina quantidade = 1 e valor unitário = 0 (a nota fica toda zerada).\n8. Insira o produto que está sendo complementado.\n9. Informe o imposto ou a alíquota a complementar (por exemplo, 20%).\n10. Salve."
      },
      {
        "titulo": "Regras importantes",
        "papel": "conteudo",
        "texto": "A nota de complemento deve ter prazo de pagamento à vista ou sem débito (ou bonificação).\nSe houver prazo de pagamento ou cobrança, ocorre erro de envio de lote e a nota é rejeitada pela Receita Federal. Veja também o registro de erro do menu 6211."
      },
      {
        "titulo": "Depois dos ajustes",
        "papel": "conteudo",
        "texto": "Depois de ajustar a nota, dá para gerar, enviar, consultar o recibo e consultar a NF-e."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "nota",
      "complemento"
    ],
    "relacionados": [
      "b6211-erro",
      "b6211-reforma"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6211-erro",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "6211",
    "titulo": "6211 – Nota de complemento rejeitada no envio",
    "resumo": "Ao enviar a nota de complemento, ocorre erro de envio de lote e a Receita Federal rejeita a nota.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Ao enviar a nota de complemento, ocorre erro de envio de lote e a Receita Federal rejeita a nota."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "A nota de complemento foi feita com prazo de pagamento ou cobrança. Ela deve ser à vista ou sem débito (ou bonificação)."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Confira o prazo de pagamento e o modo de cobrança da nota.\n2. Ajuste para à vista ou sem débito (ou bonificação).\n3. Depois do ajuste, gere e envie a nota de novo."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "nota",
      "complemento",
      "rejeitada",
      "envio"
    ],
    "relacionados": [
      "b6211-guia",
      "b6211-reforma"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6211-reforma",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "6211",
    "titulo": "6211 – Reforma tributária: IBS, CBS, CST e cClassTrib",
    "resumo": "Mostra onde aparecem os valores de IBS e CBS depois de faturar um pedido no SIG2000, com o detalhe do cálculo de cada item.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Mostra onde aparecem os valores de IBS (Imposto sobre Bens e Serviços) e CBS (Contribuição sobre Bens e Serviços) depois de faturar um pedido no SIG2000, com o detalhe do cálculo de cada item. Faz parte da Reforma Tributária."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Selecione o pedido e mande para o faturamento com o atalho Ctrl + L, informando o código da rotina 122.\n2. Acesse Produtos > Movimentações > Saída > Cadastro > Nota Normal.\n3. Pesquise pela data de emissão para achar a nota gerada pelo faturamento. Se estiver na empresa errada, troque a empresa antes de pesquisar.\n4. Abra a nota. O sistema mostra os itens faturados.\n5. Acesse o item desejado e clique na aba CBS e IBS."
      },
      {
        "titulo": "O que a aba CBS e IBS mostra",
        "papel": "conteudo",
        "texto": "Bases de cálculo usadas.\nAlíquotas aplicadas.\nPercentuais de redução.\nSituações de imunidade.\nValores finais de IBS e CBS.\nComposição completa da apuração."
      },
      {
        "titulo": "Exemplo do tutorial",
        "papel": "conteudo",
        "texto": "O pedido tem três produtos, cada um ligado a uma Integração Fiscal diferente (1, 2 e 3), configuradas antes no módulo Produtos.\nItem 1, tributado integralmente: tributação normal, sem reduções ou imunidades. CBS com base de cálculo 0,9 e alíquota cheia 1,29. IBS com base de cálculo 0,1 e alíquota cheia 0,14.\nItem 2, redução de base: redução de 100% da base de cálculo. CBS e IBS com redução total e valor final de R$ 0,00.\nItem 3, imunidade: item configurado como imune. A base de cálculo continua registrada, a alíquota é 0% e o valor de IBS e CBS é R$ 0,00."
      },
      {
        "titulo": "CST e cClassTrib",
        "papel": "conteudo",
        "texto": "Em cada item, o sistema mostra o campo C Class Trib (CST). Ele permite conferir se a classificação tributária está sendo aplicada corretamente, de acordo com a Integração Fiscal configurada antes."
      },
      {
        "titulo": "Observações",
        "papel": "conteudo",
        "texto": "A aba CBS e IBS de cada item mostra toda a composição dos cálculos feitos pelo sistema. Isso dá transparência e ajuda a manter a conformidade com as regras da Reforma Tributária."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "reforma",
      "tributária",
      "cclasstrib"
    ],
    "relacionados": [
      "b6211-guia",
      "b6211-erro"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6212-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "6212",
    "titulo": "6212 – Saída de devolução",
    "resumo": "Use quando a empresa comprou um produto e decide não ficar com ele (avaria, defeito, item entregue errado) e precisa devolver ao fornecedor. É obrigatório ter a entrada registrada no sistema.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use quando a empresa comprou um produto e decide não ficar com ele: veio com avaria ou defeito, foi entregue errado ou qualquer situação em que seja preciso devolver ao fornecedor. Nesse caso se faz uma saída de devolução.\nPrecisa ter a entrada registrada no sistema. Sem ela, o estoque não é ajustado corretamente, você perde a consulta das notas disponíveis para devolução e teria que preencher toda a devolução à mão, o que não é recomendado.\nA devolução não aparece no módulo NF-e porque esse módulo só autoriza notas de saída de venda. A devolução não é uma nova venda: a saída já aconteceu na operação original. Ela é feita no módulo Produtos.\nA devolução feita por um cliente (entrada) está no guia 6112 – Entrada de devolução."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos.\n2. Informe o tipo de documento e o código do fornecedor.\n3. Ao pressionar Enter, o sistema pergunta se você quer consultar as notas disponíveis para devolução.\n4. Se a entrada foi registrada, aparecem as notas do fornecedor. Se não houver entrada, não dá para usar essa consulta.\n5. Selecione a nota de compra original.\n6. Escolha os itens. Dá para devolver parcialmente (por exemplo, comprou 10 e devolve só 5).\n7. Empresas que trabalham com lotes (perecíveis, indústrias, fábricas) também informam o lote e a quantidade na devolução."
      },
      {
        "titulo": "Cuidados importantes",
        "papel": "conteudo",
        "texto": "Se, ao importar os itens da nota, o sistema deixar campos fiscais em branco, é porque o produto não tem linha fiscal cadastrada para devolução.\nConfigure o CFOP e a situação tributária adequados para devolução ao fornecedor. Sem isso, a nota pode ser rejeitada na transmissão.\nVeja também o registro de erro do menu 6212 e a parte de linhas fiscais da aba Fiscal, no guia 41 – Cadastro de produtos."
      },
      {
        "titulo": "Finalizando o processo",
        "papel": "conteudo",
        "texto": "Depois de selecionar os itens, o sistema calcula sozinho a base de ICMS e os demais impostos.\nConsolide a devolução. Com isso o processo termina e não dá mais para alterar.\nEm seguida, é só gerar, enviar e consultar o recibo da nota."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "saída",
      "devolução"
    ],
    "relacionados": [
      "b6212-erro"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b6212-erro",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "6212",
    "titulo": "6212 – Campos fiscais em branco na devolução ao fornecedor",
    "resumo": "Ao importar os itens da nota de compra na saída de devolução, os campos fiscais ficam em branco. Se a nota for transmitida assim, pode ser rejeitada.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Ao importar os itens da nota de compra na saída de devolução, os campos fiscais ficam em branco. Se a nota for transmitida assim, pode ser rejeitada."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "O produto não tem linha fiscal cadastrada para devolução."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Configure o CFOP e a situação tributária adequados para devolução ao fornecedor (linha fiscal de devolução do produto).\n2. Volte à devolução e confira se os campos fiscais foram preenchidos antes de consolidar."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "campos",
      "fiscais",
      "branco",
      "devolução"
    ],
    "relacionados": [
      "b6212-guia"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b66-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "66",
    "titulo": "66 – Download de XML",
    "resumo": "Use para baixar os arquivos XML das notas fiscais emitidas em um período, por exemplo quando a contabilidade pede os XMLs no fim do mês. Vale para NF-e, NFC-e, CT-e e MDF-e.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Use para baixar os arquivos XML das notas fiscais pelo próprio sistema. No fim do mês é comum a contabilidade pedir todos os XMLs das notas emitidas no período, e o menu 66 – Exportação de XML facilita isso.\nO processo vale para NF-e, NFC-e, CT-e e MDF-e."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o menu 66 – Exportação de XML, no módulo Produtos.\n2. Selecione o período desejado.\n3. Informe a série ou, se quiser, uma nota específica.\n4. Filtre os documentos que deseja baixar.\n5. Clique no botão verde para fazer o download.\n6. O sistema gera um arquivo compactado (ZIP) e salva automaticamente na pasta de destino, geralmente a área de trabalho.\n7. Envie o arquivo para a contabilidade."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "download"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b67-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "67",
    "titulo": "67 – Carta de correção (eventos NF-e)",
    "resumo": "A carta de correção corrige informações em texto de uma nota fiscal já autorizada, sem mudar o valor final da nota. Ela é feita no módulo Produtos, e não no módulo NF-e.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "A nota fiscal precisa estar autorizada na Receita Federal.\nA carta de correção só permite alterações em texto que não mudem o valor final da nota. Mudanças de valor devem ser feitas com uma nota de complemento (veja o guia 6211 – Nota de complemento).\nA carta é feita no módulo Produtos, e não no módulo NF-e, porque o menu específico dela fica no Produtos."
      },
      {
        "titulo": "Passo a passo",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos no SIG2000.\n2. Vá em Movimentações > Nota de Saída > Cadastro > Nota Normal.\n3. Localize uma nota autorizada.\n4. Dentro da nota, abra Evento da Nota Fiscal > Carta de Correção Eletrônica.\n5. Clique em + para inserir a carta.\n6. Escreva o texto com as alterações necessárias, por exemplo: CFOP, endereço, número de contato ou outros ajustes permitidos (sem alterar valores).\n7. Salve."
      },
      {
        "titulo": "Regras importantes",
        "papel": "conteudo",
        "texto": "É possível fazer mais de uma carta de correção para a mesma nota, mas a Receita Federal considera só a última enviada.\nPor isso, o recomendado é fazer uma só carta, com todas as alterações necessárias, para evitar informações desencontradas.\nSe precisar de uma nova correção, faça uma segunda carta sabendo que ela substitui a anterior. Por isso, repita nela o que ainda precisa valer da primeira."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "carta",
      "correção",
      "eventos"
    ],
    "relacionados": [],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b68-guia",
    "tipo": "guia",
    "mod": "Produtos",
    "menu": "68",
    "titulo": "68 – Geração de notas (débito / crédito)",
    "resumo": "Gera uma nota fiscal de débito ou de crédito a partir de uma solicitação pendente já criada no sistema. Uso comum: nota de débito para multa e juros de um documento a receber.",
    "secoes": [
      {
        "titulo": "Antes de começar",
        "papel": "conteudo",
        "texto": "Gera uma nota fiscal de débito ou de crédito a partir de uma solicitação pendente já criada no sistema. Uso comum: nota de débito para multa e juros de um documento a receber.\nNo exemplo, a rotina trabalha com solicitações de nota de débito do tipo Multa e Juros, vindas de documentos a receber.\nResultado esperado: nota gerada, enviada, assinada e consultada pelo sistema."
      },
      {
        "titulo": "Como acessar",
        "papel": "conteudo",
        "texto": "1. Acesse o módulo Produtos.\n2. No navegador lateral, abra o menu Movimentações.\n3. Selecione Geração de Notas (Débito / Crédito).\n4. A tela da rotina abre, para consultar e gerar as notas."
      },
      {
        "titulo": "Filtros para localizar as solicitações",
        "papel": "conteudo",
        "texto": "Data / Tipo: define qual data será usada na pesquisa, como a data da solicitação.\nIntervalo de datas: informe a data inicial e a final.\nParticipante: pesquisa por cliente ou fornecedor.\nNúmero do documento: localiza uma solicitação específica.\nOrigem: de onde veio a solicitação, por exemplo documento a receber.\nTipo de nota: separa nota de débito de nota de crédito.\nStatus da solicitação: filtra notas pendentes, faturadas ou em outras situações.\nFiltrar (Ctrl + F): executa a pesquisa na tela."
      },
      {
        "titulo": "Como gerar a nota fiscal",
        "papel": "conteudo",
        "texto": "1. Na aba Notas Solicitadas, confira a linha da solicitação desejada.\n2. Verifique o participante, a origem, o tipo de nota, o tipo de débito/crédito e o valor da nota.\n3. Marque a solicitação no grid.\n4. Clique em Gerar Nota Fiscal.\n5. Aguarde o processamento: o sistema gera a nota, envia, assina e consulta o retorno.\n6. Quando aparecer a mensagem de sucesso, clique em OK.\nCom o sucesso, a solicitação deixa de ficar só como pendente e passa a ter uma nota fiscal vinculada."
      },
      {
        "titulo": "Conferir a nota gerada",
        "papel": "conteudo",
        "texto": "Depois da geração, confira a nota na tela de Notas Fiscais de Saída. Valide:\nTipo do documento: deve ser a nota de débito ou de crédito gerada pela rotina.\nCliente / participante: deve ser o mesmo da solicitação.\nNúmero do documento: identifica a nota gerada.\nValor total da nota: deve ser igual ao da solicitação.\nTipo de débito/crédito: no exemplo, Multa e Juros.\nVocê pode visualizar ou imprimir a nota, conforme o processo da empresa. Antes de enviar ao cliente, confira os dados e os valores."
      },
      {
        "titulo": "Cuidados antes de gerar",
        "papel": "conteudo",
        "texto": "Confira se a solicitação selecionada é mesmo a que deve ser faturada.\nVerifique se o tipo é débito ou crédito, conforme a operação.\nConfira o tipo de débito/crédito, principalmente quando for Multa e Juros.\nValide o valor da nota antes de gerar.\nEvite gerar nota para cliente ou documento errado.\nEm caso de dúvida, pare o processo e acione o suporte ou o responsável fiscal."
      },
      {
        "titulo": "Se aparecer mensagem de atenção",
        "papel": "conteudo",
        "texto": "Durante a geração, o sistema pode mostrar mensagens de validação, como inconsistência em algum dado cadastral ligado à nota.\nLeia a mensagem com atenção e não tente emitir a nota sem corrigir o cadastro indicado.\nDepois de ajustar, volte à rotina e gere a nota de novo. Veja também o registro de erro do menu 68."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "geração",
      "notas",
      "débito",
      "crédito"
    ],
    "relacionados": [
      "b68-erro"
    ],
    "publishedAt": "",
    "updatedAt": ""
  },
  {
    "schemaVersion": 2,
    "id": "b68-erro",
    "tipo": "erro",
    "mod": "Produtos",
    "menu": "68",
    "titulo": "68 – Inconsistência cadastral ao gerar nota de débito ou crédito",
    "resumo": "Ao clicar em Gerar Nota Fiscal, o sistema mostra uma mensagem de validação informando inconsistência em um dado cadastral ligado à nota.",
    "secoes": [
      {
        "titulo": "Mensagem ou sintoma",
        "papel": "sintoma",
        "texto": "Ao clicar em Gerar Nota Fiscal, o sistema mostra uma mensagem de validação informando inconsistência em um dado cadastral ligado à nota."
      },
      {
        "titulo": "Possível causa 1",
        "papel": "causa",
        "texto": "Dado inconsistente no cadastro do participante (cliente ou fornecedor)."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Leia a mensagem para ver qual dado foi apontado.\n2. Corrija o cadastro do participante.\n3. Volte à rotina e gere a nota de novo."
      },
      {
        "titulo": "Possível causa 2",
        "papel": "causa",
        "texto": "Dado inconsistente no cadastro do transportador."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Leia a mensagem para ver qual dado foi apontado.\n2. Corrija o cadastro do transportador.\n3. Volte à rotina e gere a nota de novo."
      },
      {
        "titulo": "Possível causa 3",
        "papel": "causa",
        "texto": "Dado inconsistente no documento ou em outra informação apontada pela mensagem."
      },
      {
        "titulo": "Como resolver",
        "papel": "solucao",
        "texto": "1. Leia a mensagem com atenção e identifique a informação apontada.\n2. Corrija essa informação.\n3. Volte à rotina e gere a nota de novo."
      }
    ],
    "mensagemErro": "",
    "tags": [
      "inconsistência",
      "cadastral",
      "gerar",
      "nota"
    ],
    "relacionados": [
      "b68-guia"
    ],
    "publishedAt": "",
    "updatedAt": ""
  }
];
