import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { SOCKET_EVENTS } from '../utils/constants';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [viewerCount, setViewerCount] = useState(0);
  const [onlineClassrooms, setOnlineClassrooms] = useState([]);
  const [broadcastStatus, setBroadcastStatus] = useState(null);
  const [activeAlert, setActiveAlert] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [overlays, setOverlays] = useState([]);
  const [captions, setCaptions] = useState(null);
  const [ttsPayload, setTtsPayload] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setConnected(false);
      }
      return;
    }

    const newSocket = io(window.location.origin, {
      auth: { token },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 20000,
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      setConnected(false);
    });

    // Viewer tracking
    newSocket.on(SOCKET_EVENTS.VIEWER_COUNT, (data) => {
      setViewerCount(data.totalViewers);
      setOnlineClassrooms(data.classrooms || []);
    });

    // Broadcast events
    newSocket.on(SOCKET_EVENTS.BROADCAST_START, (data) => {
      setBroadcastStatus({ isLive: true, ...data });
    });

    newSocket.on(SOCKET_EVENTS.BROADCAST_STOP, () => {
      setBroadcastStatus({ isLive: false });
    });

    newSocket.on(SOCKET_EVENTS.BROADCAST_HEALTH, (data) => {
      setBroadcastStatus(prev => ({ ...prev, health: data }));
    });

    // Notifications
    newSocket.on(SOCKET_EVENTS.NOTIFICATION_NEW, (data) => {
      setNotifications(prev => [data, ...prev].slice(0, 50));
    });

    // Alerts
    newSocket.on(SOCKET_EVENTS.ALERT_TRIGGER, (data) => {
      setActiveAlert(data);
    });

    newSocket.on(SOCKET_EVENTS.ALERT_DEACTIVATE, () => {
      setActiveAlert(null);
    });

    // Overlays
    newSocket.on(SOCKET_EVENTS.OVERLAY_UPDATE, (data) => {
      setOverlays(Array.isArray(data) ? data : [data]);
    });

    newSocket.on(SOCKET_EVENTS.OVERLAY_REMOVE, () => {
      setOverlays([]);
    });

    // TTS
    newSocket.on(SOCKET_EVENTS.TTS_PLAY, (data) => {
      setTtsPayload(data);
    });

    // Captions
    newSocket.on(SOCKET_EVENTS.CAPTION_UPDATE, (data) => {
      setCaptions(data);
    });

    // Classroom events
    newSocket.on(SOCKET_EVENTS.CLASSROOM_ONLINE, (data) => {
      setOnlineClassrooms(prev => {
        if (prev.find(c => c.classroomId === data.classroomId)) return prev;
        return [...prev, data];
      });
    });

    newSocket.on(SOCKET_EVENTS.CLASSROOM_OFFLINE, (data) => {
      setOnlineClassrooms(prev => prev.filter(c => c.classroomId !== data.classroomId));
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider value={{
      socket, connected, viewerCount, onlineClassrooms,
      broadcastStatus, activeAlert, notifications, overlays,
      captions, ttsPayload,
      setActiveAlert, setNotifications, setCaptions, setTtsPayload,
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
}
