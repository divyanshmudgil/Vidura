import { Decoration, DecorationSet } from 'prosemirror-view'
import { Editor } from '@tiptap/core'
import { aiDiffPluginKey } from '../extensions/aiDiffPlugin'

export function applySelectionHighlight(editor: Editor, from: number, to: number) {
  const highlightDecoration = Decoration.inline(from, to, {
    class: 'bg-yellow-100',
  })

  const tr = editor.state.tr.setMeta(aiDiffPluginKey, {
    type: 'SET_DIFF_DECORATIONS',
    decorations: [highlightDecoration],
  })

  editor.view.dispatch(tr)
}
