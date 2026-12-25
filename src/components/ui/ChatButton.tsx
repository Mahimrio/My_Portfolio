import { openChat, preloadChat } from '../../lib/overlays';

/** The round button in the corner that opens "Ask my portfolio". */
const ChatButton = () => (
  <button
    type="button"
    className="chat-btn"
    onClick={openChat}
    onPointerEnter={preloadChat}
    onFocus={preloadChat}
    aria-label="Ask my portfolio a question"
    aria-haspopup="dialog"
  >
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11.5a8 8 0 0 1-8 8c-1.4 0-2.7-.3-3.8-.9L4 20l1.4-4A8 8 0 1 1 20 11.5Z" />
      <path d="M12 8.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9Z" fill="currentColor" stroke="none" />
    </svg>
    <span className="chat-btn-label" aria-hidden="true">
      Ask my portfolio
    </span>
  </button>
);

export default ChatButton;
