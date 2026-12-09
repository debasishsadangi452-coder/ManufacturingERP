import type { LandingContent } from './types';

/**
 * Brazilian Portuguese landing copy.
 *
 * Brazilian, not European Portuguese — the difference matters in this domain
 * and would read as foreign to a Brazilian buyer:
 *
 *   estoque      not inventário          planilhas   not folhas de cálculo
 *   planejamento not planeamento         time        not equipa
 *   cadeia de suprimentos                not cadeia de abastecimento
 *   ponto de reposição, estoque parado, ordem de produção, custeio
 *
 * Uses "você" and direct address, which is standard in Brazilian B2B
 * marketing; the impersonal register common in European Portuguese reads as
 * distant here.
 *
 * Needs review by a native speaker before launch.
 *
 * NOTE: `id` and `sectionId` values stay identical across every locale. They
 * are DOM anchors and React keys, not copy.
 */
export const ptBR: LandingContent = {
  meta: {
    localeName: 'Português (Brasil)',
    switchTo: 'View in English',
  },

  nav: {
    links: [
      { label: 'Início', sectionId: 'home' },
      { label: 'Módulos', sectionId: 'modules' },
      { label: 'Time de IA', sectionId: 'ai-team' },
      { label: 'Setores', sectionId: 'industries' },
      { label: 'Dúvidas', sectionId: 'faq' },
    ],
    partnership: 'Parceria Microsoft',
    contactSales: 'Falar com vendas',
  },

  hero: {
    headlinePrefix: 'ERP autônomo com IA para',
    rotatingWords: [
      'indústria e manufatura',
      'distribuição e estoque',
      'planejamento de produção',
      'cadeia de suprimentos',
      'gestão financeira em tempo real',
    ],
    subhead:
      'Rode manufatura, distribuição, estoque, compras e planejamento de produção em um único ERP com IA. Feito para quem trabalha com planilhas, QuickBooks ou nenhum ERP — e para quem vai substituir um sistema legado.',
    cta: 'Falar com vendas',
    dashboardAlt:
      'Painel do VGT ERP AI com estoque, compras e planejamento de produção para a indústria',
  },

  industryStrip: {
    eyebrow: 'Feito para setores com operação intensa',
    industries: [
      'Manufatura e robótica',
      'Alimentos e bebidas',
      'Têxtil e vestuário',
      'Química e processos',
      'Eletrônicos',
      'Transporte e logística',
      'Distribuição e armazenagem',
      'Varejo e atacado',
      'Saúde e farmacêutico',
      'Energia e utilities',
    ],
  },

  startingPoints: {
    headline: 'Não importa onde você está hoje,',
    headlineAccent: 'o passo é o mesmo',
    subhead:
      'O VGT ERP AI foi feito para empresas sem nenhum ERP — e para as que estão presas a um ERP que apenas armazena dados.',
    playVideo: 'Reproduzir vídeo',
    pauseVideo: 'Pausar vídeo',
    muteVideo: 'Desativar som',
    unmuteVideo: 'Ativar som',
  },

  problem: {
    headline: 'Se a empresa funciona assim hoje,',
    headlineAccent: 'foi para isso que construímos',
    subhead:
      'A maioria das indústrias e distribuidoras não perde dinheiro em uma grande falha. Perde em planilhas, QuickBooks, sistemas desconectados, processos em papel, pedidos por WhatsApp, pedidos perdidos, erros de estoque e digitação manual — todos os dias, silenciosamente.',
    pains: [
      {
        id: 'spreadsheets',
        title: 'Planilha como sistema oficial',
        description:
          'Estoque, pedidos e custos vivem em arquivos que só uma pessoa entende por completo, e cada versão é um pouco diferente.',
      },
      {
        id: 'quickbooks',
        title: 'QuickBooks e sistemas desconectados',
        description:
          'O financeiro enxerga um número, a fábrica enxerga outro, e conciliar os dois consome um dia de trabalho manual.',
      },
      {
        id: 'paper',
        title: 'Processos de fábrica no papel',
        description:
          'Ordens de produção, fichas de inspeção e romaneios no papel fazem o dado chegar tarde, incompleto ou não chegar.',
      },
      {
        id: 'whatsapp',
        title: 'Pedidos coordenados por WhatsApp',
        description:
          'Pedidos de clientes e cobranças a fornecedores espalhados em conversas, sem rastro quando algo é contestado.',
      },
      {
        id: 'missed-orders',
        title: 'Pedidos perdidos e digitação repetida',
        description:
          'O mesmo pedido é digitado três vezes — orçamento, expedição, nota — e uma dessas três sai errada.',
      },
      {
        id: 'inventory-errors',
        title: 'Erros de estoque que ninguém pega',
        description:
          'O estoque da tela e o da prateleira se distanciam até faltar material e parar a linha, ou até o estoque parado travar o caixa.',
      },
    ],
  },

  whoItsFor: {
    eyebrow: 'PARA QUEM É',
    headline: 'Feito para operações intensas em',
    headlineAccent: 'manufatura e distribuição',
    subhead:
      'Indústrias e distribuidoras de pequeno e médio porte — seja este o seu primeiro ERP ou a substituição de um que nunca entregou. Pensado para o CFO, o diretor de operações, o gerente de planta e o responsável de suprimentos, que precisam de respostas diferentes do mesmo sistema.',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: 'Indústrias de pequeno e médio porte',
        description:
          'Operações de planta única ou sob encomenda que já passaram do limite da planilha, mas não suportam uma implantação de dois anos.',
      },
      {
        id: 'multi-plant',
        title: 'Grupos com várias plantas ou filiais',
        description:
          'Várias unidades, centros de distribuição ou CNPJs que precisam de uma visão consolidada de estoque, custo e margem.',
      },
      {
        id: 'distribution',
        title: 'Distribuidoras e operadores logísticos',
        description:
          'Estoque em vários endereços, compras e expedição, onde a acuracidade do estoque e o prazo de entrega definem a margem.',
      },
    ],
  },

  whyVgt: {
    headline: 'Seis motivos para escolher o',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: 'IA nativa, não acoplada depois',
        description:
          'Previsão e recomendação ficam dentro de cada módulo — não em um complemento de analytics que ninguém abre.',
      },
      {
        id: 'ask-anything',
        title: 'Pergunte qualquer coisa à sua empresa',
        description:
          'O assistente interno responde na hora sobre estoque, margem, pedidos e máquinas, em linguagem natural.',
      },
      {
        id: 'migrate-fresh',
        title: 'Migre ou comece do zero',
        description:
          'Importe cadastros e histórico do ERP atual, ou comece limpo se nunca usou nenhum. Os dois caminhos entram no ar rápido.',
      },
      {
        id: 'weeks-to-value',
        title: 'Semanas para gerar valor, não anos',
        description:
          'A implantação modular faz o primeiro módulo dar resultado enquanto o resto ainda está sendo configurado.',
      },
      {
        id: 'cost-visible',
        title: 'Custo que você enxerga',
        description:
          'Variação de preço de compra, capacidade ociosa, horas extras e estoque parado aparecem como oportunidades em reais, não como tabelas.',
      },
      {
        id: 'anomaly-watch',
        title: 'Vigilância de anomalias e fraude',
        description:
          'O monitoramento contínuo sinaliza lançamentos fora do padrão, cobrança duplicada e picos de consumo antes de virarem prejuízo.',
      },
    ],
  },

  erpComparison: {
    headline: 'Um ERP comum registra.',
    headlineAccent: 'O ERP AI decide.',
    subhead: 'A mesma base operacional. Um retorno completamente diferente.',
    traditionalLabel: 'ERP tradicional',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      'Armazena e organiza os dados do negócio',
      'Padroniza processos',
      'Gera relatórios operacionais',
      'Exige que o usuário interprete os dados',
      'Reage a fatos já ocorridos',
      'Depende muito de análise manual',
      'Customizações lentas e rígidas',
      'Visibilidade isolada por área',
    ],
    aiFeatures: [
      'Aprende continuamente com seus dados',
      'Prevê demanda e tendências do negócio',
      'Recomenda a melhor decisão',
      'Automatiza processos repetitivos',
      'Detecta anomalias e fraude',
      'Encontra oportunidades de redução de custo',
      'Otimiza produção e estoque',
      'Apoia a diretoria com recomendações de IA',
    ],
    matrixHeaders: { area: 'Área do negócio', traditional: 'ERP tradicional', vgt: 'VGT ERP AI' },
    matrix: [
      { area: 'Produtividade', traditional: 'Média', vgt: 'Muito alta' },
      { area: 'Automação', traditional: 'Moderada', vgt: 'Ampla' },
      { area: 'Velocidade de decisão', traditional: 'Horas ou dias', vgt: 'Minutos ou segundos' },
      { area: 'Acurácia da previsão', traditional: 'Moderada', vgt: 'Alta' },
      { area: 'Redução de custo', traditional: 'Limitada', vgt: 'Significativa' },
      { area: 'Experiência do cliente', traditional: 'Padrão', vgt: 'Personalizada e proativa' },
      { area: 'Apoio à diretoria', traditional: 'Relatórios', vgt: 'Recomendações de IA' },
      { area: 'Retorno', traditional: '2 a 4 anos', vgt: '12 a 24 meses' },
    ],
  },

  oneScreen: {
    headline: 'Toda a sua operação,',
    headlineAccent: 'em uma única tela inteligente',
    subhead:
      'Sem caçar menus nem esperar relatório. O centro de controle mostra o que está acontecendo agora — e o que a IA sugere fazer em seguida.',
    imageAlt:
      'Painel de pessoas do VGT ERP AI com escala de turnos, análise de produtividade e alocação por habilidade',
    features: [
      {
        id: 'ai-first',
        title: 'Navegação pensada para IA',
        description:
          'Cada módulo — produção, estoque, compras, qualidade e demanda — com inteligência nativa.',
      },
      {
        id: 'live-picture',
        title: 'Visão operacional ao vivo',
        description:
          'OEE, entrega no prazo, índice de qualidade e utilização da planta atualizados segundo a segundo.',
      },
      {
        id: 'act-now',
        title: 'Aja direto do painel',
        description:
          'Abra uma ordem de produção, rode uma previsão de demanda ou aprove uma compra na mesma tela.',
      },
    ],
  },

  rollout: {
    eyebrow: 'COMO É A IMPLANTAÇÃO',
    headline: 'No ar em semanas,',
    headlineAccent: 'não em anos',
    subhead:
      'Uma implantação em etapas, desenhada para que o seu time não pare de trabalhar enquanto o sistema entra.',
    steps: [
      {
        step: 'ETAPA 1',
        title: 'Diagnóstico em 30 minutos',
        description:
          'Mapeamos o fluxo atual — planilhas, ERP legado ou papel — e marcamos onde tempo, estoque e margem escapam hoje.',
      },
      {
        step: 'ETAPA 2',
        title: 'Cadastros e dados prontos',
        description:
          'Itens, listas de materiais, fornecedores, clientes e saldos iniciais importados e validados. Sem redigitar anos de histórico.',
      },
      {
        step: 'ETAPA 3',
        title: 'No ar módulo a módulo',
        description:
          'O módulo de maior dor entra primeiro e começa a dar retorno enquanto o resto ainda é configurado.',
      },
      {
        step: 'ETAPA 4',
        title: 'A IA começa a compor',
        description:
          'As previsões ficam mais precisas, as anomalias são pegas e o copiloto responde ao time antes de alguém abrir um relatório.',
      },
    ],
  },

  coreModules: {
    headline: 'Cada área central, com',
    headlineAccent: 'inteligência embutida',
    subhead:
      'Não são dez ferramentas amarradas umas às outras — é um modelo de dados, um cérebro de IA e um login para toda a operação.',
    modules: [
      { id: 'production', title: 'Produção', description: 'Programação otimizada por IA, OEE ao vivo e previsão de gargalo antes de a linha parar.' },
      { id: 'inventory', title: 'Estoque', description: 'Níveis puxados pela demanda, ponto de reposição automático e nada de estoque parado.' },
      { id: 'purchase', title: 'Compras', description: 'Avaliação de fornecedores, alerta de variação de preço e quantidade sugerida por IA.' },
      { id: 'sales-crm', title: 'Vendas e CRM', description: 'Do orçamento à expedição em um só fluxo, com probabilidade de fechamento e aviso de recompra.' },
      { id: 'quality', title: 'Qualidade', description: 'Planos de inspeção, análise de refugo e padrões de causa raiz encontrados automaticamente.' },
      { id: 'maintenance', title: 'Manutenção', description: 'Alertas preditivos de falha a partir do histórico de máquina e de serviço.' },
      { id: 'logistics', title: 'Expedição e logística', description: 'Planejamento de carga, compromisso de prazo e custo de frete visível por pedido.' },
      { id: 'workforce', title: 'Pessoas', description: 'Escala de turnos, análise de produtividade e alocação por habilidade.' },
      { id: 'finance', title: 'Financeiro', description: 'Custeio ao vivo, detecção de perda de margem e previsão de fluxo de caixa, com integração ao QuickBooks.' },
      { id: 'ai-chatbot', title: 'Assistente de IA', description: 'Pergunte o que quiser sobre estoque, margem, pedidos e máquinas em linguagem natural.' },
    ],
  },

  featureTabs: {
    headline: 'Feito para operações de alta velocidade.',
    subhead: 'Faturamento automatizado e gestão de planta funcionando juntos, sem emenda.',
    ctaPrefix: 'Falar com vendas sobre',
    blocks: [
      {
        id: 'billing',
        moduleName: 'Faturamento autônomo',
        title: 'Faturamento multi-razão sem intervenção humana',
        description:
          'Automatize faturamento de alto volume com cálculo de impostos em tempo real, proteção cambial e sincronização imediata dos razões auxiliares do ERP.',
        highlights: [
          'Mais de 140 razões de conversão de moeda automatizados',
          'Rastro de conformidade pronto para auditoria ISO e SOC2',
          'Detecção e resolução de divergências em menos de um segundo',
        ],
      },
      {
        id: 'plant',
        moduleName: 'Gestão de planta',
        title: 'Telemetria e controle de IoT industrial em tempo real',
        description:
          'Conecte o piso de fábrica, a robótica automatizada e as linhas de montagem direto a modelos preditivos de IA para maximizar a eficiência global do equipamento (OEE).',
        highlights: [
          'Alerta de falha de equipamento com 48 horas de antecedência',
          'Otimização dinâmica do consumo de energia',
          'Disparo automático de reposição de estoque',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'IA Gerente de Planta',
      tagline: 'Saiba na hora qual linha de produção está no prejuízo',
      role: 'O agente transversal da diretoria. Enxerga todas as áreas e responde perguntas que cruzam departamentos.',
      prompts: ['Qual linha de produção está no prejuízo?', 'Me dá um panorama da fábrica'],
    },
    {
      id: 'procurement',
      name: 'IA Compras',
      tagline: 'Reduza estoque em 30% — reponha só o necessário, no melhor fornecedor',
      role: 'Detecta estoque baixo, recomenda o melhor fornecedor e prepara pedidos de compra para aprovação em um clique.',
      prompts: ['Comprar 5000 garrafas de vidro âmbar', 'O que precisa ser reposto?'],
    },
    {
      id: 'finance',
      name: 'IA Financeiro',
      tagline: 'Preveja o fluxo de caixa do próximo mês antes que ele aconteça',
      role: 'Seu CFO de IA: previsão de fluxo de caixa, saúde do orçamento e controle de despesas a qualquer momento.',
      prompts: ['Como fica nosso fluxo de caixa no próximo mês?', 'Me dá um resumo financeiro'],
    },
    {
      id: 'maintenance',
      name: 'IA Manutenção',
      tagline: 'Preveja a falha da máquina 12 dias antes',
      role: 'Leva você da manutenção preventiva para a preditiva: prevê falhas e agenda a manutenção automaticamente.',
      prompts: ['Quais máquinas devem falhar em breve?', 'Mostra a saúde dos equipamentos'],
    },
    {
      id: 'planner',
      name: 'IA Planejamento de Produção',
      tagline: '"Dá para entregar o pedido do cliente ABC até sexta?" — respondido em segundos',
      role: 'Confere disponibilidade de máquina, mão de obra, matéria-prima e hora extra para dar um veredito imediato de viabilidade.',
      prompts: ['Dá para produzir 5000 unidades até sexta?', 'O que está rodando nas linhas agora?'],
    },
    {
      id: 'quality',
      name: 'IA Qualidade',
      tagline: 'Ache a linha com mais refugo e corte o defeito na origem',
      role: 'Seu inspetor de qualidade de IA: concentração de refugo, tendência de defeitos e desempenho por operador.',
      prompts: ['Qual linha tem o maior índice de refugo?', 'Quais são os principais tipos de defeito?'],
    },
    {
      id: 'sales',
      name: 'IA Assistente de Vendas',
      tagline: 'Nunca perca um cliente em silêncio — veja quem parou de comprar',
      role: 'Encontra clientes inativos, acompanha pedidos em aberto e registra novas vendas em segundos.',
      prompts: ['Quais clientes não compram há 90 dias?'],
    },
  ],

  aiTeam: {
    eyebrow: 'Força de trabalho autônoma',
    headline: 'Conheça seu',
    headlineAccent: 'time de IA',
    subhead:
      '7 agentes copiloto especializados trabalhando 24 horas por dia em operação de planta, financeiro, qualidade, compras, manutenção, produção e vendas.',
    imageAlt:
      'Agentes copiloto do VGT ERP AI atuando em produção, estoque, compras e financeiro',
  },

  industries: {
    eyebrow: 'Sob medida para setores complexos',
    headline: 'Feito para os setores',
    headlineAccent: 'que realmente produzem',
  },

  industryGrid: {
    eyebrow: 'Setores atendidos',
    headline: 'Sob medida para setores complexos.',
    subhead:
      'Módulos de IA industrial pré-configurados para exigências regulatórias rígidas, volumes extremos e migração de ERP legado.',
    items: [
      { id: 'manufacturing', name: 'Manufatura e robótica', statLabel: 'Produtividade OEE', description: 'Telemetria autônoma de montagem, compra preditiva de peças e otimização de células robóticas.' },
      { id: 'energy', name: 'Energia e utilities', statLabel: 'Variação de carga', description: 'Sincronização de medição inteligente, balanceamento de renováveis e modelagem de vida útil de ativos.' },
      { id: 'healthcare', name: 'Saúde e farmacêutico', statLabel: 'Rastreabilidade', description: 'Telemetria de cadeia fria em conformidade, cadeia de suprimentos de estudos clínicos e rastreio de lotes.' },
      { id: 'logistics', name: 'Transporte e portos', statLabel: 'Sincronia de manifesto', description: 'Roteirização multimodal, liberação aduaneira automatizada e monitoramento de contêineres.' },
      { id: 'retail', name: 'Varejo omnicanal e e-commerce', statLabel: 'Acuracidade de estoque', description: 'Razões de estoque unificados, precificação dinâmica por IA e reposição automática com fornecedores.' },
      { id: 'finance', name: 'Bancos e finanças corporativas', statLabel: 'Conciliações por dia', description: 'Razões consolidados multiempresa, posição de tesouraria em tempo real e apuração fiscal automatizada.' },
    ],
  },

  microsoft: {
    eyebrow: 'ALIANÇA ESTRATÉGICA DE COVENDA COM A MICROSOFT',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'Pronto para covenda de IP',
    headline: 'Integração profunda com Microsoft Azure e Dynamics 365.',
    body: 'Implante o VGT ERP AI nativamente dentro da sua assinatura Azure. Conecte Dynamics 365 Business Central, telemetria do Power BI e Azure OpenAI Service sem atrito de saída de dados.',
    imageAlt: 'Gerente de operações usando o VGT ERP AI junto com Microsoft Dynamics 365 e Azure AI',
  },

  faq: {
    eyebrow: 'DÚVIDAS FREQUENTES',
    headline: 'Tudo o que você precisa saber sobre o',
    headlineAccent: 'VGT ERP AI',
    subhead:
      'Respostas para quem está comprando o primeiro ERP e saindo de planilhas e QuickBooks, para quem vai substituir um sistema legado, e para as perguntas técnicas, de conformidade e de implantação que vêm depois.',
    supportTitle: 'Tem uma dúvida específica de arquitetura?',
    supportBody: 'Fale direto com nossos arquitetos de solução e engenheiros de segurança.',
    supportCta: 'Falar com um engenheiro',
    items: [
      {
        id: 'faq-no-erp',
        question: 'Qual é o melhor ERP para uma indústria que ainda não tem nenhum?',
        answer:
          'Se hoje você trabalha com planilhas, QuickBooks, papel ou WhatsApp, o primeiro ERP certo é o que importa o que você já tem e entra no ar por etapas. O VGT ERP AI não exige um ERP anterior: importamos itens, listas de materiais, fornecedores, clientes e saldos iniciais, e colocamos o módulo de maior dor no ar em 2 a 4 semanas enquanto o resto é configurado.',
      },
      {
        id: 'faq-spreadsheets',
        question: 'Consigo substituir planilhas e QuickBooks por um único sistema?',
        answer:
          'Sim. Estoque, compras, planejamento de produção, vendas, expedição e financeiro rodam em um só sistema, então o mesmo pedido nunca é digitado três vezes. O financeiro inclui integração e sincronização com o QuickBooks, então você migra sem abandonar o histórico contábil nem redigitar anos de dados.',
      },
      {
        id: 'faq-alternative',
        question: 'Existe uma alternativa mais simples ao NetSuite, SAP Business One ou Odoo?',
        answer:
          'O VGT ERP AI foi desenhado como uma alternativa mais leve para quem não quer uma implantação de vários anos. O piloto roda em 2 a 4 semanas contra os 12 a 24 meses que uma suíte tradicional costuma levar, o retorno típico fica em 12 a 24 meses em vez de 2 a 4 anos, e previsão por IA, detecção de anomalias e recomendações vêm dentro de cada módulo, não como produto de analytics separado.',
      },
      {
        id: 'faq-ai-native',
        question: 'Qual a diferença entre um ERP com IA nativa e um ERP tradicional com IA acoplada?',
        answer:
          'O ERP tradicional armazena dados, padroniza processos e gera relatórios, e deixa a interpretação para o seu time. O VGT ERP AI prevê demanda, recomenda quantidade de compra, sinaliza anomalias e responde perguntas em linguagem natural de dentro do módulo em que você já está — então a decisão leva minutos, não horas ou dias.',
      },
      {
        id: 'faq-1',
        question: 'Como o VGT ERP AI se integra a instalações de SAP ou Microsoft Dynamics?',
        answer:
          'O VGT ERP AI traz conectores bidirecionais prontos para SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite e Salesforce. Nosso middleware sem saída de dados sincroniza razões auxiliares e telemetria por streams de eventos Kafka com latência abaixo de 10 ms.',
      },
      {
        id: 'faq-2',
        question: 'Quais padrões de segurança, conformidade e criptografia são aplicados?',
        answer:
          'Suportamos nós de banco isolados por cliente, criptografia AES-256 em repouso com chave própria (BYOK), TLS 1.3 em trânsito e conformidade completa com ISO-27001, SOC2 Tipo II, HIPAA e LGPD/GDPR.',
      },
      {
        id: 'faq-3',
        question: 'O VGT ERP AI roda na nossa nuvem privada ou em ambiente híbrido?',
        answer:
          'Sim. O VGT ERP AI pode ser implantado em Microsoft Azure, AWS, Google Cloud Platform ou Kubernetes híbrido on-premise (Azure Arc / Anthos), com resiliência total de telemetria na borda mesmo sem conexão.',
      },
      {
        id: 'faq-4',
        question: 'Qual o prazo típico de implantação para uma empresa com várias plantas?',
        answer:
          'Com os modelos de dados setoriais pré-configurados, o piloto padrão leva de 2 a 4 semanas. O rollout completo em várias regiões normalmente fecha em 60 a 90 dias.',
      },
      {
        id: 'faq-5',
        question: 'Qual o nível de disponibilidade e suporte garantido?',
        answer:
          'Garantimos SLA de 99,999% de disponibilidade, com time de CSM dedicado 24 horas por dia nos 7 dias da semana, acesso direto a engenheiros por Slack ou Teams e resposta garantida em 15 minutos para incidentes P1.',
      },
    ],
  },

  contact: {
    headline: 'Veja seus próprios números rodando com IA',
    bullets: [
      'Funciona se você já tem ERP ou se não tem nenhum',
      'Plano de implantação e estimativa de retorno enviados após a conversa',
    ],
    fields: {
      name: 'Nome completo',
      namePlaceholder: 'João Silva',
      company: 'Empresa',
      companyPlaceholder: 'VGT Indústria',
      email: 'E-mail corporativo',
      emailPlaceholder: 'voce@empresa.com.br',
      phone: 'Telefone',
      phonePlaceholder: '(11) 91234-5678',
      situationLabel: 'Onde você está hoje?',
      situation: 'Situação atual',
      situationOptions: [
        'Ainda não usamos nenhum ERP',
        'Usamos um ERP legado básico',
        'Queremos migrar para uma estrutura com IA',
      ],
      message: 'O que você quer resolver primeiro?',
      messagePlaceholder: 'Planejamento de produção, acuracidade de estoque, custeio...',
    },
    submit: 'Solicitar demonstração',
    submitting: 'Enviando...',
    success: 'Solicitação de demonstração registrada.',
  },

  footer: {
    tagline:
      'Suíte de ERP autônomo de nova geração para logística preditiva, telemetria de planta, razões auxiliares multimoeda e CRM com IA.',
    columns: {
      modules: 'Módulos da plataforma',
      verticals: 'Setores atendidos',
      enterprise: 'Empresa',
    },
    moduleLinks: [
      'Faturamento autônomo',
      'IoT de gestão de planta',
      'Logística preditiva',
      'Previsão de CRM para diretoria',
      'Segurança multiempresa',
    ],
    verticalLinks: [
      'Manufatura e robótica',
      'Energia e utilities',
      'Saúde e farmacêutico',
      'Transporte e logística',
      'Varejo omnicanal',
    ],
    enterpriseLinks: [
      'Parceria Microsoft',
      'Segurança e disponibilidade',
      'Agendar demonstração técnica',
      'Carreiras e pesquisa',
    ],
    rights: 'Todos os direitos reservados.',
    legal: ['Política de privacidade', 'Termos de uso', 'Central de confiança'],
  },

  whatsapp: {
    label: 'Falar no WhatsApp',
    aria: 'Falar com o VGT ERP AI no WhatsApp em',
  },

  campaigns: {
    'first-time': {
      title: 'Primeiro ERP para indústria e distribuição | VGT ERP AI',
      description:
        'Seu primeiro ERP para indústria e distribuição. Troque planilhas, QuickBooks e papel por estoque, compras, planejamento de produção e financeiro em um só sistema.',
      eyebrow: 'Para quem ainda não tem ERP',
      headlineTop: 'Seu primeiro ERP, sem',
      headlineAccent: 'um projeto de dois anos',
      subhead:
        'Ainda comanda a empresa por planilhas, QuickBooks ou papel? O VGT ERP AI reúne manufatura, distribuição, estoque, compras e planejamento de produção em um único sistema com IA — e o primeiro módulo entra no ar em semanas, não em anos.',
      bullets: [
        'Não é preciso ter ERP para começar',
        'Importe de planilhas ou do QuickBooks',
        'Primeiro módulo no ar em 2 a 4 semanas',
      ],
      ctaLabel: 'Agendar diagnóstico de 30 minutos',
    },
    legacy: {
      title: 'Substitua seu ERP legado com IA | VGT ERP AI',
      description:
        'Uma alternativa mais simples ao NetSuite, SAP Business One e Odoo. Substitua o ERP legado em planejamento de produção, estoque, compras, cadeia de suprimentos e financeiro — sem redigitar anos de dados.',
      eyebrow: 'Para quem vai substituir um ERP legado',
      headlineTop: 'Substitua o ERP que',
      headlineAccent: 'apenas armazena dados',
      subhead:
        'Um ERP legado registra o que já aconteceu. O VGT ERP AI prevê, recomenda e age em planejamento de produção, estoque, compras, cadeia de suprimentos e financeiro — e importa cadastros e histórico para ninguém redigitar anos de dados.',
      bullets: [
        'Migre cadastros, listas de materiais e saldos',
        'Conectores para SAP, Dynamics 365 e NetSuite',
        'Virada módulo a módulo, sem big bang',
      ],
      ctaLabel: 'Agendar avaliação de migração',
    },
  },

  home: {
    title: 'ERP com IA para indústria e distribuição | VGT ERP AI',
    description:
      'Troque planilhas, QuickBooks e papel por um ERP com IA. Estoque, compras, planejamento de produção e financeiro para indústrias e distribuidoras.',
  },
};

export default ptBR;
