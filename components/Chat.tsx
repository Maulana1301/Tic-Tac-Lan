import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from '../types';

interface ChatProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  myPeerId: string;
}

const Chat: React.FC<ChatProps> = ({ messages, onSendMessage, myPeerId }) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onSendMessage(input);
      setInput('');
    }
  };

  return (
    <div className="w-full bg-slate-900/50 rounded-xl border border-slate-700 flex flex-col h-48 overflow-hidden mt-4">
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-hide">
        {messages.length === 0 && (
           <p className="text-xs text-slate-600 text-center mt-4">Belum ada pesan. Sapa lawanmu!</p>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.isSystem ? 'items-center' : (msg.sender === 'Me' ? 'items-end' : 'items-start')}`}>
            {msg.isSystem ? (
                <span className="text-[10px] text-yellow-500/80 bg-yellow-900/20 px-2 py-0.5 rounded-full">{msg.text}</span>
            ) : (
                <div className={`max-w-[85%] rounded-lg px-3 py-1.5 text-xs ${
                    msg.sender === 'Me' 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-slate-700 text-slate-200 rounded-bl-none'
                }`}>
                    <span className="font-bold block text-[9px] opacity-70 mb-0.5">{msg.sender === 'Me' ? 'Anda' : msg.sender}</span>
                    {msg.text}
                </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={handleSend} className="p-2 bg-slate-800/50 border-t border-slate-700 flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ketik pesan..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
        />
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
          Kirim
        </button>
      </form>
    </div>
  );
};

export default Chat;