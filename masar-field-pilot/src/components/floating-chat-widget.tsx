import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { io, type Socket } from "socket.io-client";
import { API_BASE_URL, ApiError, chatApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useI18n } from "@/lib/i18n";
import { asArray, valueAt } from "@/components/module-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ChatMessagePayload = {
  type?: string;
  chat?: any;
  message?: any;
};

type MessagesReadPayload = {
  type?: string;
  chatId?: number | string;
  readerId?: number | string;
  updatedCount?: number;
};

const getSocketUrl = () => API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const toNumber = (value: unknown) => Number(value || 0);

const getConversationPeer = (conversation: any, currentUserId?: number | null) => {
  if (!conversation) return null;
  return String(conversation.supervisorId) === String(currentUserId) ? conversation.delegate : conversation.supervisor;
};

const normalizeMessages = (payload: any) =>
  asArray(payload).sort((first, second) => new Date(first.createdAt || 0).getTime() - new Date(second.createdAt || 0).getTime());

export function FloatingChatWidget() {
  const { token, user } = useAuth();
  const { dir } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<any[]>([]);
  const [eligibleUsers, setEligibleUsers] = useState<any[]>([]);
  const [activeConversation, setActiveConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeConversationIdRef = useRef<number | string | null>(null);

  const loadConversations = useCallback(async () => {
    if (!token) return;
    setIsLoadingConversations(true);
    setError("");
    try {
      const [convsData, usersData] = await Promise.all([
        chatApi.conversations(),
        chatApi.eligibleUsers()
      ]);
      setConversations(asArray((convsData as any)?.conversations || convsData));
      setEligibleUsers(asArray((usersData as any)?.users || usersData));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load conversations");
    } finally {
      setIsLoadingConversations(false);
    }
  }, [token]);

  const contactList = useMemo(() => {
    return eligibleUsers.map(userItem => {
      const existingConv = conversations.find(c => {
        const peer = getConversationPeer(c, user?.id);
        return peer && String(peer.id) === String(userItem.id);
      });

      return {
        user: userItem,
        conversation: existingConv || null,
        isOnline: !!userItem.isOnline,
        unreadCount: existingConv ? toNumber(existingConv.unreadCount) : 0,
        lastMessageText: existingConv && existingConv.latestMessage ? existingConv.latestMessage.message : null,
        lastMessageAt: existingConv ? existingConv.lastMessageAt : null
      };
    }).sort((a, b) => {
      if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
      if (a.lastMessageAt && b.lastMessageAt) {
        return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
      }
      if (a.lastMessageAt) return -1;
      if (b.lastMessageAt) return 1;
      if (a.isOnline && !b.isOnline) return -1;
      if (!a.isOnline && b.isOnline) return 1;
      return a.user.name.localeCompare(b.user.name);
    });
  }, [eligibleUsers, conversations, user?.id]);

  const unreadCount = useMemo(
    () => contactList.reduce((total, contact) => total + contact.unreadCount, 0),
    [contactList]
  );

  const loadMessages = useCallback(async (conversationId: string | number) => {
    setIsLoadingMessages(true);
    setError("");
    try {
      setMessages(normalizeMessages(await chatApi.messages(conversationId, { limit: 60, sort: "createdAt" })));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load messages");
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  const markActiveRead = useCallback(
    async (conversationId: string | number) => {
      try {
        await chatApi.markRead(conversationId);
        setConversations((current) =>
          current.map((conversation) => (String(conversation.id) === String(conversationId) ? { ...conversation, unreadCount: 0 } : conversation))
        );
      } catch {
        // Read receipts should not block chat usage.
      }
    },
    []
  );

  const openConversation = useCallback(
    async (conversation: any) => {
      setActiveConversation(conversation);
      activeConversationIdRef.current = conversation.id;
      socketRef.current?.emit("join_chat", { chatId: conversation.id });
      await loadMessages(conversation.id);
      await markActiveRead(conversation.id);
    },
    [loadMessages, markActiveRead]
  );

  const openContactChat = async (contact: typeof contactList[0]) => {
    setError("");
    if (contact.conversation) {
      await openConversation(contact.conversation);
    } else {
      setIsLoadingMessages(true);
      try {
        const currentRole = String(user?.role || "").toLowerCase();
        const contactRoleDetails = contact.user.roleDetails as { name?: string } | undefined;
        const contactRole = String(contactRoleDetails?.name || contact.user.role || "").toLowerCase();

        let supervisorId: number;
        let delegateId: number;

        if (currentRole === 'superadmin' || currentRole === 'admin' || currentRole === 'supervisor') {
          supervisorId = user!.id;
          delegateId = contact.user.id;
        } else {
          supervisorId = contact.user.id;
          delegateId = user!.id;
        }

        const res = (await chatApi.getOrCreate({ supervisorId, delegateId })) as any;
        const newConv = res.chat || res;
        
        await loadConversations();
        await openConversation(newConv);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to start conversation");
        setIsLoadingMessages(false);
      }
    }
  };

  useEffect(() => {
    if (!token) return undefined;

    const socket = io(getSocketUrl(), {
      auth: { token },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    const handleNewMessage = (payload: ChatMessagePayload = {}) => {
      if (payload.type !== "chat" || !payload.message) return;

      const chatId = payload.chat?.id ?? payload.message.chatId;
      setConversations((current) =>
        current.map((conversation) => {
          if (String(conversation.id) !== String(chatId)) return conversation;
          const isActive = String(activeConversationIdRef.current) === String(chatId);
          const isMine = String(payload.message.senderId) === String(user?.id);
          return {
            ...conversation,
            latestMessage: payload.message,
            lastMessageAt: payload.message.createdAt ?? new Date().toISOString(),
            unreadCount: isActive || isMine ? 0 : toNumber(conversation.unreadCount) + 1,
          };
        })
      );

      if (String(activeConversationIdRef.current) === String(chatId)) {
        setMessages((current) => {
          if (current.some((message) => String(message.id) === String(payload.message.id))) return current;
          return [...current, payload.message].sort(
            (first, second) => new Date(first.createdAt || 0).getTime() - new Date(second.createdAt || 0).getTime()
          );
        });
        void markActiveRead(chatId);
      } else {
        void loadConversations();
      }
    };

    const handleMessagesRead = (payload: MessagesReadPayload = {}) => {
      if (payload.type !== "chat" || !payload.chatId) return;
      setConversations((current) =>
        current.map((conversation) => (String(conversation.id) === String(payload.chatId) ? { ...conversation, unreadCount: 0 } : conversation))
      );
    };

    socket.on("new_message", handleNewMessage);
    socket.on("messages_read", handleMessagesRead);

    return () => {
      socket.off("new_message", handleNewMessage);
      socket.off("messages_read", handleMessagesRead);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [loadConversations, markActiveRead, token, user?.id]);

  useEffect(() => {
    if (isOpen) void loadConversations();
  }, [isOpen, loadConversations]);

  useEffect(() => {
    void loadConversations();
    const interval = setInterval(() => {
      void loadConversations();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadConversations]);

  useEffect(() => {
    const handleOpenChatEvent = async (e: Event) => {
      const customEvent = e as CustomEvent<{ peerId: number | string; chatId?: number | string }>;
      if (!customEvent.detail) return;
      const { peerId, chatId } = customEvent.detail;
      
      setIsOpen(true);
      
      try {
        const [convsData, usersData] = await Promise.all([
          chatApi.conversations(),
          chatApi.eligibleUsers()
        ]);
        const convList = asArray((convsData as any)?.conversations || convsData);
        const userList = asArray((usersData as any)?.users || usersData);
        
        setConversations(convList);
        setEligibleUsers(userList);

        if (chatId) {
          socketRef.current?.emit("join_chat", { chatId });
          await loadMessages(chatId);
          await markActiveRead(chatId);
          const conv = convList.find(c => String(c.id) === String(chatId));
          if (conv) {
            setActiveConversation(conv);
            activeConversationIdRef.current = conv.id;
          } else {
            const tempConv = { id: chatId, supervisorId: user?.role === 'representative' ? peerId : user?.id, delegateId: user?.role === 'representative' ? user?.id : peerId };
            setActiveConversation(tempConv);
            activeConversationIdRef.current = chatId;
          }
        } else if (peerId) {
          const existingConv = convList.find(c => {
            const peer = getConversationPeer(c, user?.id);
            return peer && String(peer.id) === String(peerId);
          });
          if (existingConv) {
            setActiveConversation(existingConv);
            activeConversationIdRef.current = existingConv.id;
            socketRef.current?.emit("join_chat", { chatId: existingConv.id });
            await loadMessages(existingConv.id);
            await markActiveRead(existingConv.id);
          } else {
            const currentRole = String(user?.role || "").toLowerCase();
            let supervisorId: number;
            let delegateId: number;
            if (currentRole === 'superadmin' || currentRole === 'admin' || currentRole === 'supervisor') {
              supervisorId = user!.id;
              delegateId = Number(peerId);
            } else {
              supervisorId = Number(peerId);
              delegateId = user!.id;
            }
            const res = (await chatApi.getOrCreate({ supervisorId, delegateId })) as any;
            const newConv = res.chat || res;
            
            const updatedConvs = await chatApi.conversations();
            setConversations(asArray((updatedConvs as any)?.conversations || updatedConvs));
            
            setActiveConversation(newConv);
            activeConversationIdRef.current = newConv.id;
            socketRef.current?.emit("join_chat", { chatId: newConv.id });
            await loadMessages(newConv.id);
          }
        }
      } catch (err) {
        console.error("Failed to open chat through event:", err);
      }
    };

    window.addEventListener("open-chat-peer", handleOpenChatEvent);
    return () => window.removeEventListener("open-chat-peer", handleOpenChatEvent);
  }, [loadMessages, markActiveRead, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, activeConversation?.id]);

  if (!token || !user) return null;

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || !activeConversation) return;

    setDraft("");
    setError("");
    socketRef.current?.emit("send_message", { chatId: activeConversation.id, body: message }, async (response: any) => {
      if (response?.success === false) {
        setError(response.error?.message || "Failed to send message");
        setDraft(message);
        return;
      }

      if (response?.data?.message) {
        setMessages((current) => {
          if (current.some((row) => String(row.id) === String(response.data.message.id))) return current;
          return [...current, response.data.message];
        });
      } else {
        await loadMessages(activeConversation.id);
      }
      await loadConversations();
    });
  };

  const activePeer = activeConversation ? getConversationPeer(activeConversation, user.id) : null;
  const isActivePeerOnline = activePeer ? eligibleUsers.some(u => String(u.id) === String(activePeer.id) && u.isOnline) : false;

  return (
    <div className={`fixed bottom-5 z-50 ${dir === "rtl" ? "left-5" : "right-5"}`}>
      {isOpen && (
        <section className="mb-3 flex h-[560px] w-[min(92vw,720px)] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
          <aside className="w-64 shrink-0 border-r border-slate-200 bg-slate-50">
            <div className="flex h-12 items-center justify-between border-b border-slate-200 px-3">
              <h2 className="text-sm font-semibold text-slate-900">Chat</h2>
              <Button type="button" size="icon" variant="ghost" onClick={() => setIsOpen(false)} aria-label="Close chat">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="h-[508px] overflow-y-auto p-2">
              {isLoadingConversations && <p className="px-2 py-4 text-sm text-slate-500">Loading...</p>}
              {!isLoadingConversations && contactList.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">No users available.</p>}
              {contactList.map((contact) => {
                const isSelected = activeConversation && contact.conversation && String(activeConversation.id) === String(contact.conversation.id);
                return (
                  <button
                    key={contact.user.id}
                    type="button"
                    onClick={() => void openContactChat(contact)}
                    className={`mb-1 flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm ${
                      isSelected ? "bg-slate-900 text-white" : "bg-white text-slate-800 hover:bg-slate-100"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <span className={`grid h-8 w-8 place-items-center rounded-full ${isSelected ? "bg-white/15" : "bg-slate-200"}`}>
                        {String(contact.user.name || "?").slice(0, 1).toUpperCase()}
                      </span>
                      {contact.isOnline && (
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                      )}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{contact.user.name}</span>
                      <span className={`block truncate text-xs ${isSelected ? "text-white/70" : "text-slate-500"}`}>
                        {contact.lastMessageText || "No messages yet"}
                      </span>
                    </span>
                    {contact.unreadCount > 0 && (
                      <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {contact.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-12 items-center justify-between border-b border-slate-200 px-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  {activePeer?.name || "Select a conversation"}
                  {isActivePeerOnline && (
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  )}
                </p>
                {activeConversation && <p className="text-xs text-slate-500">Chat #{activeConversation.id}</p>}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto bg-white px-4 py-3">
              {error && <p className="mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
              {!activeConversation && <p className="mt-24 text-center text-sm text-slate-500">Open a conversation to start messaging.</p>}
              {activeConversation && isLoadingMessages && <p className="mt-24 text-center text-sm text-slate-500">Loading messages...</p>}
              {activeConversation &&
                !isLoadingMessages &&
                messages.map((message) => {
                  const mine = String(message.senderId) === String(user.id);
                  return (
                    <div key={message.id} className={`mb-2 flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[78%] rounded-lg px-3 py-2 text-sm ${mine ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-900"}`}>
                        <p>{message.message}</p>
                        <p className={`mt-1 text-[10px] ${mine ? "text-white/60" : "text-slate-500"}`}>{valueAt(message, "createdAt")}</p>
                      </div>
                    </div>
                  );
                })}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-3">
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={!activeConversation}
                placeholder={activeConversation ? "Type a message" : "Select a conversation"}
              />
              <Button type="submit" size="icon" disabled={!activeConversation || !draft.trim()} aria-label="Send message">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </section>
      )}

      <Button type="button" size="icon" className="relative h-12 w-12 rounded-full shadow-lg" onClick={() => setIsOpen((value) => !value)} aria-label="Open chat">
        <MessageCircle className="h-5 w-5" />
        {unreadCount > 0 && !isOpen && (
          <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>
    </div>
  );
}
