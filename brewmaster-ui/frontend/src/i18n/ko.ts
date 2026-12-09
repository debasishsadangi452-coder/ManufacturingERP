import type { LandingContent } from './types';

/**
 * Korean landing copy.
 *
 * Written in 합쇼체 (formal polite, -습니다/-입니다) throughout — the register
 * Korean B2B buyers expect from a vendor site. 해요체 would read as too casual
 * for enterprise software.
 *
 * Industry terms use what Korean manufacturers actually use rather than
 * transliterated English: 자재명세서 (BOM), 발주점 (reorder point), 악성재고
 * (dead stock), 작업지시 (work order), 기초잔액 (opening balance), 설비종합효율
 * (OEE), 공급업체 / 거래처 (vendor / customer).
 *
 * Needs review by a native speaker before launch — register and honorifics
 * carry weight that a vocabulary check cannot catch.
 *
 * NOTE: `id` and `sectionId` values stay identical across every locale. They
 * are DOM anchors and React keys, not copy.
 */
export const ko: LandingContent = {
  meta: {
    localeName: '한국어',
    switchTo: 'View in English',
  },

  nav: {
    links: [
      { label: '홈', sectionId: 'home' },
      { label: '기능', sectionId: 'modules' },
      { label: 'AI 팀', sectionId: 'ai-team' },
      { label: '산업군', sectionId: 'industries' },
      { label: '자주 묻는 질문', sectionId: 'faq' },
    ],
    partnership: 'Microsoft 파트너십',
    contactSales: '문의하기',
  },

  hero: {
    headlinePrefix: 'AI가 이끄는 자율형',
    rotatingWords: [
      '제조업 ERP',
      '유통·재고 관리 ERP',
      '생산계획 엔진',
      '공급망 플랫폼',
      '실시간 경영관리',
    ],
    subhead:
      '제조, 유통, 재고, 구매, 생산계획을 하나의 AI 기반 ERP에서 운영하십시오. 스프레드시트나 QuickBooks로 관리하는 기업, 아직 ERP가 없는 기업, 그리고 기존 기간계 시스템을 교체하려는 기업을 위해 설계했습니다.',
    cta: '문의하기',
    dashboardAlt: '재고·구매·생산계획을 보여주는 VGT ERP AI 제조업 대시보드',
  },

  industryStrip: {
    eyebrow: '현장을 가진 모든 산업을 위해',
    industries: [
      '제조·로보틱스',
      '식품·음료',
      '섬유·의류',
      '화학·공정',
      '전자',
      '국제물류·운송',
      '유통·물류창고',
      '유통·상사',
      '의료·제약',
      '에너지·인프라',
    ],
  },

  startingPoints: {
    headline: '지금 어느 단계에 있든,',
    headlineAccent: '내딛는 한 걸음은 같습니다',
    subhead:
      'VGT ERP AI는 ERP를 전혀 도입하지 않은 기업에도, 데이터를 기록만 하는 ERP에 묶여 있는 기업에도 대응합니다.',
    playVideo: '영상 재생',
    pauseVideo: '영상 일시정지',
    muteVideo: '음소거',
    unmuteVideo: '음소거 해제',
  },

  problem: {
    headline: '지금 이런 방식으로 운영하고 있다면,',
    headlineAccent: '바로 그 문제를 위해 만들었습니다',
    subhead:
      '제조·유통 기업 대부분은 한 번의 큰 실패로 이익을 잃지 않습니다. 스프레드시트, QuickBooks, 연동되지 않는 시스템, 종이 문서, 메신저 수발주, 주문 누락, 재고 오차, 수기 입력이 쌓이며 매일 조용히 새어 나갑니다.',
    pains: [
      {
        id: 'spreadsheets',
        title: '스프레드시트가 원장 역할을 함',
        description:
          '재고, 주문, 원가가 담당자 한 명만 전체를 아는 파일에 들어 있고, 버전마다 내용이 조금씩 다릅니다.',
      },
      {
        id: 'quickbooks',
        title: '회계 시스템과 현장 시스템의 단절',
        description:
          '경리가 보는 숫자와 공장이 보는 숫자가 어긋나, 맞추는 데만 하루가 걸립니다.',
      },
      {
        id: 'paper',
        title: '종이로 돌아가는 현장',
        description:
          '작업지시서, 검사기록, 납품서가 종이로 남으면 데이터가 늦게 도착하거나, 빠지거나, 아예 오지 않습니다.',
      },
      {
        id: 'whatsapp',
        title: '메신저에 의존한 수발주',
        description:
          '거래처 주문과 공급업체 독촉이 대화방에 흩어져, 분쟁이 생겼을 때 근거가 남아 있지 않습니다.',
      },
      {
        id: 'missed-orders',
        title: '주문 누락과 중복 입력',
        description:
          '같은 주문을 견적·출하·청구에서 세 번 입력하고, 그중 하나는 결국 틀립니다.',
      },
      {
        id: 'inventory-errors',
        title: '아무도 못 잡는 재고 오차',
        description:
          '화면상의 재고와 실제 재고가 조금씩 벌어지다가, 결품으로 라인이 멈추거나 악성재고가 자금을 묶은 뒤에야 드러납니다.',
      },
    ],
  },

  whoItsFor: {
    eyebrow: '이런 기업을 위한 제품',
    headline: '현장을 운영하는',
    headlineAccent: '제조·유통 기업을 위해',
    subhead:
      '중견·중소 제조 및 유통 기업을 위한 제품입니다. 첫 ERP 도입이든, 기대에 못 미친 시스템의 교체든 모두 대응합니다. CFO, COO, 공장장, 구매·공급 책임자가 같은 시스템에서 각자 필요한 답을 얻도록 설계했습니다.',
    businesses: [
      {
        id: 'smb-manufacturing',
        title: '중견·중소 제조 기업',
        description:
          '스프레드시트로는 한계에 이르렀지만 2년짜리 도입 프로젝트는 감당할 수 없는 단일 공장·주문생산 현장에 적합합니다.',
      },
      {
        id: 'multi-plant',
        title: '복수 사업장·복수 법인 그룹',
        description:
          '여러 공장, 창고, 법인에 걸친 재고·원가·이익을 하나의 관점으로 보려는 기업에 적합합니다.',
      },
      {
        id: 'distribution',
        title: '유통·물류창고 사업자',
        description:
          '다거점 재고, 구매, 출하를 다루며 재고 정확도와 납기 준수가 곧 마진을 좌우하는 사업에 적합합니다.',
      },
    ],
  },

  whyVgt: {
    headline: '선택받는 여섯 가지 이유',
    headlineAccent: 'VGT ERP AI',
    reasons: [
      {
        id: 'native-ai',
        title: '덧붙인 AI가 아닌, 내장된 AI',
        description:
          '예측과 제안이 모든 모듈 안에 있습니다. 결국 열어보지 않게 되는 별도 분석 옵션이 아닙니다.',
      },
      {
        id: 'ask-anything',
        title: '회사에 관해 무엇이든 질문',
        description:
          '사내 AI 어시스턴트가 재고·마진·주문·설비에 관한 질문에 일상 언어 그대로 즉시 답합니다.',
      },
      {
        id: 'migrate-fresh',
        title: '이관도, 신규 도입도',
        description:
          '기존 ERP에서 기준정보와 이력을 가져올 수도, ERP 없이 새로 시작할 수도 있습니다. 두 경로 모두 빠르게 가동됩니다.',
      },
      {
        id: 'weeks-to-value',
        title: '몇 년이 아니라 몇 주 만에 성과를',
        description:
          '모듈 단위로 도입하므로, 나머지를 설정하는 동안 첫 모듈이 이미 성과를 냅니다.',
      },
      {
        id: 'cost-visible',
        title: '눈에 보이는 비용',
        description:
          '매입단가 변동, 유휴설비, 초과근무, 악성재고를 원시 데이터가 아닌 금액 환산 개선 기회로 제시합니다.',
      },
      {
        id: 'anomaly-watch',
        title: '이상·부정 상시 감시',
        description:
          '비정상 전표, 중복 청구, 소비량 급증을 손실이 되기 전에 감지해 알립니다.',
      },
    ],
  },

  erpComparison: {
    headline: '일반 ERP는 기록합니다.',
    headlineAccent: 'ERP AI는 판단합니다.',
    subhead: '같은 업무 기반이라도, 돌아오는 성과는 완전히 다릅니다.',
    traditionalLabel: '기존 ERP',
    aiLabel: 'VGT ERP AI',
    traditionalFeatures: [
      '업무 데이터를 저장하고 정리함',
      '업무 프로세스를 표준화함',
      '운영 보고서를 생성함',
      '데이터 해석은 사용자에게 맡김',
      '이미 발생한 사건에 사후 대응함',
      '수작업 분석에 크게 의존함',
      '모듈 개선이 느리고 경직됨',
      '부서별로 단절된 가시성',
    ],
    aiFeatures: [
      '자사 데이터로 지속 학습함',
      '수요와 사업 흐름을 예측함',
      '최적의 의사결정을 제안함',
      '반복 업무를 자동화함',
      '이상과 부정을 감지함',
      '원가 절감 기회를 찾아냄',
      '생산과 재고를 최적화함',
      '경영 판단을 AI 인사이트로 지원함',
    ],
    matrixHeaders: { area: '평가 항목', traditional: '기존 ERP', vgt: 'VGT ERP AI' },
    matrix: [
      { area: '생산성', traditional: '보통', vgt: '매우 높음' },
      { area: '자동화', traditional: '제한적', vgt: '광범위' },
      { area: '의사결정 속도', traditional: '수 시간~수 일', vgt: '수 분~수 초' },
      { area: '예측 정확도', traditional: '보통', vgt: '높음' },
      { area: '원가 절감', traditional: '제한적', vgt: '큼' },
      { area: '고객 경험', traditional: '표준적', vgt: '개인화·선제적' },
      { area: '경영진 지원', traditional: '보고서', vgt: 'AI 제안' },
      { area: '투자 회수', traditional: '2~4년', vgt: '12~24개월' },
    ],
  },

  oneScreen: {
    headline: '사업 전체를,',
    headlineAccent: '하나의 지능형 화면에서',
    subhead:
      '메뉴를 뒤지거나 보고서가 나오길 기다릴 필요가 없습니다. 관제 화면이 지금 무슨 일이 일어나는지, 그리고 AI가 다음에 무엇을 권하는지 함께 보여줍니다.',
    imageAlt: '교대 계획·생산성 분석·역량별 배치를 보여주는 VGT ERP AI 인력관리 대시보드',
    features: [
      {
        id: 'ai-first',
        title: 'AI를 전제로 한 화면 구성',
        description: '생산, 재고, 구매, 품질, 수요 등 모든 모듈에 지능이 내장되어 있습니다.',
      },
      {
        id: 'live-picture',
        title: '실시간 운영 현황',
        description: 'OEE, 납기 준수율, 품질 합격률, 설비 가동률을 초 단위로 갱신합니다.',
      },
      {
        id: 'act-now',
        title: '화면에서 바로 실행',
        description: '작업지시 발행, 수요예측 실행, 구매 승인까지 같은 화면에서 끝납니다.',
      },
    ],
  },

  rollout: {
    eyebrow: '도입 진행 방식',
    headline: '몇 년이 아니라,',
    headlineAccent: '몇 주 만에 가동',
    subhead: '도입 중에도 현장이 멈추지 않도록 단계적으로 진행합니다.',
    steps: [
      {
        step: '1단계',
        title: '30분 현황 파악',
        description:
          '스프레드시트, 기존 ERP, 종이 등 현재의 업무 흐름을 정리하고 시간·재고·마진이 새는 지점을 짚어냅니다.',
      },
      {
        step: '2단계',
        title: '기준정보와 데이터 정비',
        description:
          '품목, 자재명세서, 공급업체, 거래처, 기초잔액을 가져와 검증합니다. 과거 이력을 다시 입력할 필요가 없습니다.',
      },
      {
        step: '3단계',
        title: '모듈 단위 가동',
        description:
          '가장 부담이 큰 모듈부터 가동하고, 나머지를 설정하는 동안 성과를 내기 시작합니다.',
      },
      {
        step: '4단계',
        title: 'AI 효과의 누적',
        description:
          '예측이 정교해지고, 이상이 자동으로 잡히며, 담당자가 보고서를 열기 전에 AI가 먼저 답합니다.',
      },
    ],
  },

  coreModules: {
    headline: '핵심 업무 전 영역에,',
    headlineAccent: '지능을 내장',
    subhead:
      '열 개의 도구를 이어 붙인 것이 아닙니다. 하나의 데이터 모델, 하나의 AI, 하나의 로그인으로 사업 전체를 다룹니다.',
    modules: [
      { id: 'production', title: '생산관리', description: 'AI 기반 생산계획 최적화, 실시간 OEE, 라인 정지 전 병목 예측.' },
      { id: 'inventory', title: '재고관리', description: '수요 연동 재고 수준, 발주점 자동 설정, 악성재고 억제.' },
      { id: 'purchase', title: '구매관리', description: '공급업체 평가, 가격 변동 알림, AI 기반 발주 수량 제안.' },
      { id: 'sales-crm', title: '영업·CRM', description: '견적부터 출하까지 하나의 흐름으로, 수주 확률과 재발주 시점까지 제시.' },
      { id: 'quality', title: '품질관리', description: '검사 계획, 불량 분석, 근본 원인 패턴 자동 도출.' },
      { id: 'maintenance', title: '설비보전', description: '설비 데이터와 정비 이력 패턴으로 고장 사전 감지.' },
      { id: 'logistics', title: '출하·물류', description: '적재 계획, 납기 확약, 주문 단위 운송비 가시화.' },
      { id: 'workforce', title: '인력관리', description: '교대 계획, 생산성 분석, 역량 기반 인력 배치.' },
      { id: 'finance', title: '재무·원가', description: '실시간 원가, 마진 누수 감지, 현금흐름 예측. QuickBooks 초기 설정과 동기화도 지원.' },
      { id: 'ai-chatbot', title: 'AI 어시스턴트', description: '재고·마진·주문·설비에 관해 일상 언어로 바로 질문할 수 있습니다.' },
    ],
  },

  featureTabs: {
    headline: '멈추지 않는 현장을 위해.',
    subhead: '청구 업무 자동화와 공장 관리가 하나의 체계로 맞물려 돌아갑니다.',
    ctaPrefix: '문의하기:',
    blocks: [
      {
        id: 'billing',
        moduleName: '청구 업무 자동화',
        title: '사람 손을 거치지 않는 보조원장 연동 청구',
        description:
          '대량 청구 처리를 실시간 세액 계산, 환헤지, ERP 보조원장 즉시 반영까지 포함해 자동화합니다.',
        highlights: [
          '140개 이상 통화의 환산 원장 자동 생성',
          'ISO·SOC2 감사에 대응하는 증적 관리',
          '1초 미만의 차이 감지 및 해소',
        ],
      },
      {
        id: 'plant',
        moduleName: '공장 관리',
        title: '산업용 IoT 실시간 계측 및 제어',
        description:
          '제조 현장, 자동화 로봇, 조립 라인을 예측 AI에 직접 연결해 설비종합효율(OEE)을 극대화합니다.',
        highlights: [
          '48시간 전 설비 고장 예지 알림',
          '에너지 소비의 동적 최적화',
          '재고 보충 자동 트리거',
        ],
      },
    ],
  },

  aiAgents: [
    {
      id: 'plant_manager',
      name: 'AI 공장장',
      tagline: '어느 생산 라인이 적자인지 즉시 파악',
      role: '경영진을 위한 전사 에이전트. 모든 부서를 아우르며 부서 간 질문에 답합니다.',
      prompts: ['적자인 생산 라인은 어디인가요?', '공장 전체 현황을 알려주세요'],
    },
    {
      id: 'procurement',
      name: 'AI 구매 담당',
      tagline: '재고 30% 절감 — 필요한 만큼만, 최적의 공급업체에서',
      role: '재고 부족을 감지하고 최적의 공급업체를 추천하며, 원클릭 승인용 발주서를 준비합니다.',
      prompts: ['앰버 유리병 5000개 발주해줘', '지금 재발주해야 할 품목은?'],
    },
    {
      id: 'finance',
      name: 'AI 재무 담당',
      tagline: '다음 달 현금흐름을 미리 예측',
      role: 'AI CFO로서 현금흐름 예측, 예산 건전성, 비용 관리를 언제든 제시합니다.',
      prompts: ['다음 달 현금흐름은 어떻게 되나요?', '재무 현황을 요약해주세요'],
    },
    {
      id: 'maintenance',
      name: 'AI 보전 담당',
      tagline: '설비 고장을 12일 전에 예측',
      role: '예방보전에서 예지보전으로. 고장을 예측하고 정비 일정을 자동으로 잡습니다.',
      prompts: ['곧 고장날 설비는 무엇인가요?', '설비 상태를 보여주세요'],
    },
    {
      id: 'planner',
      name: 'AI 생산계획 담당',
      tagline: '"ABC사 주문을 금요일까지 끝낼 수 있나"에 몇 초 만에 답변',
      role: '설비 여유, 인력, 원자재, 초과근무를 확인해 실현 가능 여부를 즉시 판정합니다.',
      prompts: ['콜라 5000개를 금요일까지 만들 수 있나요?', '지금 라인에서 무엇이 돌고 있나요?'],
    },
    {
      id: 'quality',
      name: 'AI 품질 담당',
      tagline: '불량률이 높은 라인을 찾아 원인에서 차단',
      role: 'AI 품질 검사자로서 불량 집중 구간, 추세, 작업자별 실적을 제시합니다.',
      prompts: ['불량률이 가장 높은 라인은?', '주요 불량 유형은 무엇인가요?'],
    },
    {
      id: 'sales',
      name: 'AI 영업 어시스턴트',
      tagline: '조용히 떠나는 거래처를 놓치지 않음',
      role: '거래가 끊긴 거래처를 찾아내고, 미처리 주문을 추적하며, 신규 수주를 몇 초 만에 등록합니다.',
      prompts: ['90일 동안 주문이 없는 거래처는?'],
    },
  ],

  aiTeam: {
    eyebrow: '자율형 AI 인력',
    headline: '당신의',
    headlineAccent: 'AI 팀',
    subhead:
      '공장 운영, 재무, 품질, 구매, 보전, 생산, 영업 등 7개 영역에서 전문화된 7개의 AI 코파일럿이 24시간 가동됩니다.',
    imageAlt: '생산·재고·구매·재무 전반에서 가동되는 VGT ERP AI의 AI 에이전트',
  },

  industries: {
    eyebrow: '복잡한 산업에 맞춰',
    headline: '실제로 만드는 산업을',
    headlineAccent: '위해 설계',
  },

  industryGrid: {
    eyebrow: '대상 산업군',
    headline: '복잡한 산업에 맞춰 설계.',
    subhead:
      '엄격한 규제 대응, 대용량 처리, 기존 ERP 이관에 맞춘 산업별 AI 모듈을 미리 준비해 두었습니다.',
    items: [
      { id: 'manufacturing', name: '제조·로보틱스', statLabel: 'OEE 가동률', description: '조립 공정 자동 계측, 예지 기반 부품 조달, 로봇 셀 최적화.' },
      { id: 'energy', name: '에너지·인프라', statLabel: '계통 부하 변동', description: '스마트 미터 동기화, 재생에너지 부하 평준화, 자산 수명 모델링.' },
      { id: 'healthcare', name: '의료·제약', statLabel: '이력 추적', description: 'HIPAA 준수 콜드체인 계측, 임상시험 공급망, 이력 추적 관리.' },
      { id: 'logistics', name: '국제물류·항만', statLabel: '적하목록 동기화 시간', description: '복합운송 경로 계획, 통관 자동화, 컨테이너 동태 관리.' },
      { id: 'retail', name: '옴니채널 유통·이커머스', statLabel: '재고 정확도', description: '재고 보조원장 통합, AI 기반 가격 최적화, 공급업체 자동 발주.' },
      { id: 'finance', name: '금융·기업재무', statLabel: '일일 대사 건수', description: '다법인 연결원장, 실시간 자금 포지션, 세무 보고 자동화.' },
    ],
  },

  microsoft: {
    eyebrow: 'MICROSOFT 전략적 코셀 얼라이언스',
    marketplaceLabel: 'MARKETPLACE',
    marketplaceValue: 'IP 코셀 지원',
    headline: 'Microsoft Azure·Dynamics 365와의 긴밀한 연동.',
    body: '기존 Azure 구독 안에 VGT ERP AI를 그대로 배포할 수 있습니다. Dynamics 365 Business Central, Power BI 텔레메트리, Azure OpenAI Service를 데이터 반출 부담 없이 연결합니다.',
    imageAlt: 'Microsoft Dynamics 365와 Azure AI를 함께 사용하는 VGT ERP AI 운영 책임자',
  },

  faq: {
    eyebrow: '자주 묻는 질문',
    headline: 'VGT ERP AI에 대해',
    headlineAccent: '알아두실 내용',
    subhead:
      '스프레드시트와 QuickBooks에서 벗어나려는 첫 ERP 도입 기업, 기존 시스템 교체를 검토하는 기업, 그리고 그 뒤에 이어지는 기술·규정 준수·도입 관련 질문에 답해 드립니다.',
    supportTitle: '개별 구성에 대해 상담이 필요하신가요?',
    supportBody: '담당 솔루션 아키텍트와 보안 엔지니어가 직접 상담해 드립니다.',
    supportCta: '엔지니어와 상담하기',
    items: [
      {
        id: 'faq-no-erp',
        question: 'ERP를 아직 도입하지 않은 제조 기업에는 어떤 ERP가 적합한가요?',
        answer:
          '스프레드시트, QuickBooks, 종이, 메신저로 운영 중이라면 지금 가진 데이터를 그대로 가져와 단계적으로 가동할 수 있는 ERP가 적합합니다. VGT ERP AI는 기존 ERP를 전제하지 않습니다. 품목, 자재명세서, 공급업체, 거래처, 기초잔액을 가져온 뒤 가장 부담이 큰 모듈을 2~4주 만에 가동하고, 그동안 나머지를 설정합니다.',
      },
      {
        id: 'faq-spreadsheets',
        question: '스프레드시트와 QuickBooks를 하나의 시스템으로 대체할 수 있나요?',
        answer:
          '가능합니다. 재고, 구매, 생산계획, 영업, 출하, 재무가 하나의 시스템에서 돌아가므로 같은 주문을 세 번 입력할 필요가 없습니다. 재무 모듈은 QuickBooks 초기 설정과 동기화를 지원하므로 기존 회계 이력을 버리거나 수년 치 데이터를 다시 입력하지 않아도 됩니다.',
      },
      {
        id: 'faq-alternative',
        question: 'NetSuite, SAP Business One, Odoo보다 도입하기 쉬운 대안이 있나요?',
        answer:
          'VGT ERP AI는 수년에 걸친 도입을 피하려는 기업을 위해 더 가벼운 대안으로 설계했습니다. 파일럿 도입은 2~4주, 투자 회수도 2~4년이 아닌 12~24개월이 기준입니다. AI 예측, 이상 감지, 제안은 별도 분석 제품이 아니라 각 모듈에 기본 내장되어 있습니다.',
      },
      {
        id: 'faq-ai-native',
        question: 'AI가 내장된 ERP는 AI를 덧붙인 기존 ERP와 무엇이 다른가요?',
        answer:
          '기존 ERP는 데이터를 쌓고 프로세스를 표준화하며 보고서를 내놓은 뒤, 해석은 사용자에게 맡깁니다. VGT ERP AI는 수요를 예측하고 발주 수량을 제안하며 이상을 짚어내고, 지금 작업 중인 모듈 안에서 일상 언어 질문에 답합니다. 그 결과 판단에 걸리는 시간이 수 시간에서 수 분으로 줄어듭니다.',
      },
      {
        id: 'faq-1',
        question: '기존 SAP나 Microsoft Dynamics와는 어떻게 연동되나요?',
        answer:
          'SAP S/4HANA, Microsoft Dynamics 365, Oracle NetSuite, Salesforce용 양방향 데이터 커넥터를 기본 제공합니다. 데이터를 외부로 내보내지 않는 미들웨어가 Kafka 이벤트 스트림을 통해 보조원장과 텔레메트리를 10밀리초 미만의 지연으로 동기화합니다.',
      },
      {
        id: 'faq-2',
        question: '보안, 규정 준수, 암호화 수준은 어떻게 되나요?',
        answer:
          '전용 데이터베이스 노드, 자체 키를 사용하는 저장 시 AES-256 암호화(BYOK), 전송 구간 TLS 1.3을 지원하며 ISO-27001, SOC2 Type II, HIPAA, GDPR을 준수합니다.',
      },
      {
        id: 'faq-3',
        question: '자사 프라이빗 클라우드나 하이브리드 환경에서도 운영할 수 있나요?',
        answer:
          '가능합니다. Microsoft Azure, AWS, Google Cloud Platform 또는 온프레미스 하이브리드 Kubernetes(Azure Arc / Anthos)에 배포할 수 있으며, 오프라인 상황에서도 엣지 측 텔레메트리를 유지합니다.',
      },
      {
        id: 'faq-4',
        question: '복수 공장을 운영하는 기업의 도입 기간은 어느 정도인가요?',
        answer:
          '산업별 데이터 모델을 미리 준비해 두었기 때문에 표준 파일럿 도입은 2~4주가 소요됩니다. 전사·다지역 확산은 보통 60~90일 안에 마무리됩니다.',
      },
      {
        id: 'faq-5',
        question: '가동률과 지원 보장 범위를 알려주세요.',
        answer:
          '99.999%의 SLA 가동률을 보장하며, 연중무휴 24시간 전담 고객성공팀, Slack·Teams를 통한 엔지니어 직접 연결, P1 장애에 대한 15분 이내 초동 대응을 제공합니다.',
      },
    ],
  },

  contact: {
    headline: '우리 회사 숫자가 AI로 움직이는 모습을 확인하십시오',
    bullets: [
      'ERP를 이미 쓰고 계셔도, 아직 없으셔도 이용하실 수 있습니다',
      '상담 후 도입 계획과 투자 대비 효과 추정치를 드립니다',
    ],
    fields: {
      name: '성함',
      namePlaceholder: '홍길동',
      company: '회사명',
      companyPlaceholder: '주식회사 VGT',
      email: '회사 이메일',
      emailPlaceholder: 'you@company.co.kr',
      phone: '연락처',
      phonePlaceholder: '02-1234-5678',
      situationLabel: '현재 상황을 알려주세요',
      situation: '현재 상황',
      situationOptions: [
        'ERP를 아직 도입하지 않았습니다',
        '기존 기간계 시스템을 사용 중입니다',
        'AI 기반 체계로 전환하려 합니다',
      ],
      message: '가장 먼저 해결하고 싶은 과제',
      messagePlaceholder: '생산계획, 재고 정확도, 원가 관리 등',
    },
    submit: '데모 신청하기',
    submitting: '전송 중...',
    success: '데모 신청이 접수되었습니다.',
  },

  footer: {
    tagline:
      '예측형 물류, 공장 텔레메트리, 다통화 보조원장, AI CRM을 지원하는 차세대 자율형 ERP 스위트.',
    columns: {
      modules: '제품 모듈',
      verticals: '대상 산업군',
      enterprise: '기업 정보',
    },
    moduleLinks: [
      '청구 업무 자동화',
      '공장 관리 IoT',
      '예측형 물류',
      '경영진용 CRM 예측',
      '멀티테넌트 DB 보안',
    ],
    verticalLinks: [
      '제조·로보틱스',
      '에너지·인프라',
      '의료·제약',
      '국제물류·운송',
      '옴니채널 유통',
    ],
    enterpriseLinks: [
      'Microsoft 파트너십',
      '보안 및 가동률',
      '기술 데모 예약',
      '채용·연구개발',
    ],
    rights: 'All rights reserved.',
    legal: ['개인정보처리방침', '이용약관', '트러스트 센터'],
  },

  whatsapp: {
    label: 'WhatsApp으로 문의',
    aria: 'WhatsApp으로 VGT ERP AI에 문의하기 (',
  },

  campaigns: {
    'first-time': {
      title: '제조·유통 기업의 첫 ERP | VGT ERP AI',
      description:
        '제조·유통 기업을 위한 첫 ERP. 스프레드시트, QuickBooks, 종이 문서를 재고·구매·생산계획·재무가 하나로 묶인 시스템으로 대체하십시오.',
      eyebrow: '아직 ERP가 없는 기업을 위해',
      headlineTop: '2년짜리 프로젝트 없이,',
      headlineAccent: '첫 ERP를 시작하십시오',
      subhead:
        '아직 스프레드시트나 QuickBooks, 종이로 사업을 운영하고 계십니까. VGT ERP AI는 제조, 유통, 재고, 구매, 생산계획을 하나의 AI 기반 시스템으로 묶습니다. 첫 모듈은 몇 년이 아니라 몇 주 만에 가동됩니다.',
      bullets: [
        '기존 ERP가 없어도 시작할 수 있습니다',
        '스프레드시트나 QuickBooks에서 가져올 수 있습니다',
        '첫 모듈은 2~4주 만에 가동',
      ],
      ctaLabel: '30분 상담 예약하기',
    },
    legacy: {
      title: '기존 ERP를 AI로 교체 | VGT ERP AI',
      description:
        'NetSuite, SAP Business One, Odoo보다 도입하기 쉬운 대안. 생산계획·재고·구매·공급망·재무에 걸친 기존 ERP를 수년 치 데이터를 다시 입력하지 않고 교체하십시오.',
      eyebrow: '기존 기간계 시스템을 교체하는 기업을 위해',
      headlineTop: '기록만 하는 ERP를,',
      headlineAccent: '이제 교체하십시오',
      subhead:
        '기존 ERP는 이미 일어난 일을 기록합니다. VGT ERP AI는 생산계획, 재고, 구매, 공급망, 재무 전반에서 예측하고, 제안하고, 실행합니다. 기준정보와 이력도 그대로 가져오므로 수년 치 데이터를 다시 입력할 필요가 없습니다.',
      bullets: [
        '기준정보·자재명세서·잔액을 그대로 이관',
        'SAP, Dynamics 365, NetSuite 연동',
        '모듈 단위 전환으로 일괄 전환 불필요',
      ],
      ctaLabel: '이관 상담 예약하기',
    },
  },

  home: {
    title: '제조·유통 기업을 위한 AI 기반 ERP | VGT ERP AI',
    description:
      '스프레드시트, QuickBooks, 종이 문서를 AI 기반 ERP로 대체하십시오. 제조·유통 기업을 위한 재고, 구매, 생산계획, 재무를 하나로.',
  },
};

export default ko;
