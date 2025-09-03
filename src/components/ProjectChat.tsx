import React, { useState, useEffect, useRef } from 'react';
import { Send, Reply, Edit3, Trash2, MoreVertical, Smile } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSocketStore } from '../store/socketStore';
import { messagesAPI } from '../services/api';

interface Message {
  _id: string;
  projectId: string;
  userId: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  content: string;
  type: 'text' | 'system' | 'file' | 'image';
  edited: boolean;
  editedAt?: Date;
  replyTo?: {
    _id: string;
    content: string;
    userId: {
      _id: string;
      name: string;
    };
  };
  createdAt: string;
}

interface ProjectChatProps {
  projectId: string;
  projectTitle: string;
}

export const ProjectChat: React.FC<ProjectChatProps> = ({ projectId, projectTitle }) => {
  const { user } = useAuthStore();
  const { socket, isConnected, connectSocket, joinProject, leaveProject, testConnection, forceReconnect } = useSocketStore();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [editingMessage, setEditingMessage] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  
  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  
  useEffect(() => {
    scrollToBottom();
  }, [messages]);
  
  // Load messages immediately when component mounts
  useEffect(() => {
    if (projectId) {
      loadMessages();
    }
    
    // Fallback timeout to ensure loading never gets stuck
    const fallbackTimeout = setTimeout(() => {
      console.warn('Chat loading fallback triggered - stopping loader');
      setLoading(false);
    }, 15000); // 15 second fallback
    
    return () => clearTimeout(fallbackTimeout);
  }, [projectId]);

  // Connect to socket and join project room
  useEffect(() => {
    if (!isConnected && user) {
      connectSocket();
    }
    
    if (isConnected && projectId) {
      joinProject(projectId);
    }
    
    return () => {
      if (isConnected && projectId) {
        leaveProject(projectId);
      }
    };
  }, [isConnected, projectId, user?.id]); // Use user.id instead of user object
  
  // Socket event listeners
  useEffect(() => {
    if (!socket) return;
    
    const handleNewMessage = (message: Message) => {
      setMessages(prev => [...prev, message]);
    };
    
    const handleMessageEdited = (message: Message) => {
      setMessages(prev => prev.map(msg => 
        msg._id === message._id ? message : msg
      ));
    };
    
    const handleMessageDeleted = (data: { messageId: string; projectId: string }) => {
      if (data.projectId === projectId) {
        setMessages(prev => prev.filter(msg => msg._id !== data.messageId));
      }
    };
    
    const handleUserTyping = (data: { userId: string; userName: string; projectId: string }) => {
      if (data.projectId === projectId && data.userId !== user?._id) {
        setTypingUsers(prev => new Set([...prev, data.userName]));
      }
    };
    
    const handleUserStopTyping = (data: { userId: string; projectId: string }) => {
      if (data.projectId === projectId) {
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          // Remove user by finding their name (we'd need to track userId -> name mapping)
          return newSet;
        });
      }
    };
    
    const handleSocketError = (error: { message: string }) => {
      console.error('Socket error:', error);
    };
    
    socket.on('new-message', handleNewMessage);
    socket.on('message-edited', handleMessageEdited);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('user-typing', handleUserTyping);
    socket.on('user-stop-typing', handleUserStopTyping);
    socket.on('error', handleSocketError);
    
    return () => {
      socket.off('new-message', handleNewMessage);
      socket.off('message-edited', handleMessageEdited);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('user-typing', handleUserTyping);
      socket.off('user-stop-typing', handleUserStopTyping);
      socket.off('error', handleSocketError);
    };
  }, [socket, projectId, user]);
  
  const loadMessages = async () => {
    if (!projectId) {
      setLoading(false);
      return;
    }
    
    try {
      setLoading(true);
      console.log('Loading messages for project:', projectId);
      console.log('User authenticated:', !!user);
      console.log('API Base URL:', process.env.NODE_ENV);
      
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), 10000)
      );
      
      const response = await Promise.race([
        messagesAPI.getByProject(projectId),
        timeoutPromise
      ]) as any;
      
      console.log('Messages loaded:', response.data);
      setMessages(response.data.messages || []);
    } catch (error: any) {
      console.error('Error loading messages:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        code: error.code
      });
      
      // Set empty messages on error so UI can still render
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };
  
  const sendMessage = async () => {
    if (!newMessage.trim() || sending || !socket) return;
    
    try {
      setSending(true);
      
      socket.emit('send-message', {
        projectId,
        content: newMessage.trim(),
        type: 'text',
        replyTo: replyingTo?._id
      });
      
      setNewMessage('');
      setReplyingTo(null);
      
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
      
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };
  
  const handleTyping = () => {
    if (!socket || !projectId) return;
    
    socket.emit('typing', { projectId });
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop-typing', { projectId });
    }, 2000);
  };
  
  const startEdit = (message: Message) => {
    setEditingMessage(message._id);
    setEditContent(message.content);
  };
  
  const saveEdit = async () => {
    if (!editingMessage || !editContent.trim()) return;
    
    try {
      await messagesAPI.edit(editingMessage, editContent.trim());
      setEditingMessage(null);
      setEditContent('');
    } catch (error) {
      console.error('Error editing message:', error);
    }
  };
  
  const cancelEdit = () => {
    setEditingMessage(null);
    setEditContent('');
  };
  
  const deleteMessage = async (messageId: string) => {
    if (!window.confirm('Are you sure you want to delete this message?')) return;
    
    try {
      await messagesAPI.delete(messageId);
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };
  
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  const shouldShowDateSeparator = (currentMsg: Message, prevMsg: Message | null) => {
    if (!prevMsg) return true;
    
    const currentDate = new Date(currentMsg.createdAt).toDateString();
    const prevDate = new Date(prevMsg.createdAt).toDateString();
    
    return currentDate !== prevDate;
  };
  
  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };
  
  if (loading) {
    return (
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-800">Project Chat</h3>
          <p className="text-sm text-gray-600">{projectTitle}</p>
        </div>
        
        {/* Loading State */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-500">Loading chat messages...</p>
            <p className="text-xs text-gray-400 mt-2">Project: {projectId}</p>
            <div className="mt-3 space-y-2">
              <button 
                onClick={() => {
                  console.log('Manual chat refresh triggered');
                  loadMessages();
                }}
                className="block text-xs text-blue-600 hover:text-blue-700 underline"
              >
                Retry loading
              </button>
              <button 
                onClick={async () => {
                  console.log('Testing messages API endpoint...');
                  try {
                    const testResponse = await messagesAPI.test(projectId);
                    console.log('API test successful:', testResponse.data);
                    alert('API test successful! Check console for details.');
                  } catch (error) {
                    console.error('API test failed:', error);
                    alert('API test failed! Check console for details.');
                  }
                }}
                className="block text-xs text-green-600 hover:text-green-700 underline"
              >
                Test API connection
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 bg-gray-50">
        <h3 className="text-lg font-semibold text-gray-800">Project Chat</h3>
        <p className="text-sm text-gray-600">{projectTitle}</p>
        {!isConnected && (
          <div className="text-xs text-red-600 mt-1">
            Disconnected - Trying to reconnect... 
            <button 
              onClick={() => connectSocket()} 
              className="ml-2 text-blue-600 underline hover:text-blue-700"
            >
              Retry connection
            </button>
          </div>
        )}
      </div>
      
      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-400 mb-2">💬</div>
            <p className="text-gray-500">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((message, index) => {
            const prevMessage = index > 0 ? messages[index - 1] : null;
            const showDateSeparator = shouldShowDateSeparator(message, prevMessage);
            const isOwnMessage = message.userId._id === user?.id;
            
            return (
              <div key={message._id}>
                {/* Date Separator */}
                {showDateSeparator && (
                  <div className="flex items-center justify-center py-2">
                    <div className="px-3 py-1 bg-gray-200 rounded-full text-xs text-gray-600">
                      {formatDate(message.createdAt)}
                    </div>
                  </div>
                )}
                
                {/* Message */}
                <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-xs lg:max-w-md ${isOwnMessage ? 'order-1' : ''}`}>
                    {/* Reply Context */}
                    {message.replyTo && (
                      <div className="text-xs text-gray-500 mb-1 pl-3 border-l-2 border-gray-300">
                        <div className="font-medium">{message.replyTo.userId.name}</div>
                        <div className="truncate">{message.replyTo.content}</div>
                      </div>
                    )}
                    
                    <div className={`relative group ${
                      isOwnMessage 
                        ? 'bg-blue-600 text-white rounded-l-lg rounded-tr-lg' 
                        : 'bg-gray-200 text-gray-800 rounded-r-lg rounded-tl-lg'
                    } px-4 py-2`}>
                      {/* Message Content */}
                      {editingMessage === message._id ? (
                        <div className="space-y-2">
                          <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full p-2 text-gray-800 bg-white border rounded resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                            rows={2}
                            autoFocus
                          />
                          <div className="flex space-x-2">
                            <button
                              onClick={saveEdit}
                              className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                            >
                              Save
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="text-xs px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="whitespace-pre-wrap">{message.content}</div>
                          {message.edited && (
                            <div className={`text-xs mt-1 ${isOwnMessage ? 'text-blue-200' : 'text-gray-500'}`}>
                              (edited)
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Message Actions */}
                      <div className="absolute top-0 -right-20 opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="flex space-x-1 bg-white border rounded-lg shadow-lg p-1">
                          <button
                            onClick={() => setReplyingTo(message)}
                            className="p-1 text-gray-600 hover:text-blue-600 rounded"
                            title="Reply"
                          >
                            <Reply size={14} />
                          </button>
                          {isOwnMessage && (
                            <>
                              <button
                                onClick={() => startEdit(message)}
                                className="p-1 text-gray-600 hover:text-yellow-600 rounded"
                                title="Edit"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => deleteMessage(message._id)}
                                className="p-1 text-gray-600 hover:text-red-600 rounded"
                                title="Delete"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Message Info */}
                    <div className={`flex items-center mt-1 text-xs text-gray-500 space-x-2 ${
                      isOwnMessage ? 'justify-end' : 'justify-start'
                    }`}>
                      {!isOwnMessage && (
                        <>
                          <div className="w-4 h-4 bg-gray-400 rounded-full flex items-center justify-center text-white text-xs">
                            {getUserInitials(message.userId.name)}
                          </div>
                          <span className="font-medium">{message.userId.name}</span>
                          <span>•</span>
                        </>
                      )}
                      <span>{formatTime(message.createdAt)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        
        {/* Typing Indicator */}
        {typingUsers.size > 0 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
            <span>
              {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
            </span>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>
      
      {/* Reply Context */}
      {replyingTo && (
        <div className="p-3 border-t bg-gray-50 flex items-center justify-between">
          <div className="flex-1">
            <div className="text-xs text-gray-600">Replying to {replyingTo.userId.name}</div>
            <div className="text-sm text-gray-800 truncate">{replyingTo.content}</div>
          </div>
          <button
            onClick={() => setReplyingTo(null)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
      
      {/* Message Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex space-x-2">
          <div className="flex-1">
            <textarea
              ref={textareaRef}
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
                
                // Auto-resize textarea
                const textarea = e.target;
                textarea.style.height = 'auto';
                textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px';
              }}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={1}
              disabled={sending || !isConnected}
            />
          </div>
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending || !isConnected}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Send message"
          >
            <Send size={18} />
          </button>
        </div>
        
        {!isConnected && (
          <div className="bg-red-50 border border-red-200 rounded p-2 mt-2">
            <div className="text-xs text-red-600 mb-2">
              ⚠️ Unable to send messages - Connection lost
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={() => connectSocket()}
                className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
              >
                Reconnect
              </button>
              <button 
                onClick={() => {
                  const debugInfo = testConnection();
                  console.log('Socket debug info:', debugInfo);
                  alert(`Socket Debug Info:\nHas Socket: ${debugInfo.hasSocket}\nIs Connected: ${debugInfo.isConnected}\nSocket ID: ${debugInfo.socketId}\nTransport: ${debugInfo.transport}\nHas Token: ${debugInfo.hasToken}`);
                }}
                className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700"
              >
                Debug Info
              </button>
              <button 
                onClick={() => forceReconnect()}
                className="text-xs bg-purple-600 text-white px-2 py-1 rounded hover:bg-purple-700"
              >
                Force Reconnect
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
