import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { io, Socket } from 'socket.io-client';
import { X, Send, MessageSquare, Zap } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SOCKET_URL, API_URL } from '../api/config';
import { Parcel, User, Message } from '../types';

interface ChatModalProps {
  visible: boolean;
  parcel: Parcel | null;
  currentUser: User;
  onClose: () => void;
}

const QUICK_REPLIES = [
  '📌 ถึงหน้าห้องแล้วครับ',
  '📦 วางของไว้หน้าห้องแล้วครับ',
  '🕒 สะดวกรับของไหมครับ',
  '👍 กำลังออกไปรับครับ',
  '🙏 ขอบคุณมากครับ',
];

export const ChatModal: React.FC<ChatModalProps> = ({
  visible,
  parcel,
  currentUser,
  onClose,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const flatListRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (!visible || !parcel) return;

    const loadHistory = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${API_URL}/messages/${parcel.id}`);
        if (res.ok) {
          const data: Message[] = await res.json();
          setMessages(data);
        }
      } catch (e) {
        console.error('Failed to fetch messages:', e);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_parcel_room', parcel.id);
    });

    socket.on('new_message', (msg: Message) => {
      setMessages((prev) =>
        prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
      );
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [visible, parcel]);

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !parcel) return;

    const payload = {
      parcelId: parcel.id,
      senderId: currentUser.id,
      senderRole: currentUser.role,
      text,
    };

    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('send_message', payload);
    } else {
      fetch(`${API_URL}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
        .then((res) => res.json())
        .then((saved: Message) => {
          setMessages((prev) =>
            prev.some((m) => m.id === saved.id) ? prev : [...prev, saved]
          );
        })
        .catch((err) => console.error(err));
    }

    if (!textToSend) {
      setInputText('');
    }
  };

  if (!parcel) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <SafeAreaView edges={['bottom']} style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={styles.headerInfo}>
              <View style={styles.headerTitleRow}>
                <MessageSquare size={20} color="#2563EB" />
                <Text style={styles.headerTitle}>แชทประจำพัสดุ</Text>
              </View>
              <Text style={styles.headerSubtitle}>
                {parcel.trackingNo} • {parcel.recipientName} ({parcel.destination})
              </Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Quick Replies */}
          <View style={styles.quickRepliesContainer}>
            <View style={styles.quickTitleRow}>
              <Zap size={14} color="#F59E0B" />
              <Text style={styles.quickTitle}>ข้อความด่วน (Quick Replies):</Text>
            </View>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={QUICK_REPLIES}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.quickChip}
                  onPress={() => handleSendMessage(item)}
                >
                  <Text style={styles.quickChipText}>{item}</Text>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.quickListContent}
            />
          </View>

          {/* Messages List */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#2563EB" />
              <Text style={styles.loadingText}>กำลังโหลดข้อความ...</Text>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              style={styles.messagesList}
              contentContainerStyle={styles.messagesContent}
              renderItem={({ item }) => {
                const isMe = item.senderId === currentUser.id;
                return (
                  <View
                    style={[
                      styles.messageBubbleContainer,
                      isMe ? styles.myBubbleContainer : styles.otherBubbleContainer,
                    ]}
                  >
                    <Text style={styles.senderLabel}>
                      {item.sender?.name ||
                        (item.senderRole === 'STAFF' ? 'เจ้าหน้าที่' : 'ผู้รับ')}
                    </Text>
                    <View
                      style={[
                        styles.messageBubble,
                        isMe ? styles.myBubble : styles.otherBubble,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          isMe ? styles.myMessageText : styles.otherMessageText,
                        ]}
                      >
                        {item.text}
                      </Text>
                    </View>
                    <Text style={styles.timeLabel}>
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    ยังไม่มีข้อความ สามารถพิมพ์หรือเลือกข้อความด่วนด้านบนได้เลย
                  </Text>
                </View>
              }
            />
          )}

          {/* Input Footer */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="พิมพ์ข้อความที่นี่..."
              placeholderTextColor="#94A3B8"
              value={inputText}
              onChangeText={setInputText}
              returnKeyType="send"
              onSubmitEditing={() => handleSendMessage()}
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                !inputText.trim() && styles.sendBtnDisabled,
              ]}
              onPress={() => handleSendMessage()}
              disabled={!inputText.trim()}
            >
              <Send size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '82%',
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  quickRepliesContainer: {
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  quickTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  quickTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  quickListContent: {
    paddingHorizontal: 12,
    gap: 6,
  },
  quickChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  quickChipText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 12,
  },
  messageBubbleContainer: {
    maxWidth: '80%',
  },
  myBubbleContainer: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  otherBubbleContainer: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  senderLabel: {
    fontSize: 10,
    color: '#94A3B8',
    marginBottom: 2,
    marginHorizontal: 4,
    fontWeight: '600',
  },
  messageBubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  myBubble: {
    backgroundColor: '#2563EB',
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#F1F5F9',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#FFFFFF',
  },
  otherMessageText: {
    color: '#1E293B',
  },
  timeLabel: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 2,
    marginHorizontal: 4,
  },
  emptyContainer: {
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: '#F8FAFC',
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
});
