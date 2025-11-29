'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCursor from '@tiptap/extension-collaboration-cursor'
import { WebsocketProvider } from 'y-websocket'
import * as Y from 'yjs'
import { useEffect } from 'react'

interface EditorProps {
  content?: string
  onChange?: (content: string) => void
  placeholder?: string
  onCursorPositionChange?: (position: number) => void
  documentId: string
  user: { id: string; name: string }
  onSelectionChange?: (selection: any) => void
}

export default function Editor({ content = '', onChange, placeholder = '开始输入...', onCursorPositionChange, documentId, user, onSelectionChange }: EditorProps) {
  const ydoc = new Y.Doc()
  const provider = new WebsocketProvider('wss://yjs.dev:443', documentId, ydoc)
  
  const editor = useEditor({
    extensions: [
      Collaboration.configure({
        document: ydoc,
      }),
      CollaborationCursor.configure({
        provider,
        user: {
          name: user.name,
          color: getRandomColor(),
        },
      }),
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
      }),
    ],
    content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      if (onChange) {
        onChange(editor.getHTML())
      }
    },
    onSelectionUpdate: ({ editor }) => {
      if (onCursorPositionChange) {
        const position = editor.view.state.selection.from
        onCursorPositionChange(position)
      }
      if (onSelectionChange) {
        onSelectionChange(editor.view.state.selection)
      }
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose-base lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[300px] p-4',
      },
    },
  })

  // Generate a random color for the user's cursor
  function getRandomColor() {
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#F8C291']
    return colors[Math.floor(Math.random() * colors.length)]
  }

  // Sync initial content to Y.Doc
  useEffect(() => {
    const ytext = ydoc.getText('default')
    if (ytext.toString() !== content) {
      ytext.delete(0, ytext.length)
      ytext.insert(0, content)
    }
  }, [ydoc, content])

  // Sync Y.Doc changes to editor
  useEffect(() => {
    const ytext = ydoc.getText('default')
    
    const updateEditorContent = () => {
      const newContent = ytext.toString()
      if (editor && newContent !== editor.getHTML()) {
        editor.commands.setContent(newContent)
      }
      if (onChange) {
        onChange(newContent)
      }
    }

    // Initial sync
    updateEditorContent()

    // Listen for changes in Y.Doc
    const handleUpdate = () => {
      updateEditorContent()
    }
    ydoc.on('update', handleUpdate)

    return () => {
      ydoc.off('update', handleUpdate)
    }
  }, [ydoc, editor, onChange])

  // Sync editor content to Y.Doc
  useEffect(() => {
    if (editor) {
      const updateYDoc = () => {
        const ytext = ydoc.getText('default')
        const editorContent = editor.getHTML()
        if (ytext.toString() !== editorContent) {
          ytext.delete(0, ytext.length)
          ytext.insert(0, editorContent)
        }
      }

      // Listen for editor updates
      editor.on('update', updateYDoc)

      return () => {
        editor.off('update', updateYDoc)
      }
    }
  }, [editor, ydoc])







  if (!editor) {
    return null
  }

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* 工具栏 */}
      <div className="border-b border-gray-300 bg-gray-50 p-2 flex items-center gap-2 flex-wrap">
        {/* 标题 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('heading', { level: 1 })
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            H1
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('heading', { level: 2 })
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            H2
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('heading', { level: 3 })
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            H3
          </button>
        </div>

        {/* 分割线 */}
        <div className="w-px h-6 bg-gray-300"></div>

        {/* 文本格式化 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('bold')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            <strong>B</strong>
          </button>
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('italic')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            <em>I</em>
          </button>
        </div>

        {/* 分割线 */}
        <div className="w-px h-6 bg-gray-300"></div>

        {/* 列表 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('bulletList')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            • 列表
          </button>
          <button
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('orderedList')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            1. 列表
          </button>
        </div>

        {/* 分割线 */}
        <div className="w-px h-6 bg-gray-300"></div>

        {/* 其他功能 */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => editor.chain().focus().setParagraph().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('paragraph')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            段落
          </button>
          <button
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`px-2 py-1 text-sm rounded ${
              editor.isActive('blockquote')
                ? 'bg-blue-500 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            " 引用
          </button>
          <button
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            className="px-2 py-1 text-sm rounded bg-white text-gray-700 hover:bg-gray-100"
          >
            —
          </button>
        </div>
      </div>

      {/* 编辑器内容 */}
      <div className="bg-white">
        <EditorContent editor={editor} />
      </div>

      {/* 字数统计 */}
      <div className="border-t border-gray-300 bg-gray-50 px-4 py-2 text-sm text-gray-500">
        字数: {editor.storage.characterCount?.characters() || 0}
      </div>
    </div>
  )
}