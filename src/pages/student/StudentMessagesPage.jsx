import { useState, useEffect, useRef } from 'react';
import { usePortal } from '../../app/providers/PortalProvider';
import { Send } from 'lucide-react';
import '../../styles/farwa.css';

const LS_MESSAGES_KEY = 'acedat.messages';

export function StudentMessagesPage() {
  const { session } = usePortal();
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  if (!session?.studentId) {
    return (
      <div className="fw-page">
        <p style={{ color: 'var(--fw-muted)' }}>Please log in to access messages.</p>
      </div>
    );
  }

  // Load messages from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(`${LS_MESSAGES_KEY}.${session.studentId}`);
    if (stored) {
      try {
        setMessages(JSON.parse(stored));
      } catch (error) {
        console.error('Failed to load messages:', error);
      }
    }
  }, [session.studentId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function saveMessages(msgs) {
    localStorage.setItem(`${LS_MESSAGES_KEY}.${session.studentId}`, JSON.stringify(msgs));
    setMessages(msgs);
  }

  function handleSendMessage(e) {
    e.preventDefault();
    if (!inputText.trim()) return;

    setSending(true);

    // Simulate send delay
    setTimeout(() => {
      const newMessage = {
        id: `msg-${Date.now()}`,
        senderId: session.studentId,
        senderName: session.name || 'Student',
        senderRole: 'student',
        text: inputText.trim(),
        timestamp: new Date().toISOString(),
        read: true,
      };

      const updatedMessages = [...messages, newMessage];
      saveMessages(updatedMessages);
      setInputText('');
      setSending(false);
    }, 300);
  }

  return (
    <div className="fw-page" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 80px)', maxWidth: '100%' }}>
      {/* Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <div className="fw-label">Communication</div>
        <h1 className="fw-title">Messages with Your Coach</h1>
        <p className="fw-subtitle">Send questions and get feedback directly from Farwa.</p>
      </div>

      {/* Messages Container */}
      <div style={{
        flex: 1,
        background: '#fff',
        border: '1px solid var(--fw-bd)',
        borderRadius: '8px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        marginBottom: '1rem',
      }}>
        {/* Messages List */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
        }}>
          {messages.length === 0 ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              textAlign: 'center',
              color: 'var(--fw-muted)',
              flexDirection: 'column',
              gap: '0.75rem',
            }}>
              <div style={{ fontSize: '2.5rem', opacity: 0.3 }}>💬</div>
              <p style={{ margin: 0 }}>No messages yet.</p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', opacity: 0.7 }}>
                Send a message to start the conversation with your coach.
              </p>
            </div>
          ) : (
            <>
              {messages.map(msg => (
                <MessageBubble key={msg.id} message={msg} isOwn={msg.senderRole === 'student'} />
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: '1rem',
            borderTop: '1px solid var(--fw-bd)',
            display: 'flex',
            gap: '0.75rem',
          }}
        >
          <input
            type="text"
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            placeholder="Type your message..."
            disabled={sending}
            className="fw-input"
            style={{
              flex: 1,
              fontSize: '0.9rem',
              padding: '0.6rem 0.8rem',
            }}
          />
          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            className="fw-btn fw-btn-gold"
            style={{
              opacity: sending || !inputText.trim() ? 0.5 : 1,
              cursor: sending || !inputText.trim() ? 'not-allowed' : 'pointer',
            }}
          >
            <Send size={16} />
            {sending ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>
  );
}

function MessageBubble({ message, isOwn }) {
  function formatTime(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date().toDateString();
    if (date.toDateString() === today) {
      return 'Today';
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  return (
    <div style={{
      display: 'flex',
      justifyContent: isOwn ? 'flex-end' : 'flex-start',
      gap: '0.75rem',
      alignItems: 'flex-end',
    }}>
      <div style={{
        maxWidth: '70%',
        backgroundColor: isOwn ? 'var(--fw-gold)' : 'var(--fw-cd)',
        color: isOwn ? '#fff' : 'var(--fw-ink)',
        padding: '0.75rem 1rem',
        borderRadius: '12px',
        wordWrap: 'break-word',
        fontSize: '0.9rem',
        lineHeight: 1.5,
      }}>
        {!isOwn && (
          <div style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            opacity: 0.8,
            marginBottom: '0.3rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          }}>
            {message.senderName}
          </div>
        )}
        <p style={{ margin: 0, marginBottom: '0.35rem' }}>
          {message.text}
        </p>
        <div style={{
          fontSize: '0.7rem',
          opacity: 0.7,
          textAlign: isOwn ? 'right' : 'left',
        }}>
          {formatDate(message.timestamp)} at {formatTime(message.timestamp)}
        </div>
      </div>
    </div>
  );
}
