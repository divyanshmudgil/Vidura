import { Plugin, PluginKey } from 'prosemirror-state'
import { Decoration, DecorationSet } from 'prosemirror-view'

export const aiDiffPluginKey = new PluginKey('ai-diff-plugin')

export const createAIDiffPlugin = () => {
  return new Plugin({
    key: aiDiffPluginKey,
    state: {
      init: () => DecorationSet.empty,
      apply(tr, old) {
        const meta = tr.getMeta(aiDiffPluginKey)

        if (meta?.type === 'SET_DIFF_DECORATIONS') {
          return DecorationSet.create(tr.doc, meta.decorations)
        }

        if (meta?.type === 'CLEAR_DIFF_DECORATIONS') {
          return DecorationSet.empty
        }

        return old.map(tr.mapping, tr.doc)
      },
    },
    props: {
      decorations(state) {
        return this.getState(state)
      },
    },
  })
}
