import { io, Socket } from 'socket.io-client'

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'
    socket = io(`${wsUrl}/events`, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    })
  }
  return socket
}

export function joinProject(projectId: string) {
  const s = getSocket()
  s.emit('join:project', { projectId })
}

export function leaveProject(projectId: string) {
  const s = getSocket()
  s.emit('leave:project', { projectId })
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

export function onProjectEvent(callback: (event: ProjectEvent) => void) {
  const s = getSocket()
  s.on('project:event', callback)
  return () => s.off('project:event', callback)
}
