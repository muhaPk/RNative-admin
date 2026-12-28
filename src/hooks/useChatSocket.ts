import { useEffect, useRef } from 'react';
import { useAuthStore } from '../store/auth.store.simple';
import { API_CONFIG } from '../config/config';
import { ChatConversation, ChatMessage } from '../types/chat';

type Handlers = {
  onMessage?: (conversationId: string, message: ChatMessage) => void;
  onConversationUpdated?: (conversation: Partial<ChatConversation> & { id: string }) => void;
};

export function useChatSocket(handlers: Handlers) {
  const { token } = useAuthStore();
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!token) return;
    const base = API_CONFIG.BASE_URL.replace(/\/api\/v1\/?$/, '');
    const wsUrl = base.replace(/^http/, 'ws') + `/ws/chat?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.event === 'message:new') {
          handlersRef.current.onMessage?.(payload.data.conversationId, payload.data.message);
        }
        if (payload.event === 'conversation:updated') {
          handlersRef.current.onConversationUpdated?.(payload.data);
        }
      } catch {
        // ignore malformed messages
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [token]);

  const joinConversation = (conversationId: string) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event: 'conversation:join', data: { conversationId } }));
    }
  };

  return { joinConversation };
}
