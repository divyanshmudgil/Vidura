'use client'

import { createPortal } from 'react-dom'
import { Sparkles } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"


export function FloatingSparkleButton({
  coords,
  onClick,
}: {
  coords: { top: number; left: number }
  onClick: () => void
}) {
  if (!coords) return null

  return createPortal(
    <Tooltip>
    <TooltipTrigger asChild>
        <button
            data-sparkle-button
            onClick={onClick}
            className="absolute z-50 p-1.5 rounded bg-yellow-100 border border-yellow-400 shadow hover:bg-yellow-200 transition-all"
            style={{
                top: coords.top + window.scrollY - 30,
                left: coords.left + window.scrollX,
            }}
            >
            <Sparkles className="w-4 h-4 text-yellow-600 " />
        </button>
    </TooltipTrigger>
    <TooltipContent>
        Press Ctrl+Shift+M to ask Vidura AI
    </TooltipContent>
    </Tooltip>,
    document.body
  )
}
