// src/components/ChatPanel.tsx
//
// Room chat. Sits beside the canvas while collaboration is on.
//
// Two details worth knowing:
//   - Messages are NOT rendered optimistically. The server echoes every message
//     back to its sender (unlike shapes), so a message appears only once it has
//     actually landed -- which doubles as delivery confirmation.
//   - The scroll pins to the bottom on each new message, the way every chat
//     client behaves.

import { useEffect, useRef, useState } from 'react'
import { ChatMessage, User } from '../hooks/useCollaboration'

interface ChatPanelProps {
  messages: ChatMessage[]
  me: User | null
  onSend: (text: string) => void
  connected: boolean
}

const formatTime = (timestamp: number) =>
  new Date(timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })

export default function ChatPanel({ messages, me, onSend, connected }: Readonly<ChatPanelProps>) {
  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = () => {
    if (draft.trim().length === 0) return
    onSend(draft)
    setDraft('')
  }

  return (
    <div className='w-[280px] flex-shrink-0 flex flex-col bg-white rounded-[10px] shadow-sm border border-[#E2DED4] overflow-hidden h-[790px]'>
      <div
        className='text-[12px] font-bold text-[#8A8578] uppercase tracking-[.06em] px-4 py-3 border-b border-[#E2DED4]'
        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
      >
        Chat
      </div>

      <div className='flex-1 overflow-y-auto px-4 py-3 space-y-3'>
        {messages.length === 0 && (
          <p className='text-[11.5px] text-[#8A8578] leading-snug'>
            Henüz mesaj yok. Odadakilerle konuşmaya başla — çizerken not düşmek için kullanışlı.
          </p>
        )}

        {messages.map(message => {
          const isMine = message.userId === me?.id

          return (
            <div
              key={message.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
            >
              <div className='flex items-baseline gap-1.5 mb-0.5'>
                <span
                  className='text-[10.5px] font-bold'
                  style={{ color: message.color }}
                >
                  {isMine ? 'Sen' : message.name}
                </span>
                <span className='text-[9.5px] text-[#B5B0A5] tabular-nums'>{formatTime(message.sentAt)}</span>
              </div>

              <div
                className={`text-[12.5px] leading-snug px-2.5 py-1.5 rounded-lg max-w-[200px] break-words ${
                  isMine ? 'bg-[#DCE7F5] text-[#1F3F6E]' : 'bg-[#F7F5F0] text-[#2B2A28]'
                }`}
              >
                {message.text}
              </div>
            </div>
          )
        })}

        <div ref={bottomRef} />
      </div>

      <div className='border-t border-[#E2DED4] p-3 flex gap-2'>
        <input
          type='text'
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') send()
          }}
          disabled={!connected}
          maxLength={500}
          placeholder={connected ? 'Mesaj yaz…' : 'Bağlanıyor…'}
          className='flex-1 min-w-0 text-[12.5px] px-2.5 py-2 rounded-md border border-[#E2DED4] bg-white text-[#2B2A28] placeholder:text-[#B5B0A5] focus:outline-none focus:border-[#2F5D9F] disabled:bg-[#F7F5F0]'
        />
        <button
          onClick={send}
          disabled={!connected || draft.trim().length === 0}
          className='text-[11.5px] font-semibold px-3 py-2 rounded-md bg-[#2F5D9F] text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed'
          aria-label='Mesajı gönder'
        >
          Gönder
        </button>
      </div>
    </div>
  )
}