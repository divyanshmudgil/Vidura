# 📝 Tiptap Custom Callout Editor - Vidura.ai

This project is a technical assessment implementation using **Next.js**, **React**, **TypeScript**, **Tiptap**, and **Tailwind CSS**.

It showcases a rich text editor with a custom `Callout` node, keyboard shortcuts, and additional slash/toolbar-based interactions.

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/divyanshmudgil/proteanics_assessment_divyansh_mudgil
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run the Dev Server

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

---

## 💡 Thought Process & Design Rationale

- **Naming: Vidura**  
  The editor is named **Vidura**, after the wise advisor from the Indian epic *Mahabharata*. Vidura was known for his intelligence, moral clarity, and ability to offer thoughtful counsel — a fitting namesake for a smart AI-powered editor designed to assist and guide users through content creation.

- **Keyboard Shortcuts**  
  The chosen shortcuts like `Ctrl + Shift + Enter` are easy to trigger with both hands at a natural distance, reducing hand strain and accidental triggers. This also avoids conflicts with common editor or browser shortcuts.

- **Callout Insertion Workflow**  
  The shortcut doesn't insert a callout immediately on key press. Instead, it opens a selection cycle using `Ctrl + Shift + \` repeatedly to switch types — and only inserts the callout once keys are released. This minimizes friction and feels intuitive once learned.

- **Toolbar Integration**  
  The callout button in the toolbar changes style based on the type of the current callout block. This provides visual feedback and helps the user stay oriented inside long documents.

- **Slash Command Integration**  
  Implemented using a custom suggestion system instead of relying on pre-built plugins. This allowed full control over keyboard navigation, selection behavior, and styling.

- **Styling & UX**  
  The editor UI uses `shadcn/ui` for polished, accessible components and Tailwind CSS for layout flexibility. Focus was placed on clarity and responsiveness, not heavy theming. Tried to keep it minimalistic and intuitive.

- **Callout Deletion**  
  Designed to feel natural. When a callout is empty and the user presses `Backspace`, it gets removed — a common pattern in editors like Notion, which makes it feel familiar.


"""

---

## ✨ Features

- Custom **Callout** Node (`info`, `best practice`, `warning`, `error`)
- Supports **nested callouts**
- Add callout via:
  - **Dropdown menu** in the toolbar
  - **Slash command** 
  - **Keyboard shortcut** (Ctrl+Shift+Enter)
- Switch callout type **inline** using a shortcut (Ctrl+Shift+\\)
- Delete callout cleanly using `Backspace` on empty block
- Styled using **shadcn/ui** & **Tailwind CSS**

---

## 🎬 Demo Video

Here’s a short video demonstrating:

- Inserting a callout from the dropdown
- Using the slash command `/` to insert a callout
- Cycling between callout types using keyboard
- Removing callouts with Backspace

🔗 [Watch the demo video](https://www.loom.com/share/5b665b32594443cb8c2f133069559ed5?sid=94ca3ab2-0269-4e33-92c0-2b26978087d6)

---

## ⌨️ Keyboard Shortcuts

### 📦 Add Callout

```bash
Ctrl + Shift + Enter
```

- Inserts a new callout (defaults to `info`)
- Shows hint: _"Press Ctrl+Shift+\ to switch callout type"_

### 🔄 Switch Callout Type (after insertion)

```bash
Hold Ctrl + Shift + \ and press again to cycle
```

- Cycles between the 4 callout types (`info`, `best practice`, `warning`, `error`)
- Releasing all keys locks in the current selection

### ❌ Remove Callout

- Press `Backspace` when cursor is in an **empty** callout to delete the entire block.

---

## 🧱 Tech Stack

- **Next.js 14** w/ App Router
- **React 19**
- **TypeScript**
- **Tailwind CSS**
- **Tiptap + ProseMirror**
- **shadcn/ui**

---

## 🧑‍💻 Author

- 👤 Divyansh Mudgil
- 📧 mudgil.div@gmail.com
- 🔗 [GitHub](https://github.com/divyanshmudgil)

---