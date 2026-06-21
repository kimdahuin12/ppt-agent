import type { DeckSpec, BriefAnalysis, BriefInput } from "@/types/deck";

export function getSampleDeck(brief: BriefInput, analysis: BriefAnalysis): DeckSpec {
  const isKo = brief.language === "ko";
  const topic = brief.topic || (isKo ? "AI 기반 SaaS 제품" : "AI-Powered SaaS Product");

  const slides: DeckSpec["slides"] = [
    {
      slideNumber: 1,
      slideType: "title",
      title: topic,
      subtitle: isKo ? brief.purpose : brief.purpose,
      keyMessage: analysis.coreMessage,
      visualType: "none",
      speakerNote: isKo
        ? "청중에게 인사하고 발표 목적을 간략히 소개하세요."
        : "Greet the audience and briefly introduce the purpose.",
      layoutHint: "centered",
    },
    {
      slideNumber: 2,
      slideType: "agenda",
      title: isKo ? "발표 순서" : "Agenda",
      keyMessage: isKo ? "오늘 다룰 내용을 먼저 확인하겠습니다" : "Let's preview what we'll cover today",
      bullets: analysis.suggestedOutline.slice(0, 5),
      visualType: "numbered-list",
      speakerNote: isKo
        ? "각 섹션에 소요되는 시간을 언급하면 좋습니다."
        : "Mention the time for each section.",
    },
    {
      slideNumber: 3,
      slideType: "content",
      title: isKo ? "배경 및 현황" : "Background & Current State",
      keyMessage: analysis.keyPoints[0] ?? (isKo ? "현재 상황을 정확히 파악해야 합니다" : "We need to understand the current situation"),
      bullets: [
        analysis.keyPoints[0] ?? (isKo ? "핵심 포인트 1" : "Key Point 1"),
        analysis.keyPoints[1] ?? (isKo ? "핵심 포인트 2" : "Key Point 2"),
        analysis.keyPoints[2] ?? (isKo ? "핵심 포인트 3" : "Key Point 3"),
      ],
      visualType: "bullet-list",
      speakerNote: isKo ? "구체적인 데이터나 예시를 함께 언급하세요." : "Mention specific data or examples.",
    },
    {
      slideNumber: 4,
      slideType: "stats",
      title: isKo ? "핵심 지표" : "Key Metrics",
      keyMessage: isKo ? "데이터가 말해주는 기회의 크기" : "The size of opportunity the data reveals",
      visualType: "stats-block",
      stats: [
        { label: isKo ? "시장 규모" : "Market Size", value: "$2.4B", description: isKo ? "2024년 글로벌" : "2024 Global" },
        { label: isKo ? "성장률" : "Growth Rate", value: "34%", description: isKo ? "연간 성장" : "Annual Growth" },
        { label: isKo ? "대상 고객" : "Target Customers", value: "10M+", description: isKo ? "잠재 사용자" : "Potential Users" },
      ],
      speakerNote: isKo ? "각 수치의 출처를 언급하면 신뢰도가 올라갑니다." : "Mentioning sources increases credibility.",
    },
    {
      slideNumber: 5,
      slideType: "content",
      title: isKo ? "핵심 솔루션" : "Core Solution",
      keyMessage: analysis.keyPoints[2] ?? (isKo ? "우리의 접근 방법은 차별화되어 있습니다" : "Our approach is differentiated"),
      bullets: [
        isKo ? "문제를 정확히 파악한 솔루션 설계" : "Solution designed with precise problem understanding",
        isKo ? "검증된 기술 스택과 방법론 적용" : "Applying proven technology stack and methodology",
        isKo ? "사용자 중심의 직관적인 경험 제공" : "Providing user-centered intuitive experience",
        isKo ? "확장 가능한 아키텍처 기반" : "Built on scalable architecture",
      ],
      visualType: "bullet-list",
      speakerNote: isKo ? "경쟁사 대비 차별점을 강조하세요." : "Emphasize differentiation from competitors.",
    },
    {
      slideNumber: 6,
      slideType: "comparison",
      title: isKo ? "기존 방식 vs 우리 솔루션" : "Traditional vs Our Solution",
      keyMessage: isKo ? "명확한 차별점이 우리의 경쟁력입니다" : "Clear differentiation is our competitive advantage",
      visualType: "two-column",
      tableData: {
        headers: [isKo ? "기존 방식" : "Traditional", isKo ? "우리 솔루션" : "Our Solution"],
        rows: [
          [isKo ? "수동 처리, 높은 비용" : "Manual process, high cost", isKo ? "AI 자동화, 비용 절감" : "AI automation, cost reduction"],
          [isKo ? "느린 속도" : "Slow speed", isKo ? "실시간 처리" : "Real-time processing"],
          [isKo ? "제한적 확장성" : "Limited scalability", isKo ? "무제한 확장" : "Unlimited scaling"],
        ],
      },
    },
    {
      slideNumber: 7,
      slideType: "timeline",
      title: isKo ? "실행 로드맵" : "Execution Roadmap",
      keyMessage: isKo ? "단계적 실행으로 리스크를 최소화합니다" : "Minimize risk through phased execution",
      bullets: [
        isKo ? "Phase 1: 기반 구축 (1-3개월)" : "Phase 1: Foundation (Month 1-3)",
        isKo ? "Phase 2: 핵심 기능 개발 (4-6개월)" : "Phase 2: Core Development (Month 4-6)",
        isKo ? "Phase 3: 시장 출시 및 검증 (7-9개월)" : "Phase 3: Market Launch & Validation (Month 7-9)",
        isKo ? "Phase 4: 스케일업 (10-12개월)" : "Phase 4: Scale-up (Month 10-12)",
      ],
      visualType: "timeline",
    },
    {
      slideNumber: 8,
      slideType: "content",
      title: isKo ? "기대 효과" : "Expected Impact",
      keyMessage: analysis.keyPoints[3] ?? (isKo ? "측정 가능한 성과를 보장합니다" : "We guarantee measurable outcomes"),
      bullets: [
        isKo ? "운영 효율 40% 향상" : "40% improvement in operational efficiency",
        isKo ? "비용 절감 30%" : "30% cost reduction",
        isKo ? "사용자 만족도 크게 향상" : "Significant improvement in user satisfaction",
        isKo ? "6개월 내 ROI 달성" : "ROI achievement within 6 months",
      ],
      visualType: "bullet-list",
    },
    {
      slideNumber: 9,
      slideType: "content",
      title: isKo ? "다음 단계" : "Next Steps",
      keyMessage: analysis.presentationGoal,
      bullets: [
        isKo ? "파일럿 프로그램 참여 신청" : "Apply for pilot program",
        isKo ? "상세 기술 미팅 일정 조율" : "Schedule detailed technical meeting",
        isKo ? "계약 조건 검토 및 협의" : "Review and negotiate contract terms",
      ],
      visualType: "numbered-list",
      speakerNote: isKo
        ? "청중에게 명확한 행동을 요청하세요. CTA가 명확해야 합니다."
        : "Ask the audience for clear action. CTA must be clear.",
    },
    {
      slideNumber: 10,
      slideType: "closing",
      title: isKo ? "감사합니다" : "Thank You",
      subtitle: isKo ? "질문이 있으시면 언제든지 말씀해 주세요" : "Please feel free to ask any questions",
      keyMessage: analysis.coreMessage,
      visualType: "none",
      speakerNote: isKo ? "연락처 정보를 공유하고 질의응답 시간을 가지세요." : "Share contact information and have Q&A.",
    },
  ];

  const targetCount = Math.min(Math.max(brief.slideCount, 3), 20);
  const finalSlides = slides.slice(0, targetCount);
  if (finalSlides[finalSlides.length - 1]?.slideType !== "closing") {
    const closingSlide = slides[slides.length - 1];
    if (closingSlide) {
      closingSlide.slideNumber = finalSlides.length + 1;
      finalSlides.push(closingSlide);
    }
  }

  finalSlides.forEach((slide, i) => {
    slide.slideNumber = i + 1;
  });

  return {
    title: topic,
    purpose: brief.purpose,
    targetAudience: brief.audience,
    tone: brief.tone,
    designStyle: brief.designStyle,
    language: brief.language,
    totalSlides: finalSlides.length,
    generatedAt: new Date().toISOString(),
    slides: finalSlides,
  };
}
