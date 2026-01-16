
import React, { useState } from 'react';
import { Copy, Check, Zap, Sparkles } from 'lucide-react';

interface CodeBlockProps {
  language: string;
  code: string;
  onApply?: (code: string, fileName?: string) => void;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code, onApply }) => {
  const [copied, setCopied] = useState(false);
  const [applied, setApplied] = useState(false);

  const fileMatch = code.match(/\/\/\s*FILE:\s*([^\n\r]+)/i);
  const detectedFileName = fileMatch ? fileMatch[1].trim() : undefined;

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApply = () => {
    if (onApply) {
      onApply(code, detectedFileName);
      setApplied(true);
      setTimeout(() => setApplied(false), 2000);
    }
  };

  return (
    <div className="relative group my-6 rounded-[24px] overflow-hidden border border-slate-800 bg-[#0d1117] shadow-2xl">
      <div className="flex items-center justify-between px-5 py-3 bg-[#161b22] border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-1.5 bg-slate-800 rounded-lg">
            <Sparkles size={12} className="text-indigo-400" />
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {detectedFileName || 'App Code'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {onApply && (
            <button
              onClick={handleApply}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold transition-all ${
                applied ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/30' : 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/30 hover:bg-indigo-600/20'
              }`}
            >
              {applied ? <Check size={12} /> : <Zap size={12} fill="currentColor" />}
              {applied ? 'Magic Applied' : 'Apply to My App'}
            </button>
          )}
          <button onClick={handleCopy} className="text-slate-500 hover:text-white transition-colors">
            {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
          </button>
        </div>
      </div>
      <div className="p-6 overflow-x-auto fira-code text-[13px] leading-relaxed text-slate-400 bg-[#0d1117]">
        <pre><code>{code.trim()}</code></pre>
      </div>
    </div>
  );
};

export default CodeBlock;
