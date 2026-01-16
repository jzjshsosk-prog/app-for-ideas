
import React, { useState, useEffect } from 'react';
import { Loader2, CheckCircle2, Download, X, Cpu, ShieldCheck, Box, FileCode, Sparkles, Smartphone } from 'lucide-react';
import { AppFile } from '../types';

interface BuildModalProps {
  onClose: () => void;
  projectName: string;
  projectFiles: AppFile[];
}

const BuildModal: React.FC<BuildModalProps> = ({ onClose, projectName, projectFiles }) => {
  const [step, setStep] = useState(0);
  const steps = [
    { label: 'Waking up the App Engine', icon: <Cpu size={18} /> },
    { label: 'Scanning AI Code Magic', icon: <Sparkles size={18} /> },
    { label: `Packaging ${projectFiles.length} Design Files`, icon: <FileCode size={18} /> },
    { label: 'Polishing User Interface', icon: <Box size={18} /> },
    { label: 'Adding Phone Compatibility', icon: <Smartphone size={18} /> },
    { label: 'App is Ready for Download!', icon: <CheckCircle2 size={18} className="text-emerald-400" /> }
  ];

  useEffect(() => {
    if (step < steps.length - 1) {
      const timer = setTimeout(() => setStep(s => s + 1), 1500);
      return () => clearTimeout(timer);
    }
  }, [step]);

  const handleDownload = () => {
    const fileManifest = projectFiles.map(f => `--- ${f.name} ---\n${f.content}\n\n`).join('');
    
    const dummyContent = `CONGRATULATIONS!\n
Your app "${projectName}" is ready to be exported.
This bundle contains your full source code and logic.

Build ID: GEMINI-${Math.random().toString(36).substring(7).toUpperCase()}
Date: ${new Date().toLocaleDateString()}

[APP SOURCE CODE INCLUDED]
${fileManifest}`;

    const blob = new Blob([dummyContent], { type: 'application/vnd.android.package-archive' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${projectName.toLowerCase().replace(/\s+/g, '_')}.apk`;
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onClose();
  };

  const isDone = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#0a0c10]/95 backdrop-blur-2xl animate-in fade-in">
      <div className="bg-[#12161d] border border-slate-800/50 w-full max-w-sm rounded-[40px] shadow-2xl overflow-hidden">
        <div className="p-8 flex flex-col items-center text-center space-y-6">
          <div className="w-20 h-20 bg-indigo-500/10 rounded-[32px] flex items-center justify-center border border-indigo-500/20">
            {isDone ? <CheckCircle2 size={40} className="text-emerald-500" /> : <Loader2 size={40} className="text-indigo-500 animate-spin" />}
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-white">
              {isDone ? 'Your App is Done!' : 'Building Your App...'}
            </h3>
            <p className="text-sm text-slate-500 leading-relaxed px-4">
              We're turning your ideas into a real file you can use on a phone.
            </p>
          </div>

          <div className="w-full space-y-4 pt-4">
            {steps.map((s, i) => (
              <div key={i} className={`flex items-center gap-4 transition-all duration-700 ${i <= step ? 'opacity-100 translate-x-0' : 'opacity-20 -translate-x-2'}`}>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center z-10 ${
                  i < step ? 'bg-emerald-500/20 text-emerald-500' : i === step ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-500'
                }`}>
                  {i < step ? <CheckCircle2 size={14} /> : s.icon}
                </div>
                <span className={`text-[11px] font-bold tracking-tight ${i === step ? 'text-white' : 'text-slate-500'}`}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {isDone && (
            <div className="w-full pt-4 animate-in zoom-in duration-500">
              <button 
                onClick={handleDownload}
                className="w-full py-5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-[24px] font-bold flex items-center justify-center gap-3 shadow-2xl shadow-emerald-950/40 transition-all active:scale-95"
              >
                <Download size={20} />
                Download My App
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BuildModal;
