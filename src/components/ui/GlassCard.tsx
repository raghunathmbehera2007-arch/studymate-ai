import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface GlassCardProps {
  children: ReactNode
  className?: string
  hover?: boolean
  delay?: number
}

export function GlassCard({
  children,
  className = '',
  hover = false,
  delay = 0,
}: GlassCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className={`glass-card rounded-2xl ${
        hover
          ? 'transition-all duration-300 hover:border-violet-400/35 hover:shadow-violet-500/15 hover:-translate-y-0.5'
          : ''
      } ${className}`}
    >
      {children}
    </motion.div>
  )
}
