import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Info, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react'

const icons = {
  info: <Info className="w-4 h-4 text-blue-600" />,
  success: <CheckCircle2 className="w-4 h-4 text-green-600" />,
  warning: <AlertTriangle className="w-4 h-4 text-yellow-600" />,
  error: <XCircle className="w-4 h-4 text-red-600" />,
}

interface CalloutItem {
  title: string
  calloutType: string
}

interface SlashCommandMenuProps {
  items: CalloutItem[]
  selectedIndex: number
  command: (item: CalloutItem | null) => void
  clientRect: DOMRect | null
}

export function SlashCommandMenu({ items, selectedIndex, command, clientRect }: SlashCommandMenuProps) {
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('[data-slash-menu]')) {
        command(null) // Close the menu
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [command])

  if (!clientRect) return null

  return createPortal(
    <div
      data-slash-menu
      className="absolute z-50 mt-1 bg-white border rounded shadow w-64 p-2"
      style={{
        top: clientRect.bottom + window.scrollY,
        left: clientRect.left + window.scrollX,
      }}
    >
      {items.map((item, i: number) => (
        <div
          key={item.calloutType}
          onClick={() => command(item)}
          className={`flex items-center gap-2 px-3 py-2 cursor-pointer rounded ${
            i === selectedIndex ? 'bg-muted font-semibold' : 'hover:bg-gray-100'
          }`}
        >
          {icons[item.calloutType as keyof typeof icons]}
          <span>{item.title}</span>
        </div>
      ))}
    </div>,
    document.body
  )
}
