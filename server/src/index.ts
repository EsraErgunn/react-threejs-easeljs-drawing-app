// server/src/index.ts
//
// Realtime collaboration server for DrawBoard.
//
// Responsibilities:
//   - keep the authoritative shape list for each room, in memory
//   - replay that list to anyone who joins, so late arrivals see the board
//   - broadcast every add / move / delete / clear to the *other* clients
//   - relay cursor positions (not stored -- they're worthless a second later)
//
// Shapes are stored per room in a Map. This is deliberately in-memory: a
// restart wipes the boards. Swapping this for Redis or Postgres later would
// only touch this file.

import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import { Server, Socket } from 'socket.io'

// ---- Types shared with the client -----------------------------------------

interface Point {
  x: number
  y: number
}

/** A finished shape. Mirrors the client's Shape interface, minus the EaselJS
 *  bits (graphics/instance), which are runtime-only and never transmitted. */
interface Shape {
  id: number
  type: string
  fillColor: string
  strokeColor: string
  x: number
  y: number
  points?: Point[]
  width?: number
  height?: number
  radius?: number
  endX?: number
  endY?: number
  thickness?: number
  smoothed?: boolean
}

interface User {
  id: string
  name: string
  color: string
}

interface ChatMessage {
  id: string
  userId: string
  name: string
  color: string
  text: string
  sentAt: number
}

// ---- Room state ------------------------------------------------------------

interface Room {
  shapes: Shape[]
  users: Map<string, User>
  messages: ChatMessage[]
}

const rooms = new Map<string, Room>()

// Chat history is capped: a room left open for hours shouldn't grow unbounded,
// and nobody scrolls back that far anyway.
const MAX_MESSAGES = 100
const MAX_MESSAGE_LENGTH = 500

const getRoom = (roomId: string): Room => {
  let room = rooms.get(roomId)
  if (!room) {
    room = { shapes: [], users: new Map(), messages: [] }
    rooms.set(roomId, room)
  }
  return room
}

// Palette for user identity colors -- distinct from the drawing palette so a
// user's cursor never gets confused with a shape.
const userColors = ['#E4572E', '#17BEBB', '#FFC914', '#2E282A', '#76B041', '#A167A5', '#EF6F6C', '#3A86FF']
let userCounter = 0

const nextUser = (socketId: string): User => {
  userCounter += 1
  return {
    id: socketId,
    name: `Kullanıcı ${userCounter}`,
    color: userColors[userCounter % userColors.length],
  }
}

// ---- Server ----------------------------------------------------------------

const app = express()
app.use(cors())

// Simple health check -- free hosting tiers ping this to keep the box awake,
// and it's a quick way to confirm the server is actually up.
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    rooms: rooms.size,
    totalShapes: [...rooms.values()].reduce((sum, room) => sum + room.shapes.length, 0),
  })
})

const httpServer = createServer(app)

const io = new Server(httpServer, {
  cors: {
    // Dev origins; add the deployed frontend URL here when you host it.
    origin: process.env.CLIENT_ORIGIN?.split(',') ?? ['http://localhost:5173', 'http://localhost:4173'],
    methods: ['GET', 'POST'],
  },
})

io.on('connection', (socket: Socket) => {
  let currentRoomId: string | null = null
  const user = nextUser(socket.id)

  // --- joining -------------------------------------------------------------

  socket.on('room:join', (roomId: string) => {
    currentRoomId = roomId
    const room = getRoom(roomId)

    socket.join(roomId)
    room.users.set(socket.id, user)

    // Replay the board to the newcomer, and tell them who they are.
    socket.emit('room:state', {
      shapes: room.shapes,
      you: user,
      users: [...room.users.values()],
      messages: room.messages,
    })

    // Tell everyone else someone arrived.
    socket.to(roomId).emit('users:update', [...room.users.values()])

    console.log(`[${roomId}] ${user.name} joined (${room.users.size} online)`)
  })

  // --- shape events --------------------------------------------------------
  //
  // Each handler mutates the room's authoritative list, then relays to the
  // *other* clients in the room. The originating client already applied the
  // change locally, so echoing it back would cause a redundant redraw.

  socket.on('shape:add', (shape: Shape) => {
    if (!currentRoomId) return
    const room = getRoom(currentRoomId)

    room.shapes.push(shape)
    socket.to(currentRoomId).emit('shape:add', shape)
  })

  socket.on('shape:update', (shape: Shape) => {
    if (!currentRoomId) return
    const room = getRoom(currentRoomId)

    const index = room.shapes.findIndex(s => s.id === shape.id)
    if (index === -1) return

    // Last write wins. Two people dragging the same shape at once will fight,
    // but neither can corrupt the list.
    room.shapes[index] = shape
    socket.to(currentRoomId).emit('shape:update', shape)
  })

  socket.on('shape:delete', (shapeId: number) => {
    if (!currentRoomId) return
    const room = getRoom(currentRoomId)

    room.shapes = room.shapes.filter(s => s.id !== shapeId)
    socket.to(currentRoomId).emit('shape:delete', shapeId)
  })

  socket.on('shapes:clear', () => {
    if (!currentRoomId) return
    const room = getRoom(currentRoomId)

    room.shapes = []
    socket.to(currentRoomId).emit('shapes:clear')
  })

  // Bulk replace -- used by "Import Shapes", which swaps the whole board.
  socket.on('shapes:replace', (shapes: Shape[]) => {
    if (!currentRoomId) return
    const room = getRoom(currentRoomId)

    room.shapes = shapes
    socket.to(currentRoomId).emit('shapes:replace', shapes)
  })

  // --- chat ----------------------------------------------------------------
  //
  // Unlike cursors, chat IS stored: a message someone sent two minutes ago is
  // still worth showing to whoever joins next. The sender gets the message
  // echoed back too (unlike shapes) -- the client doesn't render its own
  // message optimistically, so the echo is what makes it appear, and it
  // arrives with the server's id and timestamp already attached.

  socket.on('chat:send', (text: unknown) => {
    if (!currentRoomId) return
    if (typeof text !== 'string') return

    const trimmed = text.trim().slice(0, MAX_MESSAGE_LENGTH)
    if (trimmed.length === 0) return

    const room = getRoom(currentRoomId)

    const message: ChatMessage = {
      id: `${Date.now()}-${socket.id}`,
      userId: socket.id,
      name: user.name,
      color: user.color,
      text: trimmed,
      sentAt: Date.now(),
    }

    room.messages.push(message)
    if (room.messages.length > MAX_MESSAGES) {
      room.messages = room.messages.slice(-MAX_MESSAGES)
    }

    // io.to (not socket.to) -- everyone in the room, sender included.
    io.to(currentRoomId).emit('chat:message', message)
  })

  // --- cursors -------------------------------------------------------------
  //
  // Deliberately NOT stored: a cursor position is stale the moment it lands.
  // Pure relay, so it costs nothing but bandwidth.

  socket.on('cursor:move', (position: Point) => {
    if (!currentRoomId) return
    socket.to(currentRoomId).emit('cursor:move', {
      userId: socket.id,
      name: user.name,
      color: user.color,
      ...position,
    })
  })

  // --- leaving -------------------------------------------------------------

  socket.on('disconnect', () => {
    if (!currentRoomId) return
    const room = rooms.get(currentRoomId)
    if (!room) return

    room.users.delete(socket.id)
    socket.to(currentRoomId).emit('users:update', [...room.users.values()])
    socket.to(currentRoomId).emit('cursor:leave', socket.id)

    console.log(`[${currentRoomId}] ${user.name} left (${room.users.size} online)`)

    // Drop empty rooms so memory doesn't creep up over time.
    if (room.users.size === 0) {
      rooms.delete(currentRoomId)
      console.log(`[${currentRoomId}] room emptied, discarded`)
    }
  })
})

const PORT = Number(process.env.PORT) || 3001

httpServer.listen(PORT, () => {
  console.log(`DrawBoard realtime server listening on :${PORT}`)
})