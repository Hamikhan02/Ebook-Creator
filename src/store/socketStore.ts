import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from './authStore';

interface SocketStore {
  socket: Socket | null;
  isConnected: boolean;
  reconnecting: boolean;
  error: string | null;
  
  connectSocket: () => void;
  disconnectSocket: () => void;
  joinProject: (projectId: string) => void;
  leaveProject: (projectId: string) => void;
  sendMessage: (data: {
    projectId: string;
    content: string;
    type?: string;
    replyTo?: string;
  }) => void;
  emitTyping: (projectId: string) => void;
  emitStopTyping: (projectId: string) => void;
  testConnection: () => any;
  forceReconnect: () => void;
}

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,
  isConnected: false,
  reconnecting: false,
  error: null,

  connectSocket: () => {
    const { socket } = get();
    if (socket?.connected) {
      console.log('Socket already connected');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      console.error('No authentication token found');
      set({ error: 'No authentication token found' });
      return;
    }

    console.log('Connecting to Socket.io...', {
      url: 'http://localhost:5000',
      hasToken: !!token,
      tokenStart: token.substring(0, 20) + '...'
    });
    
    const newSocket = io('http://localhost:5000', {
      auth: {
        token
      },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      transports: ['polling', 'websocket'], // Try both transports
      forceNew: true // Force new connection
    });

    newSocket.on('connect', () => {
      console.log('Socket.io connected successfully', {
        id: newSocket.id,
        transport: newSocket.io.engine.transport.name,
        upgraded: newSocket.io.engine.upgraded
      });
      set({ 
        socket: newSocket, 
        isConnected: true, 
        reconnecting: false, 
        error: null 
      });
    });

    newSocket.on('disconnect', (reason) => {
      console.log('Socket.io disconnected:', reason);
      set({ 
        isConnected: false, 
        error: `Disconnected: ${reason}` 
      });
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket.io connection error:', error);
      console.error('Connection error details:', {
        message: error.message,
        description: error.description,
        context: error.context,
        type: error.type
      });
      set({ 
        error: `Connection error: ${error.message}`,
        reconnecting: false 
      });
    });

    newSocket.on('reconnect', (attemptNumber) => {
      console.log('Socket.io reconnected on attempt:', attemptNumber);
      set({ 
        isConnected: true, 
        reconnecting: false, 
        error: null 
      });
    });

    newSocket.on('reconnect_attempt', (attemptNumber) => {
      console.log('Socket.io reconnection attempt:', attemptNumber);
      set({ reconnecting: true });
    });

    newSocket.on('reconnect_error', (error) => {
      console.error('Socket.io reconnection error:', error);
      set({ 
        error: `Reconnection failed: ${error.message}`,
        reconnecting: false 
      });
    });

    newSocket.on('reconnect_failed', () => {
      console.error('Socket.io reconnection failed');
      set({ 
        error: 'Unable to reconnect to server',
        reconnecting: false 
      });
    });

    // Handle server errors
    newSocket.on('error', (error) => {
      console.error('Socket.io server error:', error);
      set({ error: error.message });
    });

    set({ socket: newSocket });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ 
        socket: null, 
        isConnected: false, 
        reconnecting: false,
        error: null 
      });
    }
  },

  joinProject: (projectId: string) => {
    const { socket, isConnected } = get();
    if (socket && isConnected) {
      socket.emit('join-project', projectId);
      console.log(`Joined project room: ${projectId}`);
    }
  },

  leaveProject: (projectId: string) => {
    const { socket, isConnected } = get();
    if (socket && isConnected) {
      socket.emit('leave-project', projectId);
      console.log(`Left project room: ${projectId}`);
    }
  },

  sendMessage: (data) => {
    const { socket, isConnected } = get();
    if (socket && isConnected) {
      socket.emit('send-message', data);
    } else {
      set({ error: 'Cannot send message: Not connected to server' });
    }
  },

  emitTyping: (projectId: string) => {
    const { socket, isConnected } = get();
    if (socket && isConnected) {
      socket.emit('typing', { projectId });
    }
  },

  emitStopTyping: (projectId: string) => {
    const { socket, isConnected } = get();
    if (socket && isConnected) {
      socket.emit('stop-typing', { projectId });
    }
  },

  // Debug and test functions
  testConnection: () => {
    const { socket, isConnected } = get();
    console.log('=== SOCKET CONNECTION TEST ===');
    console.log('Socket object:', socket);
    console.log('Is connected:', isConnected);
    console.log('Socket ID:', socket?.id);
    console.log('Socket connected state:', socket?.connected);
    console.log('Transport type:', socket?.io?.engine?.transport?.name);
    console.log('Auth token present:', !!localStorage.getItem('token'));
    
    return {
      hasSocket: !!socket,
      isConnected,
      socketId: socket?.id,
      reallyConnected: socket?.connected,
      transport: socket?.io?.engine?.transport?.name,
      hasToken: !!localStorage.getItem('token')
    };
  },

  forceReconnect: () => {
    const { socket } = get();
    if (socket) {
      console.log('Forcing socket reconnection...');
      socket.disconnect();
      socket.connect();
    } else {
      console.log('No socket to reconnect, creating new connection...');
      get().connectSocket();
    }
  },
}));

// Auto-connect when auth state changes
useAuthStore.subscribe((state, prevState) => {
  const socketStore = useSocketStore.getState();
  
  if (state.isAuthenticated && !prevState?.isAuthenticated) {
    // User logged in
    console.log('User authenticated, connecting socket...');
    socketStore.connectSocket();
  } else if (!state.isAuthenticated && prevState?.isAuthenticated) {
    // User logged out
    console.log('User logged out, disconnecting socket...');
    socketStore.disconnectSocket();
  }
});
