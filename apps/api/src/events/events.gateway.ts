import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets'
import { Server, Socket } from 'socket.io'
import { Logger } from '@nestjs/common'

export interface ProjectEvent {
  projectId: string
  type:
    | 'generation:started'
    | 'generation:progress'
    | 'generation:completed'
    | 'generation:failed'
    | 'asset:ready'
    | 'preview:ready'
    | 'export:ready'
    | 'refinement:completed'
  payload?: Record<string, unknown>
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/events',
})
export class EventsGateway {
  @WebSocketServer()
  server!: Server

  private readonly logger = new Logger(EventsGateway.name)

  @SubscribeMessage('join:project')
  handleJoinProject(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = `project:${data.projectId}`
    client.join(room)
    this.logger.log(`Client ${client.id} joined room ${room}`)
    return { joined: true, room }
  }

  @SubscribeMessage('leave:project')
  handleLeaveProject(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket
  ) {
    const room = `project:${data.projectId}`
    client.leave(room)
    return { left: true }
  }

  emitProjectEvent(event: ProjectEvent) {
    const room = `project:${event.projectId}`
    this.server?.to(room).emit('project:event', event)
    this.logger.debug(`Emitted ${event.type} to ${room}`)
  }

  emitProgress(projectId: string, stage: string, progress: number, message: string) {
    this.emitProjectEvent({
      projectId,
      type: 'generation:progress',
      payload: { stage, progress, message },
    })
  }
}
