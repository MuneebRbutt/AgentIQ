// The login page's illustration: how one customer message is routed through AgentIQ
// (understanding, the specialist agents, the reply), drawn as a switchboard with pulses
// travelling along the lines. Decorative; the motion stops for reduced-motion users.

const AGENTS = [
  { label: 'Booking', y: 92, color: 'var(--series-1)' },
  { label: 'Knowledge', y: 172, color: 'var(--series-2)' },
  { label: 'Sentiment', y: 252, color: 'var(--series-3)' },
  { label: 'Follow-up', y: 332, color: 'var(--series-4)' },
]

const MID_Y = 212

function Node({ x, y, w, label, sub, accent }: { x: number; y: number; w: number; label: string; sub?: string; accent?: string }) {
  return (
    <g transform={`translate(${x} ${y - 22})`}>
      <rect width={w} height="44" rx="12" fill="#12302c" stroke="rgb(255 255 255 / 0.1)" />
      {accent && <circle cx="18" cy="22" r="4.5" fill={accent} />}
      <text x={accent ? 32 : w / 2} y={sub ? 19 : 26.5} textAnchor={accent ? 'start' : 'middle'} fill="#e6f4f1" fontSize="13" fontWeight="600">
        {label}
      </text>
      {sub && (
        <text x={accent ? 32 : w / 2} y="33" textAnchor={accent ? 'start' : 'middle'} fill="#8fb5ae" fontSize="10.5">
          {sub}
        </text>
      )}
    </g>
  )
}

function curve(x1: number, y1: number, x2: number, y2: number) {
  const mid = (x1 + x2) / 2
  return `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`
}

export function Switchboard() {
  const lines: { d: string; delay: number; color?: string }[] = [
    { d: `M150 ${MID_Y} H222`, delay: 0 },
    ...AGENTS.flatMap((agent, index) => [
      { d: curve(342, MID_Y, 392, agent.y), delay: 0.6 + index * 0.12, color: agent.color },
      { d: curve(532, agent.y, 584, MID_Y), delay: 1.4 + index * 0.12, color: agent.color },
    ]),
  ]

  return (
    <div aria-hidden className="relative hidden overflow-hidden bg-[#0a1f1c] lg:flex lg:flex-col lg:justify-center">
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:32px_32px]" />
      <div className="relative mx-auto w-full max-w-2xl px-10">
        <p className="max-w-md text-[26px] leading-tight font-semibold tracking-[-0.02em] text-[#e6f4f1]">
          Every customer message, understood and routed to the right specialist.
        </p>
        <p className="mt-3 max-w-md text-sm leading-6 text-[#8fb5ae]">
          AgentIQ reads what the caller wants, runs the agents that can help, and answers in seconds. You watch every step from here.
        </p>
        <svg viewBox="0 0 700 424" className="mt-10 w-full" style={{ ['--series-1' as string]: '#338ced', ['--series-2' as string]: '#e76624', ['--series-3' as string]: '#00a888', ['--series-4' as string]: '#d28e05' }}>
          <style>{`
            .sb-pulse { stroke-dasharray: 14 400; stroke-dashoffset: 414; animation: sb-run 3.2s cubic-bezier(.4,0,.2,1) infinite; }
            @keyframes sb-run { 0% { stroke-dashoffset: 414 } 55%, 100% { stroke-dashoffset: 0 } }
            @media (prefers-reduced-motion: reduce) { .sb-pulse { animation: none; stroke-dasharray: none; opacity: .5 } }
          `}</style>
          {lines.map((line, index) => (
            <g key={index}>
              <path d={line.d} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="1.5" />
              <path className="sb-pulse" d={line.d} fill="none" stroke={line.color ?? '#3cc4ae'} strokeWidth="2.5" strokeLinecap="round" style={{ animationDelay: `${line.delay}s` }} />
            </g>
          ))}
          <Node x={10} y={MID_Y} w={140} label="Customer" sub="call, SMS, email" />
          <Node x={222} y={MID_Y} w={120} label="Understand" sub="intent and details" />
          {AGENTS.map((agent) => (
            <Node key={agent.label} x={392} y={agent.y} w={140} label={agent.label} sub="agent" accent={agent.color} />
          ))}
          <Node x={584} y={MID_Y} w={106} label="Reply" sub="in seconds" />
        </svg>
      </div>
    </div>
  )
}
