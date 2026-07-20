'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Callout } from '@/extensions/Callout'
import { useState, useEffect } from 'react'
import { Button } from './ui/button'
import clsx from 'clsx'
import { SlashCommand } from '@/extensions/SlashCommand'
import Underline from '@tiptap/extension-underline'
import { Bold, Italic, Strikethrough, Heading1Icon, Heading2Icon, ListIcon, QuoteIcon, CodeXmlIcon, UnderlineIcon, MessageSquarePlus  } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react'
import FloatingInstructionInput from './FloatingInstructionInput'
import { aiDiffPluginKey, createAIDiffPlugin } from '@/lib/editor/extensions/aiDiffPlugin'
import { applyDiffDecorations } from '@/lib/editor/utils/applyDiffDecorations'
import { applyStrikethroughDecoration } from '@/lib/editor/utils/applyStrikethroughDecoration'
import { Decoration } from 'prosemirror-view'
import { toast } from "sonner";
import { applySelectionHighlight } from '@/lib/editor/utils/applySelectionHightlightDecoration'
import { FloatingSparkleButton } from './FloatingSparkleButton'
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import Placeholder from '@tiptap/extension-placeholder'

export default function Editor() {
  const editor = useEditor({
    extensions: [StarterKit, 
                Callout, 
                SlashCommand, 
                Underline,
                Placeholder.configure({
                  placeholder: 'Hello from Vidura!',
                  includeChildren: true,
                  emptyEditorClass: 'is-editor-empty',
                }),
              ],
    editorProps: {
      handleDOMEvents: {},
    },
    onCreate({ editor }) {
      editor.registerPlugin(createAIDiffPlugin())
    },
    content: '',
    immediatelyRender: false,
  })

  const activeCalloutType = editor?.getAttributes('callout').calloutType
  const [showInput, setShowInput] = useState(false)
  const [selectionCoords, setSelectionCoords] = useState<{ top: number; left: number } | null>(null)
  const [diffSuggestion, setDiffSuggestion] = useState<{
    revisedText: string
    from: number
    to: number
    originalText: string
  } | null>(null)
  const [suggestionCoords, setSuggestionCoords] = useState<{ top: number; left: number } | null>(null)
  const [hintCoords, setHintCoords] = useState<{ top: number; left: number } | null>(null)
  const [showHint, setShowHint] = useState(false)
  const [showSparkle, setShowSparkle] = useState(false)
  const [sparkleCoords, setSparkleCoords] = useState<{ top: number; left: number } | null>(null)
  const [sparkleSelection, setSparkleSelection] = useState<{ from: number; to: number } | null>(null)
  

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault()
        const view = editor?.view
        const selection = editor?.state.selection
  
        if (!view || !selection || selection.empty) return

        if (!isValidSelection(editor)) {
          toast.error("Please select text within a single block to apply AI edit.")
          return
        }
  
        const coords = view.coordsAtPos(selection.to)
        setSelectionCoords(coords)
        setShowSparkle(false)
        setShowInput(true)

        applySelectionHighlight(editor, selection.from, selection.to)
      }
    }
  
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [editor])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!diffSuggestion) return
  
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        handleAccept()
      }
  
      if (e.key === 'Escape') {
        e.preventDefault()
        handleReject()
      }
    }
  
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [diffSuggestion])

  useEffect(() => {
    if (!editor) return
  
    const handler = () => {
      const { from, to } = editor.state.selection
      if (from !== to) {
        const coords = editor.view.coordsAtPos(from)
        setHintCoords(coords)
        setShowHint(true)
  
        setTimeout(() => setShowHint(false), 3000)
      }
    }
  
    editor.on('selectionUpdate', handler)
  
    return () => {
      editor.off('selectionUpdate', handler)
    }
  }, [editor])

  useEffect(() => {
    if (!editor) return
  
    const handleSelection = () => {
      const { from, to } = editor.state.selection
  
      if (from !== to) {
        const coords = editor.view.coordsAtPos(from)
        setSparkleCoords(coords)
        setSparkleSelection({ from, to })
        setShowSparkle(true)
      } else {
        setShowSparkle(false)
      }
    }
  
    editor.on('selectionUpdate', handleSelection)
  
    return () => {
      editor.off('selectionUpdate', handleSelection)
    }
  }, [editor])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const sparkleEl = document.querySelector('[data-sparkle-button]')
      if (sparkleEl && !sparkleEl.contains(e.target as Node)) {
        setShowSparkle(false)
      }
    }
  
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
  
  

  const insertCallout = (type: string) => {
    editor?.chain().focus().insertContent({
      type: 'callout',
      attrs: { calloutType: type },
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: `Press Ctrl+Shift+\\ to switch callout type` }],
        },
      ],
    }).run()
  }

  const calloutTypes = [
    {
      label: 'Info',
      type: 'info',
      icon: Info,
      color: 'text-blue-600',
    },
    {
      label: 'Success',
      type: 'success',
      icon: CheckCircle2,
      color: 'text-green-600',
    },
    {
      label: 'Warning',
      type: 'warning',
      icon: AlertTriangle,
      color: 'text-yellow-600',
    },
    {
      label: 'Error',
      type: 'error',
      icon: XCircle,
      color: 'text-red-600',
    },
  ]
  

  if (!editor) return null

  function isValidSelection(editor: any): boolean {
    const { from, to } = editor.state.selection
    const $from = editor.state.doc.resolve(from)
    const $to = editor.state.doc.resolve(to)
  
    return $from.sameParent($to)
  }
  
  

  const handleInstructionSubmit = async (instruction: string) => {
    const { from, to } = editor.state.selection
    const selectedText = editor.state.doc.textBetween(from, to, ' ')

    console.log('User instruction:', instruction)
    
    try {
      const response = await fetch('/api/inline-edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction, selectedText }),
      })
  
      if (!response.ok) {
        throw new Error('AI request failed')
      }
  
      const { revisedText } = await response.json()
      console.log('AI revised text:', revisedText)
  
      if (!revisedText) return

      applyStrikethroughDecoration({ editor, from, to })

      setDiffSuggestion({
        revisedText,
        from,
        to,
        originalText: selectedText,
      })

      const coords = editor.view.coordsAtPos(from)
      setSuggestionCoords(coords)


    } catch (err) {
      console.error('AI error:', err)
      toast.error("AI failed. Try again.")
    } 
    finally {
      setShowInput(false)
    }
  }

  const handleAccept = () => {
    if (!diffSuggestion) return

    const { from, to, revisedText } = diffSuggestion

    editor.commands.insertContentAt({ from, to }, revisedText)

    const newTo = from + revisedText.length

    const greenDecoration = Decoration.inline(from, newTo, {
      class: 'bg-green-100 text-green-900',
    })

    editor.view.dispatch(
      editor.state.tr
        .setMeta(aiDiffPluginKey, {
          type: 'SET_DIFF_DECORATIONS',
          decorations: [greenDecoration],
        })
    )

    setDiffSuggestion(null)
    setSuggestionCoords(null)

    toast.success("Suggestion applied");

    setTimeout(() => {
      editor.view.dispatch(
        editor.state.tr.setMeta(aiDiffPluginKey, { type: 'CLEAR_DIFF_DECORATIONS' })
      )
    }, 2000)
    
      setDiffSuggestion(null)
      setSuggestionCoords(null)
  }
  
  const handleReject = () => {
    editor.view.dispatch(
      editor.state.tr.setMeta(aiDiffPluginKey, { type: 'CLEAR_DIFF_DECORATIONS' })
    )

    toast.error("Suggestion dismissed");
    
  
    setDiffSuggestion(null)
    setSuggestionCoords(null)
  }
  
  const { from, to } = editor.state.selection
  const originalText = editor.state.doc.textBetween(from, to, ' ')
  

  return (
    <div className="max-w-2xl mx-auto mt-10 p-6 border rounded-xl shadow bg-white relative">
      <div className=" flex gap-2 mb-8 flex-wrap items-center">
        <div className="flex gap-1">
        <Button 
          onClick={() => editor.chain().focus().toggleBold().run()}
          variant={editor.isActive('bold') ? 'default' : 'outline'}>
          <Bold className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleItalic().run()}
          variant={editor.isActive('italic') ? 'default' : 'outline'}>
          <Italic className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          variant={editor.isActive('underline') ? 'default' : 'outline'}>
          <UnderlineIcon className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleStrike().run()}
          variant={editor.isActive('strike') ? 'default' : 'outline'}>
          <Strikethrough className="w-4 h-4" />
        </Button>
      </div>
        <div className="flex gap-1">
        <Button 
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          variant={editor.isActive('heading', { level: 1 }) ? 'default' : 'outline'}>
          <Heading1Icon className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          variant={editor.isActive('heading', { level: 2 }) ? 'default' : 'outline'}>
          <Heading2Icon className="w-4 h-4" />
        </Button>
      </div>
        <div className="flex gap-1">
        <Button 
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          variant={editor.isActive('bulletList') ? 'default' : 'outline'}>
          <ListIcon className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          variant={editor.isActive('blockquote') ? 'default' : 'outline'}>
          <QuoteIcon className="w-4 h-4" />
        </Button>

        <Button 
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          variant={editor.isActive('codeBlock') ? 'default' : 'outline'}>
          <CodeXmlIcon className="w-4 h-4" />
        </Button>
      </div>
        <div className="relative">
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button
                    className={clsx(
                      'text-white shadow font-medium', // base
                      activeCalloutType === 'info' && 'bg-blue-600 hover:bg-blue-700',
                      activeCalloutType === 'success' && 'bg-green-600 hover:bg-green-700',
                      activeCalloutType === 'warning' && 'bg-yellow-500 hover:bg-yellow-600',
                      activeCalloutType === 'error' && 'bg-red-600 hover:bg-red-700',
                      !activeCalloutType && 'bg-white text-black border hover:bg-gray-100' // fallback
                    )}
                  >
                <MessageSquarePlus />
              </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>
                  Add callout
              </TooltipContent>
            </Tooltip>
            <DropdownMenuContent>
              {calloutTypes.map(({ label, type, icon: Icon, color }) => (
                <DropdownMenuItem
                  key={type}
                  onClick={() => insertCallout(type)}
                  className="flex items-center gap-2"
                >
                  <Icon className={`w-4 h-4 ${color}`} />
                  <span>{label}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>        
        </div>
        
        {showInput && selectionCoords && (
          <FloatingInstructionInput
            coords={selectionCoords}
            selectedText={originalText}
            onAccept={(revisedText) => {
              editor.commands.insertContentAt({ from, to }, revisedText)

              const newTo = from + revisedText.length

              const greenDecoration = Decoration.inline(from, newTo, {
                class: 'bg-green-100 text-green-900 transition-all duration-300 ease-in-out',
              })

              editor.view.dispatch(
                editor.state.tr.setMeta(aiDiffPluginKey, {
                  type: 'SET_DIFF_DECORATIONS',
                  decorations: [greenDecoration],
                })
              )

              setTimeout(() => {
                const faded = Decoration.inline(from, newTo, {
                  class: 'fade-out',
                })

                editor.view.dispatch(
                  editor.state.tr.setMeta(aiDiffPluginKey, {
                    type: 'SET_DIFF_DECORATIONS',
                    decorations: [faded],
                  })
                )
              }, 2000)

              setTimeout(() => {
                editor.view.dispatch(
                  editor.state.tr.setMeta(aiDiffPluginKey, { type: 'CLEAR_DIFF_DECORATIONS' })
                )
              }, 2800)

              toast.success("Suggestion applied")
              setShowInput(false)
            }}
            onReject={() => {
              editor.view.dispatch(
                editor.state.tr.setMeta(aiDiffPluginKey, { type: 'CLEAR_DIFF_DECORATIONS' })
              )
              toast.error("Suggestion dismissed")
              setShowInput(false)
            }}
            onClose={() => {
              editor.view.dispatch(
                editor.state.tr.setMeta(aiDiffPluginKey, { type: 'CLEAR_DIFF_DECORATIONS' })
              )
              setShowInput(false)}}
            applyStrikethrough={() => {
              applyStrikethroughDecoration({ editor, from, to })
            }}
          />
        )}

      </div>

      <EditorContent editor={editor} className="prose prose-neutral max-w-none focus:outline-none" />

      {showSparkle && sparkleCoords && (
        <FloatingSparkleButton
          coords={sparkleCoords}
          onClick={() => {
            if (!editor || !sparkleSelection) return

            if (!isValidSelection(editor)) {
              toast.error("Please select text within a single block to apply AI edit.")
              return
            }

            applySelectionHighlight(
              editor, sparkleSelection.from, sparkleSelection.to
            )
            setSelectionCoords(sparkleCoords)
            setShowInput(true)
            setShowSparkle(false) 
          }}
        />
      )}
    </div>
)
}
