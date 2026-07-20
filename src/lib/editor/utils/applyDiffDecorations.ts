import { Decoration } from 'prosemirror-view'
import { aiDiffPluginKey } from '../extensions/aiDiffPlugin'
import { Editor } from '@tiptap/react'
import { diffWords } from 'diff' 

export const applyDiffDecorations = ({
  editor,
  originalText,
  revisedText,
  from,
}: {
  editor: Editor
  originalText: string
  revisedText: string
  from: number
}) => {
  const diffs = diffWords(originalText, revisedText)

  let cursor = from
  const decorations: Decoration[] = []

  for (const part of diffs) {
    const cleanValue = part.value.replace(/\n/g, ' ')
    console.log(part, 'from', cursor, 'to', cursor + cleanValue.length)

    if (part.added) {
      decorations.push(
        Decoration.inline(cursor, cursor + cleanValue.length, {
          class: 'bg-emerald-100 text-green-900',
        })
      )
      cursor += cleanValue.length
    } else if (part.removed) {

    } else {
      cursor += cleanValue.length
    }
  }

  editor.view.dispatch(
    editor.state.tr.setMeta(aiDiffPluginKey, {
      type: 'SET_DIFF_DECORATIONS',
      decorations,
    })
  )
}
