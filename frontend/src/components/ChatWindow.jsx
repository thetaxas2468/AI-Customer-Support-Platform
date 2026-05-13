// ─── ChatWindow ───────────────────────────────────────────────────────────────
// Shared real-time chat component used by both CustomerChat and AgentChat.
//
// Props:
//   ticketId {string}  — MongoDB ObjectId of the ticket being viewed
//   ticket   {object}  — full Ticket document (for the header bar + closed state)
//
// What it does:
//   1. Loads message history from the REST API on mount
//   2. Joins the Socket.IO room for this ticket
//   3. Listens for new_message / user_typing events
//   4. Sends messages via socket with optimistic UI — message appears instantly
//      and is replaced with the real saved version when the server confirms
//   5. Auto-scrolls to the bottom whenever messages or typing state changes
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import api from '../services/api';
import { getSocket } from '../services/socket';
import useAuthStore from '../store/authStore';
import clsx from 'clsx';

// Tailwind colour classes for each sentiment level shown in the header
const SENTIMENT_COLORS = {
  positive: 'text-green-600',
  neutral:  'text-gray-500',
  negative: 'text-orange-500',
  angry:    'text-red-600',
};

export default function ChatWindow({ ticketId, ticket }) {
  const { user } = useAuthStore();

  // Local message list — seeded from the API fetch then updated in real-time
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');

  // List of userIds currently typing (shown as "Typing..." bubble)
  const [typingUsers, setTypingUsers] = useState([]);
  const [sending, setSending] = useState(false);

  // Used to scroll to the latest message after every update
  const bottomRef = useRef(null);

  // Debounce timer for the "stopped typing" event (clears after 1.5s silence)
  const typingTimer = useRef(null);

  // ─── Load history ──────────────────────────────────────────────────────────
  const { data: initialMessages = [] } = useQuery({
    queryKey: ['messages', ticketId],
    queryFn: () => api.get(`/messages/${ticketId}`).then((r) => r.data),
    onSuccess: (data) => setMessages(data),
  });

  // Sync local state when React Query resolves the initial fetch
  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  // ─── Socket.IO events ──────────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Tell the server we're viewing this ticket so we receive its broadcasts
    socket.emit('join_ticket', ticketId);

    // New message arrives — handle three cases:
    //   a) Duplicate by _id (ignore)
    //   b) Matches a tempId → replace the optimistic bubble with the real message
    //   c) Genuinely new → append
    socket.on('new_message', (msg) => {
      setMessages((prev) => {
        if (prev.find((m) => m._id === msg._id)) return prev;
        if (msg.tempId) {
          const exists = prev.find((m) => m.tempId === msg.tempId);
          if (exists) return prev.map((m) => (m.tempId === msg.tempId ? msg : m));
        }
        return [...prev, msg];
      });
    });

    // Someone else is typing — add/remove their userId from the list
    socket.on('user_typing', ({ userId, isTyping }) => {
      if (userId === user._id) return; // ignore our own typing event
      setTypingUsers((prev) =>
        isTyping ? [...new Set([...prev, userId])] : prev.filter((id) => id !== userId)
      );
    });

    // Cleanup: leave the room and remove listeners when the component unmounts
    return () => {
      socket.emit('leave_ticket', ticketId);
      socket.off('new_message');
      socket.off('user_typing');
    };
  }, [ticketId]);

  // Auto-scroll whenever a new message arrives or the typing indicator shows
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  // ─── Typing indicator ──────────────────────────────────────────────────────
  // Emit typing=true on every keystroke, then emit typing=false after 1.5s idle
  const handleTyping = () => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit('typing', { ticketId, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      socket.emit('typing', { ticketId, isTyping: false });
    }, 1500);
  };

  // ─── Send message ──────────────────────────────────────────────────────────
  // Adds an optimistic bubble immediately, then emits the real socket event.
  // The server confirms by emitting new_message back with the same tempId.
  const sendMessage = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    const socket = getSocket();
    if (!socket) return;

    // Unique ID for matching the optimistic message to the server response
    const tempId = `temp-${Date.now()}`;

    // Optimistic message — shown immediately, slightly faded (pending: true)
    const optimistic = {
      _id: tempId,
      tempId,
      content: text,
      sender: { _id: user._id, name: user.name },
      senderRole: user.role,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setMessages((prev) => [...prev, optimistic]);
    setInput('');
    socket.emit('typing', { ticketId, isTyping: false }); // clear typing indicator
    socket.emit('send_message', { ticketId, message: text, tempId });
  };

  // True if the message was sent by the currently logged-in user
  const isMine = (msg) => msg.sender?._id === user._id || msg.sender === user._id;

  return (
    <div className="flex flex-col h-full">

      {/* ── Ticket header bar ─────────────────────────────────────────────── */}
      {ticket && (
        <div className="px-6 py-3 border-b border-gray-100 bg-white flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="font-medium text-gray-900 truncate">{ticket.subject}</h2>
            <p className="text-xs text-gray-400 capitalize">
              {ticket.status} · {ticket.priority} priority
              {/* Sentiment label is coloured by the SENTIMENT_COLORS map */}
              {ticket.sentiment && (
                <span className={`ml-2 ${SENTIMENT_COLORS[ticket.sentiment]}`}>
                  {ticket.sentiment}
                </span>
              )}
            </p>
          </div>
          {ticket.assignedAgent && (
            <p className="text-xs text-gray-500">Agent: {ticket.assignedAgent.name}</p>
          )}
        </div>
      )}

      {/* ── Message list ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-gray-50">
        {messages.map((msg) => (
          <div
            key={msg._id}
            /* Mine → right-aligned (flex justify-end), others → left-aligned */
            className={clsx('flex', isMine(msg) ? 'justify-end' : 'justify-start')}
          >
            <div className="max-w-xs lg:max-w-md">
              {/* Sender name shown above other people's messages only */}
              {!isMine(msg) && (
                <p className="text-xs text-gray-400 mb-1 ml-1">
                  {msg.sender?.name} · {msg.senderRole}
                  {msg.isAiGenerated && ' · AI'}
                </p>
              )}

              {/* Bubble: blue for mine, purple for AI, white for others */}
              <div
                className={clsx(
                  'px-4 py-2.5 rounded-2xl text-sm shadow-sm',
                  isMine(msg)
                    ? 'bg-primary-600 text-white rounded-br-sm'
                    : msg.isAiGenerated
                    ? 'bg-purple-50 text-purple-900 border border-purple-200 rounded-bl-sm'
                    : 'bg-white text-gray-800 rounded-bl-sm',
                  msg.pending && 'opacity-70' // faded until confirmed by server
                )}
              >
                <p>{msg.content}</p>
              </div>

              {/* Relative timestamp below each bubble */}
              <p className={clsx('text-xs text-gray-400 mt-0.5', isMine(msg) ? 'text-right' : '')}>
                {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator bubble — appears while at least one other user is typing */}
        {typingUsers.length > 0 && (
          <div className="flex justify-start">
            <div className="bg-white rounded-2xl px-4 py-2.5 shadow-sm">
              <span className="text-gray-400 text-sm">Typing...</span>
            </div>
          </div>
        )}

        {/* Invisible anchor element — scrolled into view on every update */}
        <div ref={bottomRef} />
      </div>

      {/* ── Message input ─────────────────────────────────────────────────── */}
      {/* Hidden when ticket is closed */}
      {ticket?.status !== 'closed' && (
        <form onSubmit={sendMessage} className="px-4 py-3 bg-white border-t border-gray-100">
          <div className="flex gap-2 items-end">
            <input
              className="input flex-1 resize-none"
              placeholder="Type a message..."
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                handleTyping(); // emit typing indicator on every keystroke
              }}
              onKeyDown={(e) => {
                // Enter without Shift submits the form
                if (e.key === 'Enter' && !e.shiftKey) sendMessage(e);
              }}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="btn-primary px-5 disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </form>
      )}

      {/* Closed ticket notice — shown instead of the input */}
      {ticket?.status === 'closed' && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-center text-sm text-gray-400">
          This ticket is closed
        </div>
      )}
    </div>
  );
}
