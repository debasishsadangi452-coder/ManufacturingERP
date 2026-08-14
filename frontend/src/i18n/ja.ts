import type { LandingContent } from './types';

/**
 * Japanese landing copy.
 *
 * Written in ですます調 (polite form) throughout — the register Japanese B2B
 * buyers expect from a vendor site. Plain form would read as brusque.
 *
 * Industry terms use the vocabulary Japanese manufacturers actually use:
 * 部品表 (BOM), 発注点 (reorder point), 滞留在庫 (dead stock), 製造指図
 * (work order), 期首残高 (opening balance), 仕入先 / 得意先 (vendor /
 * customer), 設備総合効率 (OEE).
 *
 * Needs review by a native speaker before launch — more so than the Spanish
 * files, because register and honorifics carry more weight here than
 * vocabulary alone.
 *
 * NOTE: `id` and `sectionId` values stay identical across every locale. They
 * are DOM anchors and React keys, not copy.
 */
export const ja: LandingContent = {
  meta: {
    localeName: '日本語',
    switchTo: 'View in English',
  },

  nav: {
    links: [
      { label: 'ホーム', sectionId: 'home' },
      { label: '機能', sectionId: 'modules' },
      { label: 'AIチーム', sectionId: 'ai-team' },
      { label: '業種', sectionId: 'industries' },
      { label: 'よくある質問', sectionId: 'faq' },
    ],
    partnership: 'Microsoft との連携',
    contactSales: 'お問い合わせ',
  },

  hero: {
    headlinePrefix: 'AIが動かす、自律型の',
    rotatingWords: [
      '製造業向けERP',
      '流通・在庫管理ERP',
      '生産計画エンジン',
      'サプライチェーン基盤',
      'リアルタイム経営管理',
    ],
    subhead:
      '製造、流通、在庫、購買、生産計画をひとつのAI搭載ERPで。表計算ソフトやQuickBooksで運用している企業、ERPをまだお持ちでない企業、そして既存の基幹システムを入れ替えたい企業のために設計しました。',
    cta: 'お問い合わせ',
    dashboardAlt: '在庫・購買・生産計画を表示するVGT ERP AIの製造業向けダッシュボード',
  },

  industryStrip: {
    eyebrow: '現場を持つあらゆる業種のために',
    industries: [
      '製造・ロボティクス',
      '食品・飲料',
      '繊維・アパレル',
      '化学・プロセス',
      'エレクトロニクス',
      '国際物流・輸送',
      '流通・倉庫',
      '小売・商社',
      '医療・医薬',
      'エネルギー・インフラ',
    ],
  },

  startingPoints: {
    headline: '今どの段階にいても、',
    headlineAccent: '踏み出す一歩は同じです',
    subhead:
      'VGT ERP AIは、ERPをまったく導入していない企業にも、データを記録するだけのERPに縛られている企業にも対応します。',
    playVideo: '動画を再生',
    pauseVideo: '動画を一時停止',
    muteVideo: '音声をオフ',
    unmuteVideo: '音声をオン',
  },

  problem: {
    headline: '今こうした状態で動いているなら、',
    headlineAccent: 'まさにその課題のために作りました',
    subhead:
      '製造業や流通業の多くは、大きな失敗で利益を失うわけではありません。表計算ソフト、QuickBooks、連携していないシステム、紙の帳票、チャットでの受発注、受注漏れ、在庫差異、手入力——こうした積み重ねで、毎日静かに失われていきます。',
    pains: [
      {
        id: 'spreadsheets',
        title: '表計算ソフトが台帳になっている',
        description:
          '在庫も受注も原価も、特定の担当者しか全体を把握できないファイルの中にあり、版ごとに中身が少しずつ違います。',
      },
      {
        id: 'quickbooks',
        title: '会計ソフトと現場システムが分断',
        description:
          '経理が見る数字と工場が見る数字が食い違い、突き合わせるだけで丸一日の手作業が必要になります。',
      },
      {
        id: 'paper',
        title: '現場の紙運用',
        description:
          '作業指示書、検査記録、納品書が紙のままでは、データが届くのが遅く、欠けたまま、あるいはまったく届きません。',
      },
      {
        id: 'whatsapp',
        title: 'チャットでのやり取りに依存した受発注',
        description:
          '得意先の注文も仕入先への催促もチャットに散らばり、認識違いが起きたときに証跡が残っていません。',
      },
      {
        id: 'missed-orders',
        title: '受注漏れと重複入力',
        description:
          '同じ受注を見積・出荷・請求で三度入力し、そのうちどれかが必ず間違っています。',
      },
      {
        id: 'inventory-errors',
        title: '誰も気づかない在庫差異',
        description:
          '画面上の在庫と棚の在庫が少しずつずれ、欠品でラインが止まるか、滞留在庫が資金を寝かせるまで発覚しません。',
      },
    ],
  },

  whoItsFor: {
    eyebrow: '対象となる企業',
    headline: '現場を抱える',
    headlineAccent: '製造業・流通業のために',
    subhead:
      '中堅・中小の製造業および流通業向けです。はじめてのERP導入でも、期待に応えなかったシステムの入れ替えでも対応します。CFO、COO、工場長、購買・供給責任者が、同じシステムからそれぞれ必要な答えを得られるように設計しています。',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: '中堅・中小の製造業',
        description:
          '表計算ソフトでは限界を迎えているものの、2年がかりの導入プロジェクトには耐えられない単一工場・受注生産の現場に。',
      },
      {
        id: 'multi-plant',
        title: '複数拠点・複数法人のグループ',
        description:
          '複数の工場、倉庫、法人にまたがる在庫・原価・利益をひとつの視点で把握したい企業に。',
      },
      {
        id: 'distribution',
        title: '流通業・倉庫事業者',
        description:
          '多拠点在庫、購買、出荷を扱い、在庫精度と納期遵守がそのまま利益を左右する事業に。',
      },
    ],
  },

  whyVgt: {
    headline: '選ばれる6つの理由',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: '後付けではない、標準搭載のAI',
        description:
          '予測と提案はすべてのモジュールの中にあります。結局開かれることのない分析オプションではありません。',
      },
      {
        id: 'ask-anything',
        title: '自社のことを何でも聞ける',
        description:
          '社内向けAIアシスタントが、在庫・利益・受注・設備に関する質問に、話し言葉のまま即座に答えます。',
      },
      {
        id: 'migrate-fresh',
        title: '移行も新規導入も',
        description:
          '既存ERPからマスタと履歴を取り込むことも、ERP未導入の状態から始めることもできます。どちらも短期間で稼働します。',
      },
      {
        id: 'weeks-to-value',
        title: '数年ではなく、数週間で成果を',
        description:
          'モジュール単位で導入するため、残りを設定している間に最初のモジュールがすでに成果を出します。',
      },
      {
        id: 'cost-visible',
        title: '見えるコスト',
        description:
          '仕入単価の変動、遊休設備、残業、滞留在庫を、生の数表ではなく金額換算の改善余地として提示します。',
      },
      {
        id: 'anomaly-watch',
        title: '異常・不正の常時監視',
        description:
          '不自然な伝票、二重請求、消費量の急増を、損失になる前に検知して知らせます。',
      },
    ],
  },

  erpComparison: {
    headline: '一般的なERPは記録します。',
    headlineAccent: 'ERP AIは判断します。',
    subhead: '同じ業務基盤でも、得られるリターンはまったく異なります。',
    traditionalLabel: '従来型ERP',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      '業務データを蓄積・整理する',
      '業務プロセスを標準化する',
      '業務レポートを出力する',
      'データの解釈は利用者に委ねられる',
      '起きた事象への事後対応が中心',
      '手作業の分析に大きく依存する',
      'モジュールの改修が遅く柔軟性に欠ける',
      '部門ごとに分断された可視性',
    ],
    aiFeatures: [
      '自社データから継続的に学習する',
      '需要と事業の動向を予測する',
      '最適な打ち手を提案する',
      '繰り返し業務を自動化する',
      '異常や不正を検知する',
      'コスト削減の余地を発見する',
      '生産と在庫を最適化する',
      '経営判断をAIの示唆で支える',
    ],
    matrixHeaders: { area: '評価領域', traditional: '従来型ERP', vgt: 'VGT ERP AI' },
    matrix: [
      { area: '生産性', traditional: '中程度', vgt: '非常に高い' },
      { area: '自動化', traditional: '限定的', vgt: '広範囲' },
      { area: '意思決定の速度', traditional: '数時間〜数日', vgt: '数分〜数秒' },
      { area: '予測精度', traditional: '中程度', vgt: '高い' },
      { area: 'コスト削減', traditional: '限定的', vgt: '大きい' },
      { area: '顧客対応', traditional: '標準的', vgt: '個別最適・先回り型' },
      { area: '経営層への支援', traditional: 'レポート', vgt: 'AIによる提案' },
      { area: '投資回収', traditional: '2〜4年', vgt: '12〜24か月' },
    ],
  },

  oneScreen: {
    headline: '事業のすべてを、',
    headlineAccent: 'ひとつの画面で',
    subhead:
      'メニューを探し回ることも、レポートの完成を待つこともありません。管理画面が「今なにが起きているか」と「AIが次に何を勧めるか」を同時に示します。',
    imageAlt: 'シフト計画・生産性分析・スキル別配置を表示するVGT ERP AIの要員管理ダッシュボード',
    features: [
      {
        id: 'ai-first',
        title: 'AI前提の画面設計',
        description: '生産、在庫、購買、品質、需要——すべてのモジュールに知能が組み込まれています。',
      },
      {
        id: 'live-picture',
        title: 'リアルタイムの稼働状況',
        description: 'OEE、納期遵守率、品質合格率、設備稼働率を秒単位で更新します。',
      },
      {
        id: 'act-now',
        title: '画面から、そのまま実行',
        description: '製造指図の発行、需要予測の実行、購買承認まで同じ画面で完結します。',
      },
    ],
  },

  rollout: {
    eyebrow: '導入の進め方',
    headline: '数年ではなく、',
    headlineAccent: '数週間で稼働',
    subhead: '導入中も現場の手が止まらないよう、段階的に進める設計です。',
    steps: [
      {
        step: 'ステップ 1',
        title: '30分の現状把握',
        description:
          '表計算ソフト・既存ERP・紙——現在の業務の流れを可視化し、時間・在庫・利益がどこで失われているかを特定します。',
      },
      {
        step: 'ステップ 2',
        title: 'マスタとデータの整備',
        description:
          '品目、部品表、仕入先、得意先、期首残高を取り込み、検証します。過去の履歴を打ち直す必要はありません。',
      },
      {
        step: 'ステップ 3',
        title: 'モジュール単位で稼働',
        description:
          '最も負担の大きいモジュールから稼働させ、残りを設定している間に成果を出し始めます。',
      },
      {
        step: 'ステップ 4',
        title: 'AIが効果を積み上げる',
        description:
          '予測の精度が上がり、異常が自動で見つかり、担当者がレポートを開く前にAIが答えを返すようになります。',
      },
    ],
  },

  coreModules: {
    headline: '主要業務のすべてに、',
    headlineAccent: '知能を組み込む',
    subhead:
      '10個のツールを繋ぎ合わせたものではありません。ひとつのデータモデル、ひとつのAI、ひとつのログインで事業全体を扱います。',
    modules: [
      { id: 'production', title: '生産管理', description: 'AIによる生産計画の最適化、リアルタイムのOEE、ライン停止前のボトルネック予測。' },
      { id: 'inventory', title: '在庫管理', description: '需要に連動した在庫水準、発注点の自動設定、滞留在庫の抑制。' },
      { id: 'purchase', title: '購買管理', description: '仕入先評価、価格変動アラート、AIによる発注数量の提案。' },
      { id: 'sales-crm', title: '営業・CRM', description: '見積から出荷までを一本の流れで管理し、受注確度と再発注のタイミングを提示。' },
      { id: 'quality', title: '品質管理', description: '検査計画、不良分析、原因パターンの自動抽出。' },
      { id: 'maintenance', title: '設備保全', description: '設備データと保全履歴のパターンから故障を予兆検知。' },
      { id: 'logistics', title: '出荷・物流', description: '積載計画、納期の確約、受注単位での配送コストの可視化。' },
      { id: 'workforce', title: '要員管理', description: 'シフト計画、生産性分析、スキルに応じた人員配置。' },
      { id: 'finance', title: '会計・原価', description: 'リアルタイム原価、利益の目減りの検知、キャッシュフロー予測。' },
      { id: 'ai-chatbot', title: 'AIアシスタント', description: '在庫・利益・受注・設備について、話し言葉のまま質問できます。' },
    ],
  },

  featureTabs: {
    headline: '止まらない現場のために。',
    subhead: '請求業務の自動化と工場管理が、ひとつの仕組みとして連動します。',
    ctaPrefix: 'お問い合わせ：',
    blocks: [
      {
        id: 'billing',
        moduleName: '請求業務の自動化',
        title: '人手を介さない補助元帳連動の請求処理',
        description:
          '大量の請求処理を、リアルタイムの税計算、為替ヘッジ、ERP補助元帳への即時反映まで含めて自動化します。',
        highlights: [
          '140通貨以上の換算元帳を自動生成',
          'ISO・SOC2の監査に対応した証跡管理',
          '1秒未満での差異検知と解消',
        ],
      },
      {
        id: 'plant',
        moduleName: '工場管理',
        title: '産業用IoTのリアルタイム計測と制御',
        description:
          '製造フロア、自動化されたロボット、組立ラインを予測AIに直結し、設備総合効率（OEE）を最大化します。',
        highlights: [
          '48時間前の設備故障予兆アラート',
          'エネルギー消費の動的最適化',
          '在庫補充の自動トリガー',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'AI 工場長',
      tagline: 'どの生産ラインが赤字かを、その場で把握',
      role: '経営層向けの横断エージェント。全部門を見渡し、部門をまたぐ質問に答えます。',
      prompts: ['赤字になっている生産ラインは？', '工場全体の状況を教えて'],
    },
    {
      id: 'procurement',
      name: 'AI 購買担当',
      tagline: '在庫を30%削減。必要な分だけ、最適な仕入先から',
      role: '在庫の減少を検知し、最適な仕入先を提案し、ワンクリックで承認できる発注書を用意します。',
      prompts: ['アンバーガラス瓶を5000本発注して', '今なにを再発注すべき？'],
    },
    {
      id: 'finance',
      name: 'AI 財務担当',
      tagline: '来月のキャッシュフローを、起きる前に予測',
      role: 'AIのCFOとして、キャッシュフロー予測、予算の健全性、経費管理をいつでも提示します。',
      prompts: ['来月のキャッシュフローは？', '財務の概況を教えて'],
    },
    {
      id: 'maintenance',
      name: 'AI 保全担当',
      tagline: '設備故障を12日前に予測',
      role: '予防保全から予知保全へ。故障を予測し、保全作業を自動で計画します。',
      prompts: ['近く故障しそうな設備は？', '設備の健全性を見せて'],
    },
    {
      id: 'planner',
      name: 'AI 生産計画担当',
      tagline: '「ABC社の注文は金曜までに終わるか」に数秒で回答',
      role: '設備の空き、要員、原材料、残業を確認し、実現可能かどうかを即座に判定します。',
      prompts: ['コーラ5000本を金曜までに作れる？', '今ラインで何が流れている？'],
    },
    {
      id: 'quality',
      name: 'AI 品質担当',
      tagline: '不良率の高いラインを特定し、発生源で止める',
      role: 'AIの品質検査員として、不良の集中箇所、傾向、作業者ごとの実績を示します。',
      prompts: ['不良率が最も高いラインは？', '主な不良の種類は？'],
    },
    {
      id: 'sales',
      name: 'AI 営業アシスタント',
      tagline: '離れていく得意先を見逃さない',
      role: '取引の止まった得意先を洗い出し、未処理の受注を追跡し、新規受注を数秒で登録します。',
      prompts: ['90日間注文のない得意先は？'],
    },
  ],

  industryGrid: {
    eyebrow: '対象業種',
    headline: '複雑な業種に合わせて。',
    subhead:
      '厳格な規制対応、極端な処理量、既存ERPからの移行に合わせた、業種別の産業向けAIモジュールをあらかじめ用意しています。',
    items: [
      { id: 'manufacturing', name: '製造・ロボティクス', statLabel: 'OEE 稼働率', description: '組立工程の自動計測、予兆にもとづく部品調達、ロボットセルの最適化。' },
      { id: 'energy', name: 'エネルギー・インフラ', statLabel: '系統負荷の変動', description: 'スマートメーターの同期、再生可能エネルギーの負荷平準化、設備寿命のモデル化。' },
      { id: 'healthcare', name: '医療・医薬', statLabel: 'トレーサビリティ', description: 'HIPAA準拠のコールドチェーン計測、治験サプライチェーン、履歴の追跡。' },
      { id: 'logistics', name: '国際物流・港湾', statLabel: '積荷情報の同期時間', description: '複合輸送の経路計画、通関手続きの自動化、コンテナの動態管理。' },
      { id: 'retail', name: 'オムニチャネル小売・EC', statLabel: '在庫精度', description: '在庫補助元帳の統合、AIによる価格最適化、仕入先への自動発注。' },
      { id: 'finance', name: '金融・企業財務', statLabel: '1日あたり照合件数', description: '複数法人の連結元帳、リアルタイムの資金ポジション、税務報告の自動化。' },
    ],
  },

  aiTeam: {
    eyebrow: '自律型のAI要員',
    headline: 'あなたの',
    headlineAccent: 'AIチーム',
    subhead:
      '工場運営、会計、品質、購買、保全、生産、営業の7領域で、専門特化した7体のAIエージェントが24時間稼働します。',
    imageAlt: '生産・在庫・購買・会計にまたがって稼働するVGT ERP AIのAIエージェント',
  },

  industries: {
    eyebrow: '複雑な業種に合わせて',
    headline: 'ものづくりを支える',
    headlineAccent: '業種のために',
  },

  microsoft: {
    eyebrow: 'MICROSOFT 戦略的コセルアライアンス',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'IPコセル対応',
    headline: 'Microsoft Azure・Dynamics 365 との緊密な連携。',
    body: '既存のAzureサブスクリプション内にVGT ERP AIをそのまま展開できます。Dynamics 365 Business Central、Power BIのテレメトリ、Azure OpenAI Serviceを、データ持ち出しの負担なく接続します。',
    imageAlt: 'Microsoft Dynamics 365 と Azure AI とあわせてVGT ERP AIを利用する運用責任者',
  },

  faq: {
    eyebrow: 'よくある質問',
    headline: 'VGT ERP AIについて',
    headlineAccent: '知っておきたいこと',
    subhead:
      '表計算ソフトやQuickBooksからの脱却を検討している初めてのERP導入企業、既存システムの入れ替えを進めたい企業、そしてその後に続く技術・コンプライアンス・導入の質問にお答えします。',
    supportTitle: '個別の構成について相談したい方へ',
    supportBody: '担当のソリューションアーキテクトとセキュリティエンジニアが直接お話しします。',
    supportCta: 'エンジニアに相談する',
    items: [
      {
        id: 'faq-no-erp',
        question: 'ERPをまだ導入していない製造業には、どのERPが適していますか。',
        answer:
          '表計算ソフト、QuickBooks、紙、チャットで運用しているのであれば、いま手元にあるデータをそのまま取り込み、段階的に稼働できるERPが適しています。VGT ERP AIは既存ERPを前提としません。品目、部品表、仕入先、得意先、期首残高を取り込んだうえで、最も負担の大きいモジュールを2〜4週間で稼働させ、その間に残りを設定します。',
      },
      {
        id: 'faq-spreadsheets',
        question: '表計算ソフトとQuickBooksをひとつのシステムに置き換えられますか。',
        answer:
          '可能です。在庫、購買、生産計画、営業、出荷、会計がひとつのシステムで動くため、同じ受注を三度入力する必要がなくなります。会計モジュールはQuickBooksの初期設定と同期に対応しているため、これまでの会計履歴を捨てることも、数年分のデータを打ち直すこともありません。',
      },
      {
        id: 'faq-alternative',
        question: 'NetSuite、SAP Business One、Odooより導入しやすい選択肢はありますか。',
        answer:
          'VGT ERP AIは、数年がかりの導入を避けたい企業向けに、より軽量な選択肢として設計されています。従来型のスイート製品が12〜24か月を要するのに対しパイロット導入は2〜4週間、投資回収も2〜4年ではなく12〜24か月が目安です。AIによる予測、異常検知、提案は、別売りの分析製品ではなく各モジュールに標準で組み込まれています。',
      },
      {
        id: 'faq-ai-native',
        question: 'AIを標準搭載したERPは、AIを後付けした従来型ERPと何が違いますか。',
        answer:
          '従来型ERPはデータを蓄積し、プロセスを標準化し、レポートを出力したうえで、その解釈を利用者に委ねます。VGT ERP AIは需要を予測し、発注数量を提案し、異常を指摘し、いま作業しているモジュールの中で話し言葉の質問に答えます。その結果、判断にかかる時間が数時間から数分へと短くなります。',
      },
      {
        id: 'faq-1',
        question: '既存のSAPやMicrosoft Dynamicsとはどのように連携しますか。',
        answer:
          'SAP S/4HANA、Microsoft Dynamics 365、Oracle NetSuite、Salesforce向けの双方向データコネクタを標準で用意しています。データを外部に出さないミドルウェアが、Kafkaのイベントストリーム経由で補助元帳とテレメトリを10ミリ秒未満の遅延で同期します。',
      },
      {
        id: 'faq-2',
        question: 'セキュリティ、コンプライアンス、暗号化の水準を教えてください。',
        answer:
          '専有型のデータベースノード、自社鍵による保存時のAES-256暗号化（BYOK）、通信時のTLS 1.3に対応し、ISO-27001、SOC2 Type II、HIPAA、GDPRに準拠しています。',
      },
      {
        id: 'faq-3',
        question: '自社のプライベートクラウドやハイブリッド環境でも稼働しますか。',
        answer:
          '可能です。Microsoft Azure、AWS、Google Cloud Platform、またはオンプレミスのハイブリッドKubernetes（Azure Arc / Anthos）に展開でき、オフライン時のエッジ側テレメトリも保持します。',
      },
      {
        id: 'faq-4',
        question: '複数工場を持つ企業の場合、導入期間はどのくらいですか。',
        answer:
          '業種別のデータモデルをあらかじめ用意しているため、標準的なパイロット導入は2〜4週間です。全社・複数拠点への展開は通常60〜90日で完了します。',
      },
      {
        id: 'faq-5',
        question: '稼働率とサポートの保証内容を教えてください。',
        answer:
          '99.999%のSLA稼働率を保証し、24時間365日体制の専任カスタマーサクセスチーム、SlackやTeamsでのエンジニアへの直接連絡、P1障害に対する15分以内の初動を提供します。',
      },
    ],
  },

  contact: {
    headline: '自社の数字がAIで動く様子をご覧ください',
    bullets: [
      'ERP導入済みでも、未導入でもご利用いただけます',
      'お打ち合わせ後に導入計画と投資対効果の試算をご提示します',
    ],
    fields: {
      name: 'お名前',
      namePlaceholder: '山田 太郎',
      company: '会社名',
      companyPlaceholder: '株式会社VGT',
      email: '会社のメールアドレス',
      emailPlaceholder: 'you@company.co.jp',
      phone: '電話番号',
      phonePlaceholder: '03-1234-5678',
      situationLabel: '現在の状況をお聞かせください',
      situation: '現在の状況',
      situationOptions: [
        'ERPはまだ導入していない',
        '既存の基幹システムを使っている',
        'AI対応の仕組みへ切り替えたい',
      ],
      message: '最初に解決したい課題',
      messagePlaceholder: '生産計画、在庫精度、原価管理 など',
    },
    submit: 'デモを申し込む',
    submitting: '送信中...',
    success: 'デモのお申し込みを受け付けました。',
  },

  footer: {
    tagline:
      '予測型物流、工場テレメトリ、多通貨補助元帳、AI CRMを支える次世代の自律型ERPスイート。',
    columns: {
      modules: '製品モジュール',
      verticals: '対象業種',
      enterprise: '企業情報',
    },
    moduleLinks: [
      '請求業務の自動化',
      '工場管理IoT',
      '予測型物流',
      '経営向けCRM予測',
      'マルチテナントのDBセキュリティ',
    ],
    verticalLinks: [
      '製造・ロボティクス',
      'エネルギー・インフラ',
      '医療・医薬',
      '国際物流・輸送',
      'オムニチャネル小売',
    ],
    enterpriseLinks: [
      'Microsoft との連携',
      'セキュリティと稼働率',
      '技術デモのご予約',
      '採用・研究開発',
    ],
    rights: 'All rights reserved.',
    legal: ['プライバシーポリシー', '利用規約', 'トラストセンター'],
  },

  whatsapp: {
    label: 'WhatsAppで相談する',
    aria: 'WhatsAppでVGT ERP AIに連絡する（',
  },

  campaigns: {
    'first-time': {
      title: '製造業・流通業のはじめてのERP | VGT ERP AI',
      description:
        '製造業・流通業のためのはじめてのERP。表計算ソフト、QuickBooks、紙の運用を、在庫・購買・生産計画・会計がひとつになったシステムに置き換えます。',
      eyebrow: 'ERPをまだお持ちでない企業へ',
      headlineTop: '2年がかりの導入をせずに、',
      headlineAccent: 'はじめてのERPを',
      subhead:
        'まだ表計算ソフトやQuickBooks、紙で事業を回していませんか。VGT ERP AIは、製造、流通、在庫、購買、生産計画をひとつのAI搭載システムにまとめます。最初のモジュールは数年ではなく数週間で稼働します。',
      bullets: [
        '既存のERPは不要です',
        '表計算ソフトやQuickBooksから取り込めます',
        '最初のモジュールは2〜4週間で稼働',
      ],
      ctaLabel: '30分の無料相談を予約',
    },
    legacy: {
      title: '既存ERPをAIで刷新 | VGT ERP AI',
      description:
        'NetSuite、SAP Business One、Odooより導入しやすい選択肢。生産計画・在庫・購買・サプライチェーン・会計にまたがる既存ERPを、数年分のデータを打ち直すことなく置き換えます。',
      eyebrow: '既存の基幹システムを入れ替える企業へ',
      headlineTop: '記録するだけのERPを、',
      headlineAccent: '今こそ置き換える',
      subhead:
        '従来のERPは、すでに起きたことを記録します。VGT ERP AIは、生産計画、在庫、購買、サプライチェーン、会計にまたがって予測し、提案し、実行します。マスタと履歴もそのまま取り込むため、数年分のデータを打ち直す必要はありません。',
      bullets: [
        'マスタ・部品表・残高をそのまま移行',
        'SAP、Dynamics 365、NetSuiteとの連携',
        'モジュール単位の切り替えで一括移行は不要',
      ],
      ctaLabel: '移行相談を予約',
    },
  },

  home: {
    title: '製造業・流通業のためのAI搭載ERP | VGT ERP AI',
    description:
      '表計算ソフト、QuickBooks、紙の運用をAI搭載ERPに置き換え。製造業・流通業のための在庫、購買、生産計画、会計をひとつに。',
  },
};

export default ja;
