'use client'

import { useMemo } from 'react'

interface MarkdownRendererProps {
  content: string
  className?: string
}

// Simple markdown renderer - handles common patterns
export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  const rendered = useMemo(() => {
    if (!content) return null

    // Split content into lines for processing
    const lines = content.split('\n')
    const elements: JSX.Element[] = []
    let inCodeBlock = false
    let codeBlockContent: string[] = []
    let codeBlockLang = ''
    let listItems: string[] = []
    let listType: 'ul' | 'ol' | null = null

    const flushList = () => {
      if (listItems.length > 0 && listType) {
        const ListTag = listType
        elements.push(
          <ListTag key={`list-${elements.length}`} className={listType === 'ul' ? 'list-disc pl-4 my-2 space-y-1' : 'list-decimal pl-4 my-2 space-y-1'}>
            {listItems.map((item, i) => (
              <li key={i} className="text-sm">{processInline(item)}</li>
            ))}
          </ListTag>
        )
        listItems = []
        listType = null
      }
    }

    const processInline = (text: string): (string | JSX.Element)[] => {
      const parts: (string | JSX.Element)[] = []
      let remaining = text
      let keyCounter = 0

      // Process bold
      while (remaining.includes('**')) {
        const start = remaining.indexOf('**')
        const end = remaining.indexOf('**', start + 2)
        if (end === -1) break

        if (start > 0) parts.push(remaining.slice(0, start))
        parts.push(
          <strong key={`bold-${keyCounter++}`} className="font-semibold text-white">
            {remaining.slice(start + 2, end)}
          </strong>
        )
        remaining = remaining.slice(end + 2)
      }
      if (remaining) parts.push(remaining)

      // Process inline code in the parts
      const finalParts: (string | JSX.Element)[] = []
      for (const part of parts) {
        if (typeof part === 'string' && part.includes('`')) {
          let str = part
          while (str.includes('`')) {
            const start = str.indexOf('`')
            const end = str.indexOf('`', start + 1)
            if (end === -1) break

            if (start > 0) finalParts.push(str.slice(0, start))
            finalParts.push(
              <code key={`code-${keyCounter++}`} className="px-1.5 py-0.5 bg-[var(--secondary)] rounded text-[var(--primary)] text-xs font-mono">
                {str.slice(start + 1, end)}
              </code>
            )
            str = str.slice(end + 1)
          }
          if (str) finalParts.push(str)
        } else {
          finalParts.push(part)
        }
      }

      return finalParts.length > 0 ? finalParts : [text]
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // Code block handling
      if (line.startsWith('```')) {
        if (!inCodeBlock) {
          flushList()
          inCodeBlock = true
          codeBlockLang = line.slice(3).trim()
          codeBlockContent = []
        } else {
          elements.push(
            <pre key={`code-block-${elements.length}`} className="my-2 p-3 bg-[var(--background)] rounded-lg overflow-x-auto border border-[var(--border)]">
              <code className="text-xs font-mono text-[var(--muted-foreground)]">
                {codeBlockContent.join('\n')}
              </code>
            </pre>
          )
          inCodeBlock = false
          codeBlockContent = []
        }
        continue
      }

      if (inCodeBlock) {
        codeBlockContent.push(line)
        continue
      }

      // Headers
      if (line.startsWith('### ')) {
        flushList()
        elements.push(
          <h3 key={`h3-${elements.length}`} className="text-base font-semibold mt-3 mb-1 text-white">
            {processInline(line.slice(4))}
          </h3>
        )
        continue
      }
      if (line.startsWith('## ')) {
        flushList()
        elements.push(
          <h2 key={`h2-${elements.length}`} className="text-lg font-semibold mt-4 mb-2 text-white">
            {processInline(line.slice(3))}
          </h2>
        )
        continue
      }
      if (line.startsWith('# ')) {
        flushList()
        elements.push(
          <h1 key={`h1-${elements.length}`} className="text-xl font-bold mt-4 mb-2 text-white">
            {processInline(line.slice(2))}
          </h1>
        )
        continue
      }

      // Unordered lists
      if (line.match(/^[-*]\s/)) {
        if (listType !== 'ul') {
          flushList()
          listType = 'ul'
        }
        listItems.push(line.slice(2))
        continue
      }

      // Ordered lists
      if (line.match(/^\d+\.\s/)) {
        if (listType !== 'ol') {
          flushList()
          listType = 'ol'
        }
        listItems.push(line.replace(/^\d+\.\s/, ''))
        continue
      }

      // Horizontal rule
      if (line.match(/^[-*_]{3,}$/)) {
        flushList()
        elements.push(<hr key={`hr-${elements.length}`} className="my-3 border-[var(--border)]" />)
        continue
      }

      // Empty line
      if (line.trim() === '') {
        flushList()
        continue
      }

      // Regular paragraph
      flushList()
      elements.push(
        <p key={`p-${elements.length}`} className="text-sm my-1 leading-relaxed">
          {processInline(line)}
        </p>
      )
    }

    // Flush any remaining list
    flushList()

    return elements
  }, [content])

  return <div className={`markdown-content ${className}`}>{rendered}</div>
}

