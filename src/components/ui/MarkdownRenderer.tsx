import { Fragment } from 'react'

function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 font-mono text-[0.85em] border border-violet-400/20"
        >
          {part.slice(1, -1)}
        </code>
      )
    }
    return <Fragment key={idx}>{part}</Fragment>
  })
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n')

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        const trimmed = line.trim()
        if (!trimmed) return <div key={i} className="h-1" />

        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={i}
              className="text-base font-semibold text-violet-200 pt-1.5 font-display"
            >
              {renderInline(trimmed.slice(4))}
            </h4>
          )
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={i}
              className="text-lg font-semibold text-white pt-2 font-display"
            >
              {renderInline(trimmed.slice(3))}
            </h3>
          )
        }
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="border-l-2 border-violet-400 bg-violet-500/10 px-3.5 py-2 rounded-r-lg text-violet-100 italic"
            >
              {renderInline(trimmed.slice(2))}
            </blockquote>
          )
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const match = trimmed.match(/^(\d+\.)\s(.*)$/)
          return (
            <div key={i} className="flex gap-2.5 pl-1">
              <span className="font-semibold text-violet-300 shrink-0">
                {match?.[1]}
              </span>
              <span>{renderInline(match?.[2] || trimmed)}</span>
            </div>
          )
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          if (trimmed.startsWith('*Note:')) {
            return (
              <p key={i} className="text-xs text-slate-400 italic pt-1">
                {renderInline(trimmed.replace(/^\*|\*$/g, ''))}
              </p>
            )
          }
          return (
            <div key={i} className="flex gap-2.5 pl-1">
              <span className="text-sky-400 mt-1.5 h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          )
        }

        return <p key={i}>{renderInline(trimmed)}</p>
      })}
    </div>
  )
}
