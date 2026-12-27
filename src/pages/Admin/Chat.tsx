import { useEffect, useMemo, useRef, useState } from "react";
import PageMeta from "../../components/common/PageMeta";
import { useAxios } from "../../hooks/useAxiosWeb";
import { useChatSocket } from "../../hooks/useChatSocket";
import { API_CHAT_ADMIN_CONVERSATION_MESSAGES, API_CHAT_ADMIN_CONVERSATIONS } from "../../config/endpoints";
import { ChatConversation, ChatMessage } from "../../types/chat";

function formatTime(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString();
}

export default function Chat() {
  const { get, set } = useAxios();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const selectedIdRef = useRef<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const loadConversations = async () => {
    await get({
      api: API_CHAT_ADMIN_CONVERSATIONS,
      loader: (v: boolean) => setLoadingList(v),
      successHandler: (data: ChatConversation[]) => {
        const list = Array.isArray(data) ? data : [];
        setConversations(list);
        if (!selectedIdRef.current && list.length > 0) setSelectedId(list[0].id);
      },
    });
  };

  const loadMessages = async (conversationId: string) => {
    await get({
      api: API_CHAT_ADMIN_CONVERSATION_MESSAGES(conversationId),
      loader: (v: boolean) => setLoadingMessages(v),
      successHandler: (data: ChatMessage[]) => {
        setMessages(Array.isArray(data) ? data : []);
        setConversations((prev) => prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)));
      },
    });
  };

  useEffect(() => {
    void loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId) void loadMessages(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const { joinConversation } = useChatSocket({
    onMessage: (conversationId, message) => {
      setConversations((prev) => {
        const found = prev.find((c) => c.id === conversationId);
        const updated = prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastMessage: message,
                lastMessageAt: message.createdAt,
                unreadCount:
                  selectedIdRef.current === conversationId || message.senderType === "admin"
                    ? 0
                    : (c.unreadCount || 0) + 1,
              }
            : c
        );
        if (found) return updated.sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt));
        void loadConversations();
        return prev;
      });

      if (selectedIdRef.current === conversationId) {
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        if (message.senderType === "visitor") {
          // mark read via messages endpoint side-effect already done on open; lightweight refresh
        }
      }
    },
    onConversationUpdated: (conversation) => {
      if (!conversation?.id) return;
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === conversation.id);
        if (!exists) {
          void loadConversations();
          return prev;
        }
        return prev
          .map((c) => (c.id === conversation.id ? { ...c, ...conversation } : c))
          .sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt));
      });
    },
  });

  useEffect(() => {
    if (selectedId) joinConversation(selectedId);
  }, [selectedId, joinConversation]);

  const selected = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  const sendMessage = async () => {
    const body = text.trim();
    if (!body || !selectedId || sending) return;
    setSending(true);
    await set({
      api: API_CHAT_ADMIN_CONVERSATION_MESSAGES(selectedId),
      methodName: "POST",
      data: { body },
      successHandler: (message: ChatMessage) => {
        setText("");
        setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
        setConversations((prev) =>
          prev
            .map((c) => (c.id === selectedId ? { ...c, lastMessage: message, lastMessageAt: message.createdAt } : c))
            .sort((a, b) => +new Date(b.lastMessageAt) - +new Date(a.lastMessageAt))
        );
      },
      errorHandler: () => {},
    });
    setSending(false);
  };

  return (
    <>
      <PageMeta title="Chat | Admin Dashboard" description="Communicate with clients" />
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 dark:text-white">Chat</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Communicate with landing visitors</p>
          </div>
          <button
            onClick={() => void loadConversations()}
            className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/[0.03]"
          >
            Refresh
          </button>
        </div>

        <div className="grid min-h-[70vh] grid-cols-1 gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
            <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-800">
              <p className="text-sm font-medium text-gray-800 dark:text-white/90">Conversations</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{loadingList ? "Loading..." : `${conversations.length} total`}</p>
            </div>
            <div className="max-h-[70vh] overflow-y-auto">
              {conversations.length === 0 && !loadingList ? (
                <div className="p-4 text-sm text-gray-500 dark:text-gray-400">No conversations yet.</div>
              ) : (
                conversations.map((c) => {
                  const active = c.id === selectedId;
                  const title = c.visitorName?.trim() || c.visitorEmail?.trim() || "Visitor";
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full border-b border-gray-100 px-4 py-3 text-left transition dark:border-gray-800 ${
                        active ? "bg-brand-50 dark:bg-brand-500/10" : "hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-gray-800 dark:text-white/90">{title}</p>
                          <p className="truncate text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {c.lastMessage?.body || "No messages yet"}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <span className="text-[11px] text-gray-400">{formatTime(c.lastMessageAt)}</span>
                          {Number(c.unreadCount) > 0 && (
                            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] font-medium text-white">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] flex flex-col overflow-hidden">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              {selected ? (
                <div>
                  <p className="text-sm font-semibold text-gray-800 dark:text-white/90">
                    {selected.visitorName?.trim() || selected.visitorEmail?.trim() || "Visitor"}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {selected.visitorEmail || "Anonymous visitor"} · {selected.status}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">Select a conversation</p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-gray-50/50 dark:bg-transparent">
              {loadingMessages && <p className="text-sm text-gray-500 dark:text-gray-400">Loading messages...</p>}
              {!loadingMessages && selected && messages.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">No messages yet.</p>
              )}
              {messages.map((m) => {
                const mine = m.senderType === "admin";
                return (
                  <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-theme-xs ${
                        mine
                          ? "bg-brand-500 text-white rounded-br-md"
                          : "bg-white text-gray-800 border border-gray-200 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 rounded-bl-md"
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.body}</p>
                      <p className={`mt-1 text-[10px] ${mine ? "text-white/80" : "text-gray-400"}`}>
                        {mine ? m.senderAdmin?.name || "Admin" : "Visitor"} · {formatTime(m.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <div className="border-t border-gray-200 p-4 dark:border-gray-800">
              <div className="flex gap-3">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void sendMessage();
                    }
                  }}
                  rows={2}
                  placeholder={selected ? "Type a reply..." : "Select a conversation first"}
                  disabled={!selected || sending}
                  className="min-h-[44px] flex-1 rounded-xl border border-gray-200 bg-transparent px-4 py-2.5 text-sm text-gray-800 outline-none focus:border-brand-300 focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:text-white/90 disabled:opacity-60"
                />
                <button
                  onClick={() => void sendMessage()}
                  disabled={!selected || sending || !text.trim()}
                  className="self-end rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
