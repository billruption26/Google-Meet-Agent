import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: Date;
}

const WELCOME: ChatMessage = {
  id: 'welcome',
  sender: 'agent',
  content: "Hi! I'm listening to the meeting and capturing action items. You can also ask me questions or give me commands directly.",
  timestamp: new Date(),
};

interface ChatStore {
  messages: ChatMessage[];
  isThinking: boolean;
  addMessage: (msg: ChatMessage) => void;
  setThinking: (v: boolean) => void;
  reset: () => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [WELCOME],
  isThinking: false,
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  setThinking: (isThinking) => set({ isThinking }),
  reset: () => set({ messages: [{ ...WELCOME, timestamp: new Date() }], isThinking: false }),
}));
