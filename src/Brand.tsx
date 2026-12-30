export function Brand() {
  return (
    <div className="flex items-center gap-3 text-white">
      <img className="size-10" src="/mark.svg" alt="" />
      <div>
        <div className="text-[22px] leading-6 font-bold tracking-tight">RuralAI</div>
        <div className="text-[11px] uppercase tracking-[.18em] font-semibold text-[#b3cbd2]">
          Workspace
        </div>
      </div>
    </div>
  )
}

export function Fields() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 460 310"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 w-full"
      fill="none"
    >
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          stroke="#5ec8ba"
          strokeWidth=".85"
          opacity={0.28 + i * 0.011}
          d={`M-10 ${87 + i * 7} C112 ${50 + i * 6} 170 ${221 + i * 4} 319 ${147 + i * 8} S460 ${87 + i * 6} 510 ${109 + i * 5}`}
        />
      ))}
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          stroke="#86e3cd"
          strokeWidth=".9"
          opacity={0.74 - i * 0.015}
          d={`M-15 ${217 + i * 7} C190 ${282 + i * 3} 245 ${19 + i * 10} 475 ${54 + i * 5}`}
        />
      ))}
    </svg>
  )
}
