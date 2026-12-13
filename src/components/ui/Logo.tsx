import { Sparkles } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-400 shadow-lg shadow-violet-600/30">
        <Sparkles className="h-5 w-5 text-white" />
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#07091A]" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-display text-base font-bold tracking-tight text-white">
            STUDYMATE <span className="text-violet-400">AI</span>
          </span>
          <p className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
            Learning Companion
          </p>
        </div>
      )}
    </div>
  )
}
