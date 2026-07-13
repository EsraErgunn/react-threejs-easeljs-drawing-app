// src/hooks/useCollaboration.ts
//
// Wraps the Socket.IO connection to the realtime server.
//
// Design notes:
//   - The server is the source of truth for what everyone *else* did. Local
//     changes are applied optimistically (the user sees their own stroke
//     immediately) and then broadcast; the server echoes them only to others.
//   - Shapes carry EaselJS runtime objects (graphics / instance) that cannot
//     be serialized. `toWire` strips them before sending.
//   - Cursor moves are throttled: sending one per mousemove would flood the
//     socket for no visual benefit.

import { useEffect, useRef, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { Shape } from '../interfaces'

const SERVER_URL = import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:3001'
const CURSOR_THROTTLE_MS = 50

export interface User {
  id: string
  name: string
  color: string
}

export interface RemoteCursor {
  userId: string
  name: string
  color: string
  x: number
  y: number
}

export interface ChatMessage {
  id: string
  userId: string
  name: string
  color: string
  text: string
  sentAt: number
}

interface UseCollaborationArgs {
  roomId: string
  enabled: boolean
  onRemoteAdd: (shape: Shape) => void
  onRemoteUpdate: (shape: Shape) => void
  onRemoteDelete: (shapeId: number) => void
  onRemoteClear: () => void
  onRemoteReplace: (shapes: Shape[]) => void
  onInitialState: (shapes: Shape[]) => void
}

/** Strips EaselJS runtime objects, which can't cross the wire. */
export const toWire = (shape: Shape): Shape => {
  const wire = { ...shape }
  delete wire.graphics
  delete wire.instance
  return wire
}

export const useCollaboration = ({
  roomId,
  enabled,
  onRemoteAdd,
  onRemoteUpdate,
  onRemoteDelete,
  onRemoteClear,
  onRemoteReplace,
  onInitialState,
}: UseCollaborationArgs) => {
  const socketRef = useRef<Socket | null>(null)
  const lastCursorSent = useRef(0)

  const [connected, setConnected] = useState(false)
  const [me, setMe] = useState<User | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [cursors, setCursors] = useState<Record<string, RemoteCursor>>({})
  const [messages, setMessages] = useState<ChatMessage[]>([])

  // Handlers live in a ref so the socket effect doesn't re-run (and reconnect)
  // every time App re-renders with fresh callback identities.
  const handlers = useRef({
    onRemoteAdd,
    onRemoteUpdate,
    onRemoteDelete,
    onRemoteClear,
    onRemoteReplace,
    onInitialState,
  })

  useEffect(() => {
    handlers.current = {
      onRemoteAdd,
      onRemoteUpdate,
      onRemoteDelete,
      onRemoteClear,
      onRemoteReplace,
      onInitialState,
    }
  })

  useEffect(() => {
    if (!enabled) {
      socketRef.current?.disconnect()
      socketRef.current = null
      setConnected(false)
      setUsers([])
      setCursors({})
      setMessages([])
      setMe(null)
      return
    }

    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnected(true)
      socket.emit('room:join', roomId)
    })

    socket.on('disconnect', () => {
      setConnected(false)
      setCursors({})
    })

    socket.on(
      'room:state',
      (state: { shapes: Shape[]; you: User; users: User[]; messages: ChatMessage[] }) => {
        setMe(state.you)
        setUsers(state.users)
        setMessages(state.messages ?? [])
        handlers.current.onInitialState(state.shapes)
      }
    )

    socket.on('users:update', (list: User[]) => setUsers(list))

    socket.on('chat:message', (message: ChatMessage) => {
      setMessages(prev => [...prev, message])
    })

    socket.on('shape:add', (shape: Shape) => handlers.current.onRemoteAdd(shape))
    socket.on('shape:update', (shape: Shape) => handlers.current.onRemoteUpdate(shape))
    socket.on('shape:delete', (id: number) => handlers.current.onRemoteDelete(id))
    socket.on('shapes:clear', () => handlers.current.onRemoteClear())
    socket.on('shapes:replace', (shapes: Shape[]) => handlers.current.onRemoteReplace(shapes))

    socket.on('cursor:move', (cursor: RemoteCursor) => {
      setCursors(prev => ({ ...prev, [cursor.userId]: cursor }))
    })

    socket.on('cursor:leave', (userId: string) => {
      setCursors(prev => {
        const next = { ...prev }
        delete next[userId]
        return next
      })
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [roomId, enabled])

  // --- outgoing ------------------------------------------------------------

  const broadcastAdd = useCallback((shape: Shape) => {
    socketRef.current?.emit('shape:add', toWire(shape))
  }, [])

  const broadcastUpdate = useCallback((shape: Shape) => {
    socketRef.current?.emit('shape:update', toWire(shape))
  }, [])

  const broadcastDelete = useCallback((shapeId: number) => {
    socketRef.current?.emit('shape:delete', shapeId)
  }, [])

  const broadcastClear = useCallback(() => {
    socketRef.current?.emit('shapes:clear')
  }, [])

  const broadcastReplace = useCallback((shapes: Shape[]) => {
    socketRef.current?.emit('shapes:replace', shapes.map(toWire))
  }, [])

  const broadcastCursor = useCallback((x: number, y: number) => {
    const now = Date.now()
    if (now - lastCursorSent.current < CURSOR_THROTTLE_MS) return

    lastCursorSent.current = now
    socketRef.current?.emit('cursor:move', { x, y })
  }, [])

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim()
    if (trimmed.length === 0) return

    socketRef.current?.emit('chat:send', trimmed)
  }, [])

  return {
    connected,
    me,
    users,
    cursors,
    messages,
    sendMessage,
    broadcastAdd,
    broadcastUpdate,
    broadcastDelete,
    broadcastClear,
    broadcastReplace,
    broadcastCursor,
  }
}