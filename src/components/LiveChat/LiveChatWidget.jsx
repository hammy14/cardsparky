import React, { useState, useRef, useEffect } from 'react';
import './LiveChatWidget.css';

const LiveChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'support',
      text: 'Welcome to CardSparky Support! How can we help you today?',
      timestamp: new Date(Date.now() - 5 * 60000),
      status: 'delivered'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [responseTime, setResponseTime] = useState('2-5 min');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      sender: 'user',
      text: inputValue,
      timestamp: new Date(),
      status: 'sent'
    };

    setMessages([...messages, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate support response
    setTimeout(() => {
      const supportMessage = {
        id: messages.length + 2,
        sender: 'support',
        text: generateSupportResponse(inputValue),
        timestamp: new Date(),
        status: 'delivered'
      };
      setMessages(prev => [...prev, supportMessage]);
      setIsTyping(false);
    }, 2000);
  };

  const generateSupportResponse = (userMessage) => {
    const responses = {
      'price': 'I can help you with pricing information. What specific card are you asking about?',
      'grade': 'For grading questions, I recommend checking our Grading 101 guide in the Learn Hub. Would you like me to help with something specific?',
      'ebay': 'eBay integration is available in the My Cards section. You can search for cards and compare prices across multiple platforms.',
      'help': 'I\'m here to help! What would you like to know about CardSparky?',
      'default': 'Thanks for your message! A support specialist will be with you shortly. Is there anything else I can help with in the meantime?'
    };

    const lowerMessage = userMessage.toLowerCase();
    for (const [key, response] of Object.entries(responses)) {
      if (lowerMessage.includes(key)) {
        return response;
      }
    }
    return responses.default;
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Chat Widget Button */}
      <button
        className="live-chat-button"
        onClick={() => setIsOpen(!isOpen)}
        title="Open Live Chat"
      >
        <span className="chat-icon">💬</span>
        {!isOpen && <span className="unread-badge">1</span>}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="live-chat-window">
          {/* Header */}
          <div className="chat-header">
            <div className="header-content">
              <h3>CardSparky Support</h3>
              <p className="response-time">
                <span className="status-dot online"></span>
                Response time: {responseTime}
              </p>
            </div>
            <button
              className="close-btn"
              onClick={() => setIsOpen(false)}
              title="Close chat"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map(message => (
              <div
                key={message.id}
                className={`message ${message.sender === 'user' ? 'user-message' : 'support-message'}`}
              >
                <div className="message-content">
                  <p className="message-text">{message.text}</p>
                  <span className="message-time">{formatTime(message.timestamp)}</span>
                </div>
                {message.sender === 'user' && (
                  <span className="message-status">
                    {message.status === 'sent' && '✓'}
                    {message.status === 'delivered' && '✓✓'}
                  </span>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="message support-message typing">
                <div className="message-content">
                  <div className="typing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area">
            <textarea
              className="chat-input"
              placeholder="Type your message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              rows="3"
            />
            <button
              className="send-btn"
              onClick={handleSendMessage}
              disabled={!inputValue.trim()}
              title="Send message"
            >
              Send
            </button>
          </div>

          {/* Footer */}
          <div className="chat-footer">
            <p>We typically reply within {responseTime}</p>
          </div>
        </div>
      )}
    </>
  );
};

export default LiveChatWidget;
