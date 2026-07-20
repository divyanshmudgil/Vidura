# AI-Enabled Inline Edit Feature Design Document for Vidura.ai

## Table of Contents

1. Feature Overview
2. User Interaction Flow
3. UI Components & Sketches *(Production-Ready Blueprint)*
4. LLM Request Flow
5. Diff View Logic
6. Content Insertion & Acceptance Logic
7. Schema Validation and ProseMirror Integration
8. Support for Custom Nodes (Callouts)
9. Edge Case Handling
10. Optional Enhancements
11. Summary
12. Instructions on using the AI feature (newly added)

---

## 1. Feature Overview

The AI-Enabled Inline Edit feature introduces a streamlined editing experience powered by a language model. Users can highlight a portion of content within the Vidura Editor and prompt an AI to transform that text using natural language instructions — such as “make this more concise” or “change the tone to friendly.”

The goal of this feature is to enhance productivity and content quality by providing intelligent, context-aware suggestions that can be reviewed, accepted, or rejected by the user. Inspired by modern tools like Notion and Cursor, this implementation is designed to feel fast, intuitive, and native to the editor.

The feature supports inline editing across all standard node types (paragraphs, lists, headings, etc.) and maintains full compatibility with custom nodes — such as the `callout` node developed in Part 2. The design focuses on robust error handling, schema validation, and a flexible UI that supports future enhancements like slash commands, multiple suggestion options, and edit history tracking.

---

## 2. User Interaction Flow

This section outlines the complete step-by-step interaction from a user's perspective, beginning with text selection and ending with content insertion.

1. **Text Selection**: The user selects a portion of content within the Vidura Editor.
2. **Keyboard Shortcut Activation**: The user triggers the AI edit command using a custom keyboard shortcut — `Cmd+Shift+M` (macOS) or `Ctrl+Shift+M` (Windows/Linux).
3. **Prompt UI Appears**: A floating input box appears near the selected text. It asks the user: *"What would you like to do with this text?"*
4. **Instruction Submission**: The user types an instruction (e.g., *"Make it more concise"*, *"Add a friendly tone"*) and presses Enter.
5. **LLM Request Sent**: The selected content and user instruction are sent to an internal API endpoint, which forwards the request to an LLM (e.g., OpenAI, Anthropic, etc.).
6. **AI Response Received**: The editor receives a revised version of the text based on the instruction.
7. **Diff View Displayed**: The editor highlights the changes between the original and revised text using visual diff indicators (i.e., added text in green, deletions in red strikethrough).
8. **Accept or Reject Decision**:
   - ✅ If the user clicks *Accept*, the original content is replaced with the AI-edited version.
   - ❌ If the user clicks *Reject*, the editor discards the AI response and retains the original content.
9. **Cleanup**: The diff view is removed and the editor returns to its normal state, ready for further interaction.

This interaction flow is designed to be lightweight, responsive, and fully keyboard-operable to support a productivity-focused writing experience.

---

## 3. UI Components & Sketches *(Production-Ready Blueprint)*

This section outlines the exact UI components I will build to support the AI-powered inline editing workflow in the Vidura.ai editor. Each component is scoped, purpose-driven, and tightly integrated with Tiptap's extension and command system.

### 🎯 Components Implementation Plan

#### 1. Floating Prompt Input

I will create a React component that renders a floating input box near the user's selected text using Tiptap's `editor.view.coordsAtPos()` and `useEditorViewContext()` to calculate positioning relative to the DOM.

**Implementation Details:**

- Triggers when the keyboard shortcut `Ctrl+Shift+M` is pressed.
- Uses `window.getSelection()` to extract the current selection range and maps it to ProseMirror position.
- Inserts a floating `<div>` containing:
  - A focused `<input />` element for the user's instruction.
  - A minimal submit button (`Run`) styled using Tailwind.
- Closes on `Esc`, listens for `Enter` key to trigger LLM request.

```tsx
const [instruction, setInstruction] = useState("");

const selection = editor.state.selection;
const coords = editor.view.coordsAtPos(selection.from);

renderFloatingInputBox({ top: coords.top, left: coords.left });
```

#### 2. Diff Overlay (Inline)

I will use **ProseMirror decorations** to apply non-destructive highlights to the document, showing what was added, removed, or changed.

**Decorations Strategy:**

- Green background for new text.
- Red strikethrough for deletions.
- Tooltip on hover (using `title` attribute) that shows full sentence before and after.

```ts
// Highlight added text
Decoration.inline(from, to, { class: "diff-added" });

// Highlight removed text (to be shown with strikethrough)
Decoration.inline(from, to, { class: "diff-removed" });

// Decorations should be returned inside a plugin's props.decorations handler
// and maintained via DecorationSet in plugin state
```

These will be dynamically added using a `DecorationSet` stored in plugin state and updated after AI response is processed.

#### 3. Accept/Reject Toolbar

Once the diff is rendered, I will display a floating confirmation bar using React portal logic. It will appear **directly below** the affected content block.

**Implementation Details:**

- Two buttons: ✅ Accept, ❌ Reject
- `Ctrl+Enter` or `Cmd+Enter` → triggers command to insert AI-edited content
- `Esc` → clears decorations and resets view to original content

```ts
// Replace content using Tiptap's built-in command
tipTapEditor.commands.insertContentAt(
  { from: start, to: end },
  revisedText
);

// Clear decorations by updating plugin state
view.dispatch(
  view.state.tr.setMeta(myPluginKey, { type: "CLEAR_DIFF_DECORATIONS" })
);
```

Buttons will be implemented using `shadcn/ui` or raw Tailwind for styling consistency. They will only appear when an AI suggestion is active and disappear after user action.

### ✍️ UI Sketches

I have created 2–3 sketches using **Excalidraw** to visualize the following states:

1. Floating prompt input box visible
2. Inline diff with green/red highlights
3. Accept/Reject toolbar below content

These have been added as images in the repo.

---

## 4. LLM Request Flow *(Implementation-Ready)*

To process the AI-powered transformation request, I will build a simple client-server pipeline. This system handles the flow of selected content and user instructions to the backend, forwards them to the LLM, and returns the response in a format ready for diff processing.

### 🔁 Flow Overview

1. User submits an instruction from the floating input component.
2. The React component sends a `POST` request to `/api/inline-edit`.
3. The backend processes the request and forwards it to an LLM (e.g. OpenAI GPT-4).
4. The backend parses and sanitizes the LLM response.
5. The cleaned revised text is sent back to the frontend.
6. The frontend stores the original + revised version and triggers the diff logic.

### 📡 Frontend Request Logic

```ts
await fetch("/api/inline-edit", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    instruction,
    selectedText,
    context: editor.getText(),
  }),
});
```

I will wrap this in a reusable hook, e.g. `useInlineEditRequest()` to manage loading state, error handling, and retry.

### 🧠 Backend Handler — `/api/inline-edit`

```ts
import { Configuration, OpenAIApi } from "openai";

const configuration = new Configuration({
  apiKey: process.env.OPENAI_API_KEY, // placed in the .env file
});

const openai = new OpenAIApi(configuration);

export default async function handler(req, res) {
  const { instruction, selectedText } = req.body;

  if (!instruction || !selectedText) {
    return res.status(400).json({ error: "Missing input" });
  }

  const prompt = `Rewrite the following text based on this instruction: "${instruction}"

Text: "${selectedText}"`;

  try {
    const response = await openai.createCompletion({
      model: "text-davinci-003",
      prompt,
      max_tokens: 512,
      temperature: 0.7,
    });

    const revisedText = response.data.choices?.[0]?.text?.trim();

    if (!revisedText || revisedText === selectedText) {
      return res.status(204).end(); // No meaningful change
    }

    return res.status(200).json({ revisedText });
  } catch (err) {
    console.error("LLM error:", err);
    return res.status(500).json({ error: "Failed to fetch LLM response." });
  }
}
```

The implementation above is production-ready with the OpenAI SDK. Once the API key is set in your environment, the handler can process inline edit requests reliably and securely, following OpenAI’s best practices for prompt and token management.

### 📦 What You Need to Make It Work

To ensure the LLM integration functions out-of-the-box, the following setup steps are essential:

- **Install the OpenAI SDK**:

  ```
  npm install openai
  ```

- **Add your API key to environment variables**:

  Create or update `.env.local` with:

  ```
  OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
  ```

These two steps are required before the API handler will function correctly in the local or deployed environment.

---

## 5. Diff View Logic *(With Tiptap + ProseMirror Implementation)*

To visually highlight changes between the original and AI-revised content, I will implement a real-time diff mechanism that works non-destructively using ProseMirror’s decoration system. This will allow users to clearly see what has been added, removed, or modified before they accept or reject the changes.

### 🧠 Strategy

1. Compute the diff between the `originalText` and `revisedText` using a token-based diffing algorithm (e.g. `diff-match-patch`, `fast-diff`, or custom word splitter).
2. Generate inline ranges (start, end) for additions and deletions.
3. Apply ProseMirror `Decoration.inline` for each range.
4. Store the `DecorationSet` inside plugin state, and render it via `props.decorations`.

### 📦 Token-Based Diffing Logic (Word-Level)

```ts
import { diffWords } from "diff";

const diffs = diffWords(originalText, revisedText);

let pos = selection.from; // Start of original selection
const decorations = [];

for (const part of diffs) {
  const length = part.value.length;

  if (part.added) {
    decorations.push(Decoration.inline(pos, pos + length, { class: "diff-added" }));
  } else if (part.removed) {
    decorations.push(Decoration.inline(pos, pos + length, { class: "diff-removed" }));
  } else {
    pos += length;
  }
}
```

### 🧩 ProseMirror Plugin Snippet

```ts
const diffPlugin = new Plugin({
  key: myPluginKey,
  state: {
    init() {
      return DecorationSet.empty;
    },
    apply(tr, old) {
      const meta = tr.getMeta(myPluginKey);
      if (meta?.type === "SET_DIFF_DECORATIONS") {
        return DecorationSet.create(tr.doc, meta.decorations);
      }
      if (meta?.type === "CLEAR_DIFF_DECORATIONS") {
        return DecorationSet.empty;
      }
      return old.map(tr.mapping, tr.doc);
    },
  },
  props: {
    decorations(state) {
      return this.getState(state);
    },
  },
});
```

### 🎨 Styling

```css
.diff-added {
  background-color: #d1fae5; /* Tailwind emerald-100 */
}
.diff-removed {
  text-decoration: line-through;
  color: #f87171; /* Tailwind red-400 */
}
```

This diff system is performant, visually accessible, and cleanly separated from document structure. All highlights are temporary and cleared upon user action (accept or reject).


## 6. Content Insertion & Acceptance Logic *(Transaction-Based Update)*

This section explains how the AI-suggested content is committed to the document only after user approval. The goal is to insert the revised content safely while clearing temporary highlights and preserving document validity. To enable visual previews of AI suggestions, I will attach a ProseMirror plugin (aiDiffPlugin) to the editor via registerPlugin() on editor creation. This plugin maintains the diff DecorationSet and responds to metadata transactions for showing or clearing suggestions.

### ✅ On Accept: Replace Selection with AI Text

When the user clicks **Accept** or uses the keyboard shortcut (`Ctrl+Enter` / `Cmd+Enter`), we commit the AI suggestion to the editor using Tiptap's command system.

```ts
editor.commands.insertContentAt({ from: start, to: end }, revisedText);
```

- `start` and `end` are the original selection boundaries
- `revisedText` is the cleaned result from the AI
- This replaces the selected range without affecting other nodes

**Edge case protection:**
- If `revisedText` is empty or equal to original text, do nothing
- Optionally show a toast or notification if the edit was non-impactful

### 🧼 Clear Decorations After Acceptance

To clear the visual diff decorations, we dispatch a plugin metadata transaction:

```ts
view.dispatch(
  view.state.tr.setMeta(myPluginKey, { type: "CLEAR_DIFF_DECORATIONS" })
);
```

This tells the plugin to clear all temporary highlights created in Section 5.

### ❌ On Reject: Keep Original, Clear Decorations

If the user clicks **Reject** or presses `Esc`, we skip content replacement and simply remove decorations:

```ts
view.dispatch(
  view.state.tr.setMeta(myPluginKey, { type: "CLEAR_DIFF_DECORATIONS" })
);
```

No document content is changed — the editor reverts visually to its normal state.

### 💡 Why use `insertContentAt`?

Unlike other editing commands, `insertContentAt` gives us:
- Precise range control (`{ from, to }`)
- Support for replacing partial nodes or nested content
- Simpler rollback behavior (just don’t dispatch if rejected)

This ensures the AI content gets inserted cleanly, while keeping ProseMirror’s node structure valid.

---

## 7. Schema Validation and ProseMirror Integration *(Ensuring Safe Insertions)*

Before inserting revised content from the AI, we must ensure it is valid according to the ProseMirror schema — which defines what kinds of content are allowed in the editor.

### ✅ Step 1: Parse Revised Text into a ProseMirror-Compatible Format

We cannot insert raw strings into a structured ProseMirror document. Instead, we convert the revised text into a slice or fragment that matches the document schema:

```ts
const html = `<p>${revisedText}</p>`;
const dom = document.createElement("div");
dom.innerHTML = html;

const slice = DOMParser.fromSchema(editor.schema).parseSlice(dom);
```

This ensures the AI-generated output is safely converted into valid ProseMirror nodes before insertion.

> If the AI returns multiple blocks (e.g., list + paragraph), we handle that by wrapping and parsing as a `div` or other neutral container.

---

### ✅ Step 2: Validate Against Editor Schema

Before inserting, I will ensure that the resulting content:

- Respects the current editor’s parent node (e.g., not inserting block-level content inside inline-only zones)
- Doesn’t violate any schema rules (like missing required attributes or invalid nesting)

We can run:

```ts
editor.view.state.schema.nodeFromJSON(parsedNode.toJSON())
```

to test that the resulting structure is schema-valid before dispatching.

---

### ✅ Step 3: Support Custom Nodes (like `callout`)

If the user highlighted a callout node, the AI-generated text must be inserted **inside** the `callout` node’s content area (not outside it).

This is supported by checking:

```ts
const $start = editor.state.doc.resolve(start);
const $end = editor.state.doc.resolve(end);

if ($start.parent.type.name === "callout") {
  if ($start.sameParent($end)) {
    const innerPos = start + 1; // insert inside the callout's content
    editor.commands.insertContentAt({ from: innerPos, to: end }, revisedText);
  } else {
    // Selection spans outside the callout — prevent the update and inform the user
    alert("Please select text within a single callout block to apply AI edit.");
    return;
  }
}
}
```

We ensure the insertion logic is schema-aware by always resolving the insertion point before dispatching the transaction.

---

## 8. Support for Custom Nodes (Nested Callouts)

Since Vidura.ai supports custom callout blocks, we need to ensure that inline edits also work inside **nested callout structures**. This section outlines how I will extend the inline edit feature to gracefully handle multiple layers of callouts.

### ✅ Understanding the Structure

A nested callout is simply a callout node that contains another callout as one of its children. The editor schema must already support this nesting (which we assume is true from Part 2).

Example document structure:

```html
<callout type="warning">
  <p>Outer warning</p>
  <callout type="info">
    <p>Inner info</p>
  </callout>
</callout>
```

### 🧠 Handling Nested Callout Selection

If a user selects text **within a nested callout**, the inline edit logic behaves exactly the same:

- Resolve `$start` and `$end`
- Check if both are inside the same parent callout
- Insert AI-generated content at `start + 1` safely

But if the selection spans across **two callouts**, or across a callout and something outside it:

- We prevent the edit
- Prompt the user to select inside one callout only

```ts
if ($start.sameParent($end)) {
  const innerPos = start + 1;
  editor.commands.insertContentAt({ from: innerPos, to: end }, revisedText);
} else {
  alert("Please select text within a single block to apply AI edit.");
  return;
}
```

This works no matter how deeply nested the callout is.

### 🔁 Reusability Across Node Types

To keep the logic reusable across more custom nodes (like `quote`, `note`, `AIComment`, etc.), I will extract the block validation into a helper function:

```ts
function isValidSelection($start, $end, allowedParentType) {
  return (
    $start.parent.type.name === allowedParentType &&
    $start.sameParent($end)
  );
}
```

This makes the logic cleaner and extensible for future node types.

---

## 9. Edge Case Handling *(Stability & Failsafes)*

To ensure Vidura.ai remains stable in real-world usage, this section outlines how I will handle critical edge cases related to user behavior, schema safety, and LLM response quality.

### 🧩 Selection Edge Cases

#### 🟡 Partial Selection Inside Custom Nodes

If `start` is inside a callout and `end` is outside (or vice versa):

- Check if the selection includes only compatible block types (e.g., callout + paragraph)
- If yes, treat it as a multi-block selection and proceed with the `replaceRange()` strategy
- If not (e.g., crossing disallowed boundaries), abort the inline edit and show alert:
  `"Please select content within a compatible range of blocks to apply AI edit."`

#### 🟠 Multi-Block Selection

If the user selects across multiple blocks (e.g., multiple paragraphs, lists, or headings):

- Allow the inline edit to proceed
- Wrap the AI-generated `revisedText` in a neutral container (like `<div>`) before parsing:

```ts
const wrapper = document.createElement("div");
wrapper.innerHTML = revisedText;
const slice = DOMParser.fromSchema(editor.schema).parseSlice(wrapper);
```

- Insert the parsed slice directly into the selection range:

```ts
editor.view.dispatch(
  editor.state.tr.replaceRange(start, end, slice.content)
);
```

- This ensures the structure is preserved (like Notion does), while still inserting a safe, schema-validated change.

#### 🔴 No Text Selected

If no content is highlighted when shortcut is pressed:

- Do nothing or display non-blocking toast: `"Please select some text first."`

---

### 🧠 LLM Response Failures

#### ❌ Empty or Null Response

If the LLM returns nothing or whitespace:

- Show error toast: `"AI was unable to generate a suggestion. Please try again."`
- Do not insert anything

#### ⚠️ Identical to Original

If `revisedText === originalText`:

- Skip replacement
- Optionally show toast: `"No changes suggested by AI."`

#### 🛡️ Malformed Output

If the AI returns invalid HTML or improperly structured output:

- Wrap it in a `div` before parsing
- Catch any DOMParser errors and report: `"Invalid edit. Please rephrase your instruction."`

---

### 📏 Node Structure Violations

If the user tries to insert block-level content in an inline-only zone (e.g., inside a `strong` mark):

- Catch the schema violation when validating `nodeFromJSON()`
- Block the transaction and notify the user

---

### 🧪 Debug Logging (Dev Only)

- Log selection range and parent node types
- Log LLM prompt, raw response, and cleaned output
- Helps with debugging and future enhancements

---

## 10. Optional Enhancements *(Post-MVP Ideas)*

This section proposes optional features that can be added to elevate the inline edit experience in Vidura.ai. These are not required for the MVP but can add polish and long-term value.

### ✨ Slash Command to Trigger AI Edit

- Add `/inline-edit` or `/revise` slash command using Tiptap’s suggestion plugin
- When triggered, pre-fills the floating input and lets user type instruction

```ts
editor.commands.insertContent(' ');
openFloatingPrompt();
```

### 🧠 AI Rewrites with Tone Presets

- Add a dropdown for quick styles like "Make Friendly", "Be More Formal", etc.
- When selected, converts into a standard instruction passed to LLM

```ts
const presetMap = {
  friendly: "Make this sound more friendly",
  concise: "Make this more concise",
};
```

### 📋 History of Accepted Edits

- Track accepted inline edits for undo/redo support
- Show a history dropdown to restore previous version

### 📌 Save the note in the editor and publish online

- This is one very useful feature I see in p.ip.fi that when you type the note and press Ctrl+S, it saves the note and gives a unique hyperlink which can be shared.

---

## 11. Summary *(Final Implementation Overview)*

The AI-Enabled Inline Edit feature in Vidura.ai is designed to offer a fast, intelligent, and schema-safe editing experience directly within the Tiptap editor. This document presents a clear and technically feasible blueprint that:

- ✅ Sets up a prompt-driven floating input UI tied to ProseMirror selection coordinates
- ✅ Handles LLM integration via a reusable backend API route
- ✅ Uses robust diff logic with ProseMirror `DecorationSet` to preview changes
- ✅ Commits changes only on user approval, using schema-aware insertion logic
- ✅ Supports standard and nested custom nodes like `callout`, safely
- ✅ Handles multi-block selections via `replaceRange()` with slice parsing
- ✅ Detects and blocks invalid structures, with appropriate fallbacks and messaging
- ✅ Provides optional post-MVP enhancements for UX polish

With this design in place, the feature is implementation-ready, extensible, and demonstrates production-grade thinking. It balances user experience, editor architecture, and edge case safety — aligning well with Vidura.ai’s goals as an intelligent writing assistant.

---

## 12. Edit: AI feature enabled

The AI-enabled inline edit feature in **Vidura.ai** empowers users to rewrite or enhance selected text using natural language instructions. With a clean and intuitive interface, users can improve tone, clarity, grammar, or intent in seconds — powered by GPT-4.

This feature brings an intelligent writing assistant directly into the editing experience.

---

## ⚙️ How It Works

### 1. Select Text  
Highlight the portion of text you want to rewrite — this could be a phrase, a sentence, or an entire paragraph.

### 2. Trigger the AI Prompt  
You can initiate the AI prompt in two ways:
- **Keyboard Shortcut:** Press `Ctrl + Shift + M`
- **Mouse:** Click the ✨ **sparkle icon** that appears near your selected text

### 3. Provide an Instruction  
A floating input box appears where you can type a natural language instruction such as:
- `"Make it more formal"`
- `"Simplify this"`
- `"Convert to passive voice"`

### 4. View AI Suggestion  
The selected text and your instruction are sent to the AI model. The revised text is shown in a suggestion box with a green highlight.

### 5. Accept or Reject the Suggestion  
- ✅ **Accept (Ctrl + Enter):** Replaces the selected text with the AI-generated suggestion. The new content is briefly highlighted in green to indicate the change.
- ❌ **Reject (Esc):** Dismisses the suggestion and retains the original text.

### 6. Reset Prompt
You can use the **Reset Prompt** option to bring back the last AI suggestion in case you want to reapply or edit it again. This is especially helpful if you change your mind or want to retry with a slightly different instruction.

---

## 🧠 Example Prompts
- "Make it sound more professional"
- "Rewrite in active voice"
- "Shorten this"
- "Make it more persuasive"

---

## 🎥 Demo Video

Watch the feature in action:  
👉 [Loom Video Demonstration](https://www.loom.com/share/f8aa521bf12f4c82b76a90618d39139a?sid=53538cd9-84db-4113-a74e-d5cc6c17f227)

---

P.S. After recording the video, I also thought of adding a label to the callout button so that the purpose is clear.

![alt text](image.png)


