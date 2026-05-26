import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  content: string;
  timestamp: Date;
}

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'agent',
      content: 'Hi! I\'m listening to the meeting and capturing action items. You can also ask me questions or give me commands directly.',
      timestamp: new Date(Date.now() - 300000),
    },
  ]);
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');

    // Simulate agent response
    setTimeout(() => {
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        content: getAgentResponse(input),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, agentMessage]);
    }, 800);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.sender === 'agent' && (
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-blue-600" />
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-lg px-3 py-2 ${
                  message.sender === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <span className="text-xs opacity-70 mt-1 block">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              {message.sender === 'user' && (
                <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex gap-2 items-end">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask the agent or give a command..."
            className="resize-none min-h-[44px] max-h-[120px]"
            rows={1}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim()}
            size="sm"
            className="h-11 px-3 shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Press Enter to send, Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}

// Simulate agent responses
function getAgentResponse(userInput: string): string {
  const input = userInput.toLowerCase();

  if (input.includes('schedule') || input.includes('meeting')) {
    return 'I\'ll scan calendars for available times. When would you like to meet, and who should I include?';
  }

  if (input.includes('email') || input.includes('draft')) {
    return 'I can draft an email for you. Who should it go to, and what\'s the main message?';
  }

  if (input.includes('summarize') || input.includes('summary')) {
    return 'I\'ll create a summary of the meeting so far. This includes 3 action items captured, with Mark and Sarah as primary stakeholders.';
  }

  if (input.includes('agenda') || input.includes('topic')) {
    return 'Based on the calendar invite, today\'s agenda includes: 1) Q2 roadmap review, 2) Budget allocation, 3) Team capacity planning. Currently discussing item 1.';
  }

  if (input.includes('stop') || input.includes('pause')) {
    return 'Understood. I\'ll pause action detection but continue listening. Let me know when you\'re ready to resume.';
  }

  return 'Got it. I\'m here to help with scheduling meetings, drafting emails, creating tickets, or answering questions about the meeting. What would you like me to do?';
}
