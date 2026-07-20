'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Sparkles, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface FloatingInstructionBoxProps {
  coords: { top: number; left: number }
  selectedText: string
  onAccept: (revisedText: string) => void
  onReject: () => void
  onClose: () => void
  applyStrikethrough: () => void
}

export default function FloatingInstructionBox({
  coords,
  selectedText,
  onAccept,
  onReject,
  onClose,
  applyStrikethrough,
}: FloatingInstructionBoxProps) {
  const [instruction, setInstruction] = useState('')
  const [revisedText, setRevisedText] = useState('')
  const [mode, setMode] = useState<'input' | 'loading' | 'result'>('input')
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleRun = async () => {
    if (!instruction.trim()) return

    setMode('loading')

    try {
      const res = await fetch('/api/inline-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction, selectedText }),
      })

      const { revisedText } = await res.json()
      if (revisedText) {
        applyStrikethrough() 
        setRevisedText(revisedText)
        setMode('result')
      } else {
        setRevisedText('')
        setMode('input')
      }
    } catch (e) {
      console.error('AI error', e)
      setMode('input')
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 0)
  
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose() 
      }
    }
  
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [onClose])
  
  

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (mode === 'input') {
        if (e.key === 'Enter') {
          e.preventDefault()
          handleRun()
        } else if (e.key === 'Escape') {
          e.preventDefault()
          onClose()
        }
      }
  
      if (mode === 'result') {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault()
          onAccept(revisedText)
        } else if (e.key === 'Escape') {
          e.preventDefault()
          onReject()
        }
      }
    }
  
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [mode, revisedText, handleRun, onAccept, onReject, onClose])
  

  return createPortal(
    <div
      
      className="absolute z-50 w-90 bg-white border border-gray-300 rounded-lg shadow-lg p-4 space-y-3 transition-all"
      style={{
        top: coords.top + window.scrollY + 25,
        left: coords.left + window.scrollX,
      }}
    >
      {mode === 'input' && (
        <div ref={containerRef}>
          <label className="flex items-center gap-1 text-sm font-medium text-gray-700">
            <Sparkles className="w-4 h-4 text-yellow-500" />
            Ask Vidura
          </label>
          <input
            ref={inputRef}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="e.g. Make it more formal"
            className="w-full px-3 py-2 text-sm border rounded focus:outline-none focus:ring focus:ring-blue-300 mt-2 mb-2"
          />
          <div className="flex justify-end">
            <button
              onClick={handleRun}
              className="text-sm px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Run  <span className="ml-1 text-xs text-gray-200">Enter</span>
            </button>
          </div>
        </div>
      )}

      {mode === 'loading' && (
        <div className="flex items-center gap-2 text-sm text-gray-600 animate-pulse">
          <Loader2 className="w-4 h-4 animate-spin" />
          Thinking...
        </div>
      )}

      {mode === 'result' && (
        <>      
          <label className="text-sm font-medium text-gray-700">Vidura&apos;s Suggestion</label>
          <div className="text-sm px-3 py-2 bg-green-100 text-green-900 rounded whitespace-pre-line mt-1">
            {revisedText}
          </div>
          <div className="flex justify-end gap-2 pt-1 mb-0">
            <button
              className="text-sm px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700"
              onClick={() => onAccept(revisedText)}
            >
              Accept <span className="ml-1 text-xs text-green-200">Ctrl+Enter</span>
            </button>
            <button
              className="text-sm px-3 py-1.5 bg-red-600 text-white rounded hover:bg-red-700"
              onClick={onReject}
            >
              Reject <span className="ml-1 text-xs text-red-200">Esc</span>
            </button>
            <button
            className="text-sm px-3 py-1.5 bg-gray-500 text-white rounded hover:bg-gray-400"
            onClick={() => {
                setMode('input')
                setRevisedText('')
                toast.info("Prompt cleared")
                setTimeout(() => inputRef.current?.focus(), 0)
            }}
            >
            Reset
            </button>
          </div>
        </>
      )}
    </div>,
    document.body
  )
}
