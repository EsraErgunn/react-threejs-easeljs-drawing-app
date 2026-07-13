# DrawBoard

A collaborative 2D drawing tool that turns your sketches into 3D. Draw shapes on a canvas, watch them extrude into a Three.js scene, and — with realtime mode on — share the board with anyone: their cursor moves next to yours, their shapes appear as they draw them, and there's a chat panel to talk it through.

**[Try it live →](https://react-threejs-easeljs-drawing-app.vercel.app)** — open it in two windows, hit the switch in the top bar in both, and draw.

> The collaboration server runs on a free Render instance, which sleeps after 15 minutes of inactivity. The first connection of the day can take 30–50 seconds to wake it up; after that it's instant.

Forked from [mustafacagri/react-threejs-easeljs-drawing-app](https://github.com/mustafacagri/react-threejs-easeljs-drawing-app) and extended with new shapes, freehand drawing, curve smoothing, a color picker, and a Socket.IO collaboration server.

<!-- Record two browser windows side by side, drawing at the same time.
     Save as docs/demo.gif and uncomment the line below:
![DrawBoard demo](docs/demo.gif)
-->

## What it does

**Drawing**
- Six shape types: rectangle, circle, line, arrow, freehand path, and polygon
- Freehand path draws the way you'd expect — press, drag, release
- Polygon builds vertex by vertex: click each corner, right-click to close it
- Pick a color from the palette, choose a custom one, or leave it on random
- Snap-to-grid for precise placement (bypassed for freehand strokes, which would otherwise come out blocky)
- Drag shapes around, select and delete individually, or clear the board

**Smoothing**

A freehand stroke records a point on every mouse move — hundreds of jittery points. Select the stroke, hit **Smooth Selected**, and it becomes a clean curve. Two steps make that work; see [Path smoothing](#path-smoothing) below.

**3D view**

Every 2D shape has a 3D counterpart: rectangles become boxes, circles become cylinders, polygons get extruded into solids, lines and arrows become tubes (the arrow gets a cone for a head), and paths become tubes swept along a Catmull-Rom curve. Orbit around with the mouse.

**Realtime collaboration**

Flip the switch in the top bar and the board goes live. Everyone in the room sees every shape as it's drawn, sees each other's cursors, and shares a chat panel. Late arrivals get the whole board replayed to them, so you can join a session already in progress.

## Running it

You need two processes: the Vite dev server for the app, and the Socket.IO server for collaboration.

```bash
# 1. Install
yarn install
cd server && npm install && cd ..

# 2. Configure — copy the examples and adjust if needed
cp .env.example .env
cp server/.env.example server/.env

# 3. Run both, in separate terminals
cd server && npm run dev     # → :3001
yarn dev                     # → :5173
```

Open <http://localhost:5173>. The app works fine without the server — you just won't be able to turn on collaboration.

**To collaborate across machines on the same network**, start Vite with `yarn dev --host`, find your local IP (`ipconfig` on Windows, `ifconfig` elsewhere), and point both env files at it:

```bash
# .env
VITE_SOCKET_URL=http://192.168.1.34:3001

# server/.env
CLIENT_ORIGIN=http://localhost:5173,http://192.168.1.34:5173
```

Then send `http://192.168.1.34:5173` to whoever's joining. You may need to allow ports 5173 and 3001 through your firewall.

## How it's built

```
src/
  shapes/
    draw2D.ts             2D rendering — one function per shape type
    build3D.ts            3D rendering — mirrors draw2D
  hooks/
    useCollaboration.ts   Socket.IO client: connection, broadcasts, cursors, chat
  utils/
    smoothing.ts          Douglas-Peucker simplification
    collab.ts             globally-unique shape ids, room links
  components/
    Sidebar.tsx           tools, colors, actions
    ChatPanel.tsx         room chat
    ThreeJSViewer.tsx     the 3D scene
  App.tsx                 canvas, input handling, state

server/
  src/index.ts            Socket.IO room server
```

### Shape registries

Adding a shape used to mean editing a switch statement in `App.tsx` *and* another one in `ThreeJSViewer.tsx`. Both are now registries — a plain map from shape type to a rendering function:

```ts
export const draw2DRegistry: Record<string, Draw2D> = {
  rectangle: drawRectangle,
  circle: drawCircle,
  line: drawLine,
  arrow: drawArrow,
  path: drawPath,
  polygon: drawPolygon,
}
```

Adding a shape is now: write the 2D function, write the 3D function, register both, add the type to `shapeList`. Nothing in `App.tsx` changes. `build3D.ts` mirrors this exactly, so 2D and 3D can evolve independently without one breaking the other.

### Path smoothing

Smoothing runs in two passes, and each solves a different problem.

**Simplification** (`utils/smoothing.ts`) uses Douglas-Peucker. Recursively: take the line from the first point to the last, find the point that deviates from it the most, and if that deviation exceeds the tolerance, keep the point and recurse on both halves. If it doesn't, throw away everything in between. A jittery straight line collapses from 100 points to 2. A zigzag keeps exactly its corners. A noisy circle drops from 200 points to about 17 while staying round.

**Curve fitting** (`shapes/draw2D.ts`) then draws through the survivors with quadratic curves instead of straight segments. Each remaining point becomes the *control point* of a curve that ends at the midpoint to the next one. The stroke passes through the midpoints, which keeps it continuous and stops it from overshooting at sharp turns.

### Realtime sync

The server holds the shape list for each room in memory and is the source of truth for what other people did. Three decisions shape the design:

**Broadcasts don't echo.** When you draw, your own client renders the shape immediately, then sends it. The server relays it with `socket.to(room)`, not `io.to(room)` — everyone *except* the sender. Echoing it back would redraw a shape the sender already has.

Chat is the deliberate exception: it uses `io.to(room)`, so a message comes back to its sender too. The client doesn't render messages optimistically, so that echo is what makes your own message appear — and it doubles as a delivery confirmation.

**Shape ids are minted randomly, not sequentially.** EaselJS assigns each shape an id from its own counter, so every client's first shape would be id 1 — and deleting it on one board would delete an unrelated shape on another. Instead `generateShapeId()` produces a random 15-digit id, pinned onto the EaselJS instance so that `instance.id === props.id === the id the server knows`.

**Cursors are relayed, never stored.** A cursor position is stale the moment it arrives, so keeping it would be pointless. Chat messages *are* stored (capped at 100 per room), because a message from two minutes ago still matters to whoever joins next. Cursor updates are throttled to one per 50ms — sending one per mousemove would flood the socket for no visible gain.

Conflict handling is last-write-wins: if two people drag the same shape at once, the last update to land is the one that sticks. Neither can corrupt the list. A CRDT would resolve this properly, but for a board this size that's more machinery than the problem deserves.

## Stack

React 18 · TypeScript · Vite · EaselJS (2D canvas) · Three.js (3D) · Socket.IO (realtime) · Express · Tailwind · Lodash

## Deployment

The two halves deploy to different places, because they need different things. The frontend is static files — any CDN will do. The server is not: Socket.IO needs a process that stays alive and holds open WebSocket connections, which rules out serverless platforms entirely.

**Server → [Render](https://render.com)** (free tier). New Web Service, pointed at this repo, with:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm install` |
| Start Command | `npm start` |

**Frontend → [Vercel](https://vercel.com)** (free tier). Import the repo; it detects Vite on its own.

The two then have to be introduced to each other, and it's easy to get this backwards — each side needs the *other's* URL:

| Where | Variable | Value |
| --- | --- | --- |
| Vercel | `VITE_SOCKET_URL` | the Render URL |
| Render | `CLIENT_ORIGIN` | the Vercel URL |

No trailing slashes — the browser sends its `Origin` header without one, and the comparison is exact. Vercel doesn't rebuild when you add an environment variable, so redeploy manually afterwards or the new value won't be in the bundle.

## Notes

- The server keeps rooms in memory. Restart it and the boards are gone — swapping in Redis or Postgres would only touch `server/src/index.ts`.
- Shapes export to JSON and import back, so a board can survive a restart if you save it first.
- The 3D view is view-only: you can orbit around it, but you can't edit from there.