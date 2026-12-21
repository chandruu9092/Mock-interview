import { useState } from 'react';
import { Send, X } from 'lucide-react';

export default function ChatDrawer({ open, messages, sending, onSend, onClose }) {
  const [text, setText] = useState('');

  if (!open) return null;

  const visibleMessages = messages.filter((msg) => {
    if (msg.sender !== 'AI') return true;
    return (
      !msg.content.startsWith("Welcome! I'll be your AI interviewer") &&
      !/^Question\s+\d+:/i.test(msg.content)
    );
  });

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <aside className="chat-drawer">
      <div className="chat-header">
        <h3>Interview Chat &amp; Code</h3>
        <button className="ghost-btn" onClick={onClose} aria-label="Close chat">
          <X size={18} />
        </button>
      </div>
      <div className="chat-messages">
        {visibleMessages.map((msg) => (
          <div key={msg.id} className={`bubble ${msg.sender === 'AI' ? 'ai' : 'user'}`}>
            <p>{msg.content}</p>
            {msg.codeSnippet && (
              <pre className="code-block">
                <code>{msg.codeSnippet}</code>
              </pre>
            )}
          </div>
        ))}
      </div>
      <form className="chat-input-row" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your answer or code..."
        />
        <button type="submit" className="icon-btn active" disabled={sending} title="Send">
          <Send size={18} />
        </button>
      </form>
    </aside>
  );
}
