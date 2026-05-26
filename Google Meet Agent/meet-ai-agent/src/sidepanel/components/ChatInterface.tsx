import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { useChatStore } from '../stores/chatStore';
import { useActionStore } from '../stores/actionStore';
import { callAI, GeminiQuotaError } from '@/ai/ai-client';
import { buildChatPrompt } from '@/ai/prompt-builder';
import { STORAGE_KEYS } from '@/shared/constants';
import type { MeetingContext } from '@/shared/types';

export function ChatInterface() {
  const { messages, isThinking, addMessage, setThinking } = useChatStore();
  const { transcript, aiUnavailable, quotaRetryAt, setQuotaRetryAt } = useActionStore();
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = async () => {
    if (!input.trim() || isThinking) return;

    const question = input.trim();
    addMessage({ id: Date.now().toString(), sender: 'user', content: question, timestamp: new Date() });
    setInput('');
    setThinking(true);

    try {
      let content: string;

      if (quotaRetryAt && Date.now() < quotaRetryAt) {
        const retryTime = new Date(quotaRetryAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        content = `API quota reached — the extension will retry at ${retryTime}. Try again then, or switch to a higher-quota model in Settings.`;
      } else if (aiUnavailable) {
        content =
          "I'm unable to answer on this network — the AI service is blocked by the corporate firewall. You can still view the live transcript in the Actions tab.";
      } else {
        const stored = await chrome.storage.session.get(STORAGE_KEYS.MEETING_CONTEXT);
        const context: MeetingContext | undefined = stored[STORAGE_KEYS.MEETING_CONTEXT];

        const recentTranscript = transcript
          .slice(-20)
          .map((f) => `${f.speaker}: ${f.text}`)
          .join('\n');

        const history = messages
          .slice(-6)
          .map((m) => `${m.sender === 'user' ? 'You' : 'Agent'}: ${m.content}`)
          .join('\n');

        const { systemPrompt, userPrompt } = buildChatPrompt(context, recentTranscript, history, question);
        content = await callAI(systemPrompt, userPrompt, { mimeType: 'text/plain', temperature: 0.7 });
      }

      addMessage({ id: (Date.now() + 1).toString(), sender: 'agent', content, timestamp: new Date() });
    } catch (err) {
      console.error('[MeetAI] Chat error:', err);
      if (err instanceof GeminiQuotaError) {
        setQuotaRetryAt(Date.now() + err.retryAfterMs);
      }
      addMessage({
        id: (Date.now() + 1).toString(),
        sender: 'agent',
        content: `Sorry, I couldn't process that right now. ${err instanceof Error ? err.message : 'Please try again.'}`,
        timestamp: new Date(),
      });
    } finally {
      setThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4">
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
                  message.sender === 'user' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <span className="text-xs opacity-60 mt-1 block">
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

          {isThinking && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-blue-600" />
              </div>
              <div className="bg-gray-100 rounded-lg px-3 py-2">
                <span className="flex gap-1 items-center h-5">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </span>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="p-3 border-t border-gray-200 bg-white">
        <div className="flex gap-2 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask the agent or give a command..."
            rows={1}
            className="flex-1 resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[40px] max-h-[120px] overflow-y-auto"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isThinking}
            className="h-10 w-10 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 disabled:opacity-40 hover:bg-blue-700 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
}
