import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null
let connectionAttempted = false

export function getSocket(): Socket {
  if (!socket && !connectionAttempted) {
    connectionAttempted = true
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'
    socket = io(`${wsUrl}/events`, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    })

    socket.on('connect_error', (err) => {
      console.warn('WebSocket connection error:', err.message)
    })
  }

  if (!socket) {
    throw new Error('Socket not initialized')
  }

  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
    connectionAttempted = false
  }
}

export function joinProject(projectId: string) {
  try {
    const s = getSocket()
    s.emit('join:project', { projectId })
  } catch {
    // Socket not available — degrade gracefully
  }
}

export function leaveProject(projectId: string) {
  try {
    const s = getSocket()
    s.emit('leave:project', { projectId })
  } catch {
    // Socket not available
  }
}

export type ProjectEventType =
  | 'generation:started'
  | 'generation:progress'
  | 'generation:completed'
  | 'generation:failed'
  | 'asset:ready'
  | 'preview:ready'
  | 'export:ready'
  | 'refinement:completed'

export interface ProjectEvent {
  projectId: string
  type: ProjectEventType
  payload?: Record<string, unknown>
}

export function onProjectEvent(callback: (event: ProjectEvent) => void): () => void {
  try {
    const s = getSocket()
    s.on('project:event', callback)
    return () => {
      s.off('project:event', callback)
    }
  } catch {
    return () => {}
  }
}
