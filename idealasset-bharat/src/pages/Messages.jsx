import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

function formatTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

const Messages = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(location.state?.conversationId || null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const activeChat = chats.find((c) => c.id === activeChatId);

  const loadConversations = async () => {
    if (!isAuthenticated) {
      setChats([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/messages/conversations');
      setChats(data.conversations || []);
    } catch (err) {
      setError(err.message || 'Unable to load conversations.');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conversationId) => {
    if (!conversationId || !isAuthenticated) return;
    try {
      const data = await apiRequest(`/api/messages/conversations/${conversationId}`);
      setActiveMessages(data.messages || []);
      setChats((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    } catch (err) {
      setError(err.message || 'Unable to load messages.');
    }
  };

  useEffect(() => {
    loadConversations();
  }, [isAuthenticated]);

  useEffect(() => {
    if (activeChatId && isAuthenticated) {
      loadMessages(activeChatId);
    }
  }, [activeChatId, isAuthenticated]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeMessages]);

  useEffect(() => {
    const globalNav = document.querySelector('nav');
    if (globalNav) {
      globalNav.style.transform = activeChatId ? 'translateY(100%)' : 'translateY(0)';
      globalNav.style.transition = 'transform 0.3s ease-out';
    }
    return () => {
      if (globalNav) globalNav.style.transform = 'translateY(0)';
    };
  }, [activeChatId]);

  const handleSelectChat = (id) => {
    setActiveChatId(id);
  };

  const handleCloseChat = () => {
    setActiveChatId(null);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChatId) return;

    const text = inputText.trim();
    setInputText('');

    try {
      const data = await apiRequest(`/api/messages/conversations/${activeChatId}`, {
        method: 'POST',
        body: { text },
      });
      setActiveMessages((prev) => [...prev, data.message]);
      setChats((prev) =>
        prev.map((c) =>
          c.id === activeChatId
            ? { ...c, lastMessageText: text, lastMessageAt: data.message.createdAt }
            : c
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to send message.');
      setInputText(text);
    }
  };

  const filteredChats = chats.filter((chat) => {
    const q = searchTerm.toLowerCase();
    return (
      !q ||
      (chat.participant?.name || '').toLowerCase().includes(q) ||
      (chat.asset?.title || '').toLowerCase().includes(q) ||
      (chat.lastMessageText || '').toLowerCase().includes(q)
    );
  });

  return (
    <main className="pt-16 min-h-screen bg-surface">
      <div className="flex flex-col w-full h-full relative">

        {/* Conversation List View */}
        <div className="flex flex-col w-full pb-24">
          <div className="px-container-margin py-sm bg-surface sticky top-16 z-10 shadow-[0_2px_10px_rgba(10,42,107,0.05)]">
            <div className="flex items-center gap-sm bg-surface-container-low rounded-full px-md py-sm transition-colors focus-within:bg-surface-container">
              <span className="material-symbols-outlined text-on-surface-variant">search</span>
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 bg-transparent border-none focus:outline-none text-body-md font-body-md text-on-surface placeholder:text-on-surface-variant/50"
                placeholder="Search messages..."
                type="text"
              />
            </div>
          </div>

          <div className="px-container-margin py-xs flex flex-col gap-xs mt-sm">
            {!isAuthenticated ? (
              <div className="bg-surface-container-lowest rounded-xl p-lg text-center shadow-sm flex flex-col items-center gap-sm mt-md">
                <span className="material-symbols-outlined text-[40px] text-primary">chat_bubble</span>
                <p className="font-body-md text-on-surface">Sign in to message institutions and manage inquiries.</p>
                <button
                  onClick={() => navigate('/auth', { state: { from: '/messages' } })}
                  className="bg-primary text-on-primary px-lg py-sm rounded-full font-semibold text-label-md cursor-pointer"
                >
                  Log In / Sign Up
                </button>
              </div>
            ) : loading ? (
              <p className="text-center text-body-md text-on-surface-variant py-8">Loading conversations...</p>
            ) : error ? (
              <div className="bg-red-50 border border-red-200 text-red-700 text-body-sm px-md py-sm rounded-xl">
                {error}
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[48px] opacity-40 mb-2">forum</span>
                <p className="font-body-md">No conversations yet.</p>
                <button
                  onClick={() => navigate('/explore')}
                  className="mt-sm text-primary font-semibold text-label-md cursor-pointer"
                >
                  Explore spaces to message an institution →
                </button>
              </div>
            ) : (
              filteredChats.map((chat) => {
                const name = chat.participant?.name || 'User';
                const avatar = chat.participant?.avatar;
                const tag = chat.booking?.status ? `Booking: ${chat.booking.status}` : chat.asset?.title || 'Inquiry';

                return (
                  <button
                    key={chat.id}
                    onClick={() => handleSelectChat(chat.id)}
                    className={`chat-item flex items-center gap-md p-sm rounded-xl transition-all duration-200 active:scale-[0.98] text-left w-full cursor-pointer ${
                      chat.unreadCount > 0 ? 'bg-surface-container-low font-semibold' : 'hover:bg-surface-container-lowest'
                    }`}
                  >
                    <div className="relative flex-shrink-0">
                      {avatar ? (
                        <img className="w-14 h-14 rounded-full object-cover shadow-sm" alt={name} src={avatar} />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center font-headline-md text-headline-md shadow-sm">
                          {name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                      )}
                      {chat.unreadCount > 0 && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary-container rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow-sm ring-2 ring-surface">
                          {chat.unreadCount}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-xs">
                        <h3 className="font-headline-md text-body-md text-on-surface truncate">{name}</h3>
                        <span className={`font-label-md text-label-md ${chat.unreadCount > 0 ? 'text-primary-container font-bold' : 'text-on-surface-variant'}`}>
                          {formatTime(chat.lastMessageAt)}
                        </span>
                      </div>
                      <p className={`font-body-sm text-body-sm truncate ${chat.unreadCount > 0 ? 'text-on-surface font-semibold' : 'text-on-surface-variant'}`}>
                        {chat.lastMessageText || 'Start the conversation...'}
                      </p>
                      <div className="flex items-center gap-xs mt-1">
                        <span className="px-2 py-0.5 rounded-sm font-label-md text-[10px] bg-surface-variant text-on-surface-variant truncate max-w-full">
                          {tag}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Individual Chat Screen Overlay */}
        <div
          className={`fixed inset-0 z-[60] bg-surface flex flex-col pt-safe transition-transform duration-300 ease-out ${
            activeChatId ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {activeChat && (
            <>
              {/* Chat Header */}
              <div className="h-16 px-container-margin flex items-center gap-md bg-[#0A2A6B] text-white shadow-md relative z-20">
                <button
                  onClick={handleCloseChat}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined">arrow_back</span>
                </button>
                <div className="flex items-center gap-sm flex-1 min-w-0">
                  <img
                    className="w-10 h-10 rounded-full object-cover"
                    alt={activeChat.participant?.name || 'User'}
                    src={activeChat.participant?.avatar || '/profile.jpg'}
                  />
                  <div className="flex flex-col min-w-0">
                    <h2 className="font-headline-md text-body-md font-semibold truncate text-white">
                      {activeChat.participant?.name || 'User'}
                    </h2>
                    <span className="font-label-md text-[10px] text-white/80 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-secondary-container rounded-full animate-pulse"></span>
                      {activeChat.participant?.role || 'Member'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pinned Asset/Booking Context */}
              {activeChat.asset && (
                <div className="bg-surface-container-low px-container-margin py-sm shadow-[0_2px_15px_rgba(10,42,107,0.08)] relative z-10">
                  <div className="flex gap-sm items-center bg-white rounded-lg p-sm shadow-sm relative overflow-hidden">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary"></div>
                    <img
                      className="w-12 h-12 rounded bg-surface-container object-cover"
                      alt={activeChat.asset.title}
                      src={resolveMediaUrl(activeChat.asset.images?.[0])}
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-body-md text-body-sm font-semibold text-on-surface truncate">
                        {activeChat.asset.title}
                      </h4>
                      <p className="font-label-md text-[11px] text-on-surface-variant truncate mt-0.5">
                        {activeChat.booking?.bookingCode
                          ? `Booking #${activeChat.booking.bookingCode} • ${activeChat.booking.status}`
                          : activeChat.asset.location?.displayLocation || ''}
                      </p>
                    </div>
                    <button
                      onClick={() => navigate(`/asset/${activeChat.asset._id}`)}
                      className="px-3 py-1.5 bg-secondary-container/30 text-on-secondary-container rounded-full font-label-md text-[10px] whitespace-nowrap hover:bg-secondary-container/50 transition-colors cursor-pointer"
                    >
                      View Asset
                    </button>
                  </div>
                </div>
              )}

              {/* Chat Messages Area */}
              <div className="flex-1 overflow-y-auto px-container-margin py-md flex flex-col gap-sm bg-surface">
                {activeMessages.map((msg) => {
                  const senderId = msg.sender?._id || msg.sender;
                  const isMe = senderId === user?.id;
                  return (
                    <div
                      key={msg._id}
                      className={`flex flex-col max-w-[85%] ${isMe ? 'self-end items-end mt-sm' : 'self-start items-start'}`}
                    >
                      <div
                        className={`p-sm rounded-2xl shadow-sm font-body-md text-body-sm ${
                          isMe
                            ? 'bg-primary text-on-primary rounded-tr-sm'
                            : 'bg-surface-container-low text-on-surface rounded-tl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <div className="flex items-center gap-1 mt-1 mx-1">
                        <span className="font-label-md text-[10px] text-on-surface-variant">
                          {formatTime(msg.createdAt)}
                        </span>
                        {isMe && (
                          <span className="material-symbols-outlined text-[12px] text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>
                            done_all
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form
                onSubmit={handleSend}
                className="p-sm bg-white border-t border-surface-container-high shadow-[0_-4px_20px_rgba(10,42,107,0.05)] pb-safe relative z-20"
              >
                <div className="flex items-end gap-sm bg-surface rounded-xl p-xs shadow-inner">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                    className="flex-1 bg-transparent border-none focus:outline-none resize-none py-2.5 px-2 font-body-md text-body-sm text-on-surface max-h-[100px]"
                    placeholder="Type a message..."
                    rows={1}
                  />
                  <button
                    type="submit"
                    className="w-10 h-10 flex-shrink-0 flex items-center justify-center bg-primary-container text-white rounded-full hover:bg-primary transition-colors shadow-sm mb-0.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>send</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
};

export default Messages;
