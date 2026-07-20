import { Decoration } from 'prosemirror-view'
import { aiDiffPluginKey } from '../extensions/aiDiffPlugin'
import { Editor } from '@tiptap/react'

export const applyStrikethroughDecoration = ({
  editor,
  from,
  to,
}: {
  editor: Editor
  from: number
  to: number
}) => {
  const decorations = [
    Decoration.inline(from, to, {
      class: 'line-through bg-red-50 text-red-600',
    }),
  ]

  editor.view.dispatch(
    editor.state.tr.setMeta(aiDiffPluginKey, {
      type: 'SET_DIFF_DECORATIONS',
      decorations,
    })
  )
}
