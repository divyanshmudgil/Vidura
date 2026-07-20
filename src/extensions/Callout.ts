import { Node, mergeAttributes } from '@tiptap/core'
import { ReactNodeViewRenderer } from '@tiptap/react'
import CalloutComponent from './CalloutComponent'
import { TextSelection } from 'prosemirror-state'


export const Callout = Node.create({
  name: 'callout',

  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true,

  addAttributes() {
    return {
      calloutType: {
        default: 'info',
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="callout"]',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'callout' }), 0]
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutComponent)
  },

  addKeyboardShortcuts() {
    return {
      'Shift-Ctrl-Enter': () => {
        this.editor.commands.insertContent({
          type: this.name,
          attrs: { calloutType: 'info' },
          content: [
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'Press Ctrl+Shift+\\ to switch callout type',
                },
              ],
            },
          ],
        })
        return true
      },
      Backspace: ({ editor }) => {
        const { state } = editor
        const { selection } = state
        const { $from, empty } = selection

        if ($from.depth === 0) return false 
  
        const isAtStart = $from.parentOffset === 0
        const isCallout = $from.node(-1)?.type?.name === this.name
        const isCollapsed = empty
  
        if (isCollapsed && isAtStart && isCallout) {
          return editor.commands.deleteNode(this.name)
        }  
        return false
      },
      'Mod-a': ({ editor }) => {
        const { state, view } = editor
        const { selection } = state
        const { $from } = selection

        const isInsideCallout = $from.node(-1).type.name === 'callout'
        const calloutPos = $from.before($from.depth)

        if (!isInsideCallout) return false

        const node = $from.node(-1)
        const start = calloutPos + 1
        const end = calloutPos + node.content.size + 1

        const tr = state.tr.setSelection(TextSelection.create(state.doc, start, end))
        view.dispatch(tr)
        return true
      }


    }
  }
  
  
})
