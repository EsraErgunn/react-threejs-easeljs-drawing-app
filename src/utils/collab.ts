// src/utils/collab.ts
//
// Helpers for the collaborative mode.

/**
 * Shape ids have to be unique across *all* connected clients. EaselJS hands
 * out its own per-instance counter, which would collide immediately -- every
 * client's first shape would be id 1, and a delete from one board would wipe
 * an unrelated shape on another. So we mint a random id and assign it to the
 * EaselJS instance as well, keeping instance.id === props.id === the id the
 * server knows about.
 */
export const generateShapeId = (): number => Math.floor(Math.random() * 1e15)

const DEFAULT_ROOM = 'lobby'

/** Reads ?room=… from the URL, falling back to a shared default room. */
export const getRoomId = (): string => {
  const fromUrl = new URLSearchParams(window.location.search).get('room')?.trim()
  return fromUrl && fromUrl.length > 0 ? fromUrl : DEFAULT_ROOM
}

/** Shareable link for the current room -- what you send to a collaborator. */
export const getRoomLink = (roomId: string): string => {
  const url = new URL(window.location.href)
  url.searchParams.set('room', roomId)
  return url.toString()
}