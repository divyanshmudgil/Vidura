import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { CommandProps } from '@tiptap/core'
import {
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react'



const typeStyles: Record<string, string> = {
  info: 'bg-blue-100 border-blue-400 text-blue-800',
  success: 'bg-green-100 border-green-400 text-green-800',
  warning: 'bg-yellow-100 border-yellow-400 text-yellow-800',
  error: 'bg-red-100 border-red-400 text-red-800',
}

const ringStyles: Record<string, string> = {
  info: 'ring-blue-300',
  success: 'ring-green-300',
  warning: 'ring-yellow-300',
  error: 'ring-red-300',
}

const calloutIcons: Record<string, React.ReactNode> = {
  info: <Info className="w-5 h-5 text-blue-600" />,
  success: <CheckCircle2 className="w-5 h-5 text-green-600" />,
  warning: <AlertTriangle className="w-5 h-5 text-yellow-600" />,
  error: <XCircle className="w-5 h-5 text-red-600" />,
}


interface Props {
  node: any
  deleteNode: () => void
  getPos: () => number
  editor: any
}

export default function CalloutComponent({ node, deleteNode, getPos, editor }: Props) {
  const [isActive, setIsActive] = useState(false)
  const { calloutType } = node.attrs
  const [isDeleting, setIsDeleting] = useState(false)

  
  useEffect(() => {
    const checkFocus = () => {
      const selection = editor.state.selection
      const pos = getPos()
      const isInside = selection.from >= pos && selection.to <= pos + node.nodeSize
      setIsActive(isInside)
    }
  
    const handleClickOutside = (e: MouseEvent) => {
      const editorRoot = editor.options.element as HTMLElement
      if (editorRoot && !editorRoot.contains(e.target as Node)) {
        setIsActive(false)
      }
    }

        
    checkFocus()
  
    editor.on('selectionUpdate', checkFocus)
    editor.on('transaction', checkFocus)        
    editor.on('focus', checkFocus)              
    document.addEventListener('mousedown', handleClickOutside)
  
    return () => {
      editor.off('selectionUpdate', checkFocus)
      editor.off('transaction', checkFocus)
      editor.off('focus', checkFocus)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [editor, getPos, node.nodeSize])
  

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      const isShortcut = e.ctrlKey && e.shiftKey && (e.key === '\\' || e.key === '|')
      if (!isShortcut) return
  
      const selection = editor.state.selection
      const pos = getPos()

      const parent = selection.$from.node(-1)
      const thisNode = editor.state.doc.nodeAt(pos)

if (thisNode !== parent) return
  
      e.preventDefault()
  
      const typeOrder = ['info', 'success', 'warning', 'error']
      const currentIndex = typeOrder.indexOf(node.attrs.calloutType)
      const nextType = typeOrder[(currentIndex + 1) % typeOrder.length]
  
      editor.commands.command(({ tr }: CommandProps) => {
        tr.setNodeMarkup(getPos(), undefined, {
          ...node.attrs,
          calloutType: nextType,
        })
        return true
      })
    }
  
    document.addEventListener('keydown', handleShortcut)
    return () => {
      document.removeEventListener('keydown', handleShortcut)
    }
  }, [editor, getPos, node.attrs.calloutType, node.nodeSize])
  

  return (
    <NodeViewWrapper className="my-4">
      <div
        className={clsx(
          'relative border-l-4 p-4 rounded-md transition-shadow',
          typeStyles[calloutType],
          isActive ? ringStyles[calloutType] + ' ring-2' : '',
          isDeleting && 'callout-fade-out'
        )}
      >
        
        <div className="flex items-start gap-3">
          <div className="pt-3.5">{calloutIcons[calloutType]}</div>
          <NodeViewContent className="[&>*]:!my-2 flex-1" />
        </div>
      </div>

    </NodeViewWrapper>
  )
}
