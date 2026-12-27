export type ChatSenderType = 'visitor' | 'admin';
export type ChatStatus = 'open' | 'closed';

export interface ChatAdmin {
  id: string;
  name: string;
  image?: string | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderType: ChatSenderType;
  senderAdminId?: string | null;
  senderAdmin?: ChatAdmin | null;
  body: string;
  readAt?: string | null;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  visitorToken?: string;
  visitorName?: string | null;
  visitorEmail?: string | null;
  status: ChatStatus;
  assignedAdminId?: string | null;
  assignedAdmin?: ChatAdmin | null;
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: ChatMessage | null;
  unreadCount?: number;
}
