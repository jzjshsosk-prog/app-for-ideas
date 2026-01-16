
import React from 'react';
import { Message } from '../types';
import CodeBlock from './CodeBlock';
import { Bot, User, Loader2, Sparkle } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  onApplyCode?: (code: string, fileName?: string) => void;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onApplyCode }) => {
  const isModel = message.role === 'model';

  const renderContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        const match = part.match(/```(\w*)\n?([\s\S]*?)```/);
        const language = match ? match[1] : '';
        const code = match ? match[2] : part.slice(3, -3);
        return (
          <CodeBlock 
            key={index} 
            language={language} 
            code={code} 
            onApply={onApplyCode}
          />
        );
      }
      
      return (
        <div key={index} className="whitespace-pre-wrap mb-4 text-slate-300 leading-relaxed text-sm sm:text-base">
          {part.split(/(\*\*.*?\*\*)/g).map((subPart, i) => {
            if (subPart.startsWith('**') && subPart.endsWith('**')) {
              return <strong key={i} className="text-white font-bold">{subPart.slice(2, -2)}</strong>;
            }
            return subPart;
          })}
        </div>
      );
    });
  };

  return (
    <div className={`flex w-full ${isModel ? 'justify-start' : 'justify-end'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
      <div className={`flex max-w-full md:max-w-[85%] ${isModel ? 'flex-row' : 'flex-row-reverse'} gap-6`}>
        <div className={`flex-shrink-0 w-10 h-10 rounded-2xl flex items-center justify-center border shadow-xl ${
          isModel ? 'bg-indigo-600 border-indigo-500' : 'bg-white/5 border-white/10'
        }`}>
          {isModel ? <Sparkle size={18} className="text-white" /> : <User size={18} className="text-white" />}
        </div>
        
        <div className={`flex flex-col ${isModel ? 'items-start' : 'items-end'}`}>
          <div className={`px-2 py-1 ${isModel ? 'text-left' : 'text-right'}`}>
            {message.isThinking ? (
              <div className="flex items-center gap-3 py-4 text-indigo-400">
                <Loader2 className="animate-spin" size={18} />
                <span className="text-[10px] font-black uppercase tracking-widest italic">Computing Logic...</span>
              </div>
            ) : (
              <div className="max-w-prose">
                {renderContent(message.content)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;
