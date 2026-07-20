import { Editor, Extension, Range } from '@tiptap/core'
import Suggestion, { SuggestionProps } from '@tiptap/suggestion'
import { ReactRenderer } from '@tiptap/react'
import { SlashCommandMenu } from '@/components/SlashCommandMenu'

interface CalloutItem {
  title: string
  calloutType: string
}

type SelectedCalloutItem = CalloutItem & { range: Range }

export const SlashCommand = Extension.create({
  name: 'slash-command',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        items: () => [
          { title: 'Info Callout', calloutType: 'info' },
          { title: 'Best Practice', calloutType: 'success' },
          { title: 'Warning', calloutType: 'warning' },
          { title: 'Error', calloutType: 'error' },
        ],
        command: ({ editor, props }: { editor: Editor; props: SelectedCalloutItem }) => {
          const { calloutType, range } = props
          if (!calloutType || !range) return

          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent({
              type: 'callout',
              attrs: { calloutType },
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
            .run()
        },
        
        
        render: () => {
          let reactRenderer: ReactRenderer | null = null
          let selectedIndex = 0
          let keyHandler: (e: KeyboardEvent) => void

          return {
            onStart: (props: SuggestionProps<CalloutItem, SelectedCalloutItem>) => {
              selectedIndex = 0

              const selectItem = () => {
                const selectedItem = props.items[selectedIndex]

                if (!selectedItem || !props.range) return

                props.command({ ...selectedItem, range: props.range })

                props.editor.view.dispatch(
                  props.editor.state.tr.setMeta('suggestion', { action: 'close' })
                )
              }

              keyHandler = (e: KeyboardEvent) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  selectedIndex = (selectedIndex + 1) % props.items.length
                  reactRenderer?.updateProps({ selectedIndex })
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  selectedIndex = (selectedIndex - 1 + props.items.length) % props.items.length
                  reactRenderer?.updateProps({ selectedIndex })
                } else if (e.key === 'Enter') {
                  e.preventDefault()
                  selectItem()
                } else if (e.key === 'Escape') {
                  e.preventDefault()
                  props.editor.view.dispatch(
                    props.editor.state.tr.setMeta('suggestion', { action: 'close' })
                  )
                }
              }

              reactRenderer = new ReactRenderer(SlashCommandMenu, {
                props: {
                  items: props.items,
                  selectedIndex,
                  command: (item: CalloutItem) => props.command({ ...item, range: props.range }),
                  clientRect: props.clientRect?.() ?? null,
                },
                editor: props.editor,
              })

              document.addEventListener('keydown', keyHandler)
            },

            onUpdate(props: SuggestionProps<CalloutItem, SelectedCalloutItem>) {
              reactRenderer?.updateProps({
                items: props.items,
                clientRect: props.clientRect?.() ?? null,
              })
            },

            onExit() {
              document.removeEventListener('keydown', keyHandler)
              reactRenderer?.destroy?.()
              reactRenderer = null
            },
          }
        },        
      },
    }
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ]
  },
})
