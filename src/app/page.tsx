import Link from "next/link";

const FEATURES = [
  {
    icon: "🧠",
    title: "발표 구조 자동 설계",
    desc: "AI가 주제를 분석하고 최적의 발표 흐름을 자동으로 설계합니다. 서론, 본론, 결론의 균형을 알아서 잡아줍니다.",
    color: "from-purple-500/20 to-purple-600/10",
    border: "border-purple-500/20",
    iconBg: "bg-purple-500/20",
  },
  {
    icon: "✍️",
    title: "슬라이드별 메시지 정리",
    desc: "슬라이드당 핵심 메시지 1개 원칙으로 명확하고 간결한 내용을 구성합니다. 발표자 노트도 자동 생성.",
    color: "from-cyan-500/20 to-cyan-600/10",
    border: "border-cyan-500/20",
    iconBg: "bg-cyan-500/20",
  },
  {
    icon: "🔍",
    title: "AI 품질 검증",
    desc: "생성 후 AI가 스스로 품질을 검증합니다. 85점 미만이면 자동으로 수정하고 재검증하는 루프를 실행합니다.",
    color: "from-emerald-500/20 to-emerald-600/10",
    border: "border-emerald-500/20",
    iconBg: "bg-emerald-500/20",
  },
  {
    icon: "📊",
    title: "수정 가능한 PPTX",
    desc: "이미지가 아닌 진짜 PowerPoint 요소로 생성합니다. 텍스트, 도형, 표 모두 파워포인트에서 바로 편집 가능.",
    color: "from-orange-500/20 to-orange-600/10",
    border: "border-orange-500/20",
    iconBg: "bg-orange-500/20",
  },
];

const PIPELINE_STEPS = [
  { step: "A", label: "analyzeBrief()", desc: "발표 목적 · 핵심 메시지 · 목차 분석" },
  { step: "B", label: "generateDeckSpec()", desc: "슬라이드별 JSON 구조 생성" },
  { step: "C", label: "critiqueDeckSpec()", desc: "7가지 항목 검증 · 점수 산출" },
  { step: "D", label: "reviseDeckSpec()", desc: "최대 3회 자동 수정 루프" },
  { step: "E", label: "renderPptx()", desc: "PptxGenJS로 .pptx 파일 변환" },
];

const TONE_DEMOS = [
  { label: "투자 제안", emoji: "💰" },
  { label: "포트폴리오", emoji: "🎨" },
  { label: "면접 발표", emoji: "🎯" },
  { label: "사내 보고", emoji: "💼" },
  { label: "친근한 공유", emoji: "😊" },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0D1117] text-white overflow-x-hidden">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800 bg-[#0D1117]/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">⚡</span>
            <span className="font-black text-lg tracking-tight">PPT Agent</span>
          </div>
          <Link
            href="/create"
            className="text-sm font-semibold px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 rounded-lg transition"
          >
            무료로 만들기
          </Link>
        </div>
      </nav>

      <section className="relative pt-32 pb-24 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-20 left-1/4 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-[400px] h-[400px] bg-purple-500/8 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto space-y-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-sm text-slate-400">
            <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            API Key 없이도 데모 PPT 다운로드 가능
          </div>

          <h1 className="text-5xl md:text-7xl font-black leading-tight tracking-tight">
            AI가 기획·검증·수정
            <br />
            <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
              PPT 자동 제작기
            </span>
          </h1>

          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            발표 주제와 대상만 입력하면, AI가 초안을 만들고 스스로 품질을 검증하며
            수정합니다. 결과물은 PowerPoint에서 바로 편집 가능한 진짜 .pptx 파일입니다.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/create"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold rounded-xl transition shadow-2xl shadow-cyan-500/20 text-lg"
            >
              <span>✨</span>
              무료로 PPT 만들기
              <span>→</span>
            </Link>
            <a
              href="#pipeline"
              className="inline-flex items-center gap-2 px-8 py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl transition border border-slate-700 text-lg"
            >
              작동 원리 보기
            </a>
          </div>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {TONE_DEMOS.map((t) => (
              <span
                key={t.label}
                className="text-sm px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-full text-slate-400"
              >
                {t.emoji} {t.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black mb-3">주요 기능</h2>
            <p className="text-slate-500">처음부터 끝까지 AI가 함께합니다</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className={`p-6 rounded-2xl border ${f.border} bg-gradient-to-br ${f.color} backdrop-blur`}
              >
                <div className={`w-12 h-12 ${f.iconBg} rounded-xl flex items-center justify-center text-2xl mb-4`}>
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pipeline" className="py-20 px-6 bg-slate-900/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black mb-3">AI 생성 파이프라인</h2>
            <p className="text-slate-500">5단계 자동화 파이프라인으로 품질을 보장합니다</p>
          </div>
          <div className="space-y-3">
            {PIPELINE_STEPS.map((p, i) => (
              <div
                key={p.step}
                className="flex items-center gap-4 p-4 bg-slate-800/60 rounded-xl border border-slate-700"
              >
                <div className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center font-black text-sm">
                  {p.step}
                </div>
                <div className="flex-1">
                  <code className="text-cyan-400 text-sm font-mono">{p.label}</code>
                  <p className="text-sm text-slate-500 mt-0.5">{p.desc}</p>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <div className="hidden md:block text-slate-600 text-lg">↓</div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-slate-800/40 rounded-xl border border-slate-700">
            <p className="text-sm text-slate-400 text-center">
              <span className="text-cyan-400 font-semibold">C → D 루프</span>:
              critiqueDeckSpec이 85점 미만이면 reviseDeckSpec을 실행하고 재검증합니다. 기본 2회, 최대 3회 반복.
            </p>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-black mb-3">사용 방법</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { num: "1", title: "발표 정보 입력", desc: "주제, 목적, 대상, 원하는 톤과 스타일을 선택하세요", icon: "📝" },
              { num: "2", title: "AI 자동 생성", desc: "AI가 초안 생성 → 검증 → 수정의 자동 루프를 실행합니다", icon: "🤖" },
              { num: "3", title: "PPTX 다운로드", desc: "수정 가능한 .pptx 파일을 바로 다운로드하세요", icon: "📥" },
            ].map((step) => (
              <div key={step.num} className="text-center p-6 bg-slate-800/40 rounded-2xl border border-slate-700">
                <div className="text-4xl mb-3">{step.icon}</div>
                <div className="text-sm text-slate-500 mb-1">Step {step.num}</div>
                <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                <p className="text-sm text-slate-500">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-gradient-to-b from-slate-900/0 to-slate-900/80">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <h2 className="text-4xl font-black">
            지금 바로
            <br />
            <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
              PPT를 만들어보세요
            </span>
          </h2>
          <p className="text-slate-400">API Key 없이도 데모 PPTX를 바로 다운로드할 수 있습니다</p>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 px-10 py-5 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-black rounded-2xl transition shadow-2xl shadow-cyan-500/30 text-xl"
          >
            <span>⚡</span>
            무료로 PPT 만들기
          </Link>
          <p className="text-xs text-slate-600">신용카드 불필요 · 회원가입 없음 · 즉시 다운로드</p>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span>⚡</span>
            <span className="font-bold">PPT Agent</span>
            <span className="text-slate-600 text-sm ml-2">AI 기반 PPT 자동 제작 서비스</span>
          </div>
          <p className="text-slate-600 text-sm">Built with Next.js · PptxGenJS · OpenAI</p>
        </div>
      </footer>
    </main>
  );
}
