
import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Settings as SettingsIcon, 
  Plus, 
  Send, 
  Terminal,
  ChevronRight,
  Trash2,
  Cpu,
  Key,
  FolderOpen,
  FileCode,
  Package,
  Save,
  Zap,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  HelpCircle,
  Sparkles,
  Rocket,
  Palette,
  Layout,
  Code,
  ArrowRight,
  Activity,
  MessageSquare,
  AlertCircle,
  ShieldAlert
} from 'lucide-react';
import { Message, ModelConfig, AppFile } from './types';
import { MODELS, DEFAULT_CONFIG, UI_STRINGS } from './constants';
import { geminiService } from './services/gemini';
import ChatMessage from './components/ChatMessage';
import BuildModal from './components/BuildModal';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [files, setFiles] = useState<AppFile[]>([
    { id: '1', name: 'main.dart', content: '// FILE: main.dart\nimport \'package:flutter/material.dart\';\n\nvoid main() {\n  runApp(const MyApp());\n}\n\nclass MyApp extends StatelessWidget {\n  const MyApp({super.key});\n  @override\n  Widget build(BuildContext context) {\n    return MaterialApp(\n      debugShowCheckedModeBanner: false,\n      theme: ThemeData(useMaterial3: true, colorSchemeSeed: Colors.indigo),\n      home: Scaffold(\n        appBar: AppBar(title: const Text("My First App")),\n        body: const Center(child: Text("Tell the AI what to build next!")),\n      ),\n    );\n  }\n}', language: 'dart' }
  ]);
  const [activeFileId, setActiveFileId] = useState<string | null>('1');
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCodeVisible, setIsCodeVisible] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBuildModalOpen, setIsBuildModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [lastUpdatedFile, setLastUpdatedFile] = useState<string | null>(null);
  const [config, setConfig] = useState<ModelConfig>(DEFAULT_CONFIG);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleOpenKeyPicker = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        // Immediately allow the user to try again, assuming selection was successful
        // This mitigates the race condition described in the guidelines.
      } catch (e) {
        console.error("Failed to open key picker", e);
      }
    } else {
      alert("API Key selection is managed by the platform environment.");
    }
  };

  const handleApplyCode = (code: string, fileName?: string) => {
    let targetFileId = activeFileId;

    if (fileName) {
      const existingFile = files.find(f => f.name.toLowerCase().includes(fileName.toLowerCase()));
      if (existingFile) {
        targetFileId = existingFile.id;
      } else {
        const newFile: AppFile = {
          id: Date.now().toString(),
          name: fileName,
          content: code,
          language: fileName.split('.').pop() || 'dart'
        };
        setFiles(prev => [...prev, newFile]);
        setActiveFileId(newFile.id);
        setLastUpdatedFile(newFile.id);
        setTimeout(() => setLastUpdatedFile(null), 3000);
        return;
      }
    }

    if (targetFileId) {
      setFiles(prev => prev.map(f => f.id === targetFileId ? { ...f, content: code } : f));
      setActiveFileId(targetFileId);
      setLastUpdatedFile(targetFileId);
      setTimeout(() => setLastUpdatedFile(null), 3000);
    }
  };

  const parseSuggestions = (content: string): { cleanContent: string; options: string[] } => {
    const match = content.match(/\[OPTIONS:\s*(.*?)\]/);
    if (match) {
      const options = match[1].split('|').map(o => o.trim());
      const cleanContent = content.replace(/\[OPTIONS:\s*(.*?)\]/, '').trim();
      return { cleanContent, options };
    }
    return { cleanContent: content, options: [] };
  };

  const handleSubmit = async (e?: React.FormEvent, customInput?: string) => {
    e?.preventDefault();
    const finalInput = customInput || input;
    if (!finalInput.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: finalInput,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const projectContext = files.map(f => `FILE: ${f.name}\n${f.content}`).join('\n\n');
    const enrichedInput = `[CONTEXT]\n${projectContext}\n\n[USER REQUEST]\n${finalInput}`;

    const modelMessageId = (Date.now() + 1).toString();
    const initialModelMessage: Message = {
      id: modelMessageId,
      role: 'model',
      content: '',
      timestamp: new Date(),
      isThinking: true
    };

    setMessages(prev => [...prev, initialModelMessage]);

    try {
      let fullContent = '';
      const streamHistory = [...messages, { ...userMessage, content: enrichedInput }];
      const stream = geminiService.streamChat(streamHistory, config);
      
      for await (const chunk of stream) {
        fullContent += chunk;
        setMessages(prev => prev.map(msg => 
          msg.id === modelMessageId 
            ? { ...msg, content: fullContent, isThinking: false } 
            : msg
        ));
      }

      const { cleanContent, options } = parseSuggestions(fullContent);
      
      setMessages(prev => prev.map(msg => 
        msg.id === modelMessageId 
          ? { ...msg, content: cleanContent, suggestions: options } 
          : msg
      ));

      if (autoSync) {
        const codeBlocks = fullContent.match(/```(?:\w*)\n?([\s\S]*?)```/g);
        if (codeBlocks) {
          codeBlocks.forEach(block => {
            const code = block.match(/```(?:\w*)\n?([\s\S]*?)```/)?.[1] || "";
            const fileMatch = code.match(/\/\/\s*FILE:\s*([^\n\r]+)/i);
            if (fileMatch) handleApplyCode(code, fileMatch[1].trim());
          });
        }
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      let errorText = "The logic engine encountered a critical disruption. Check your connection or retry.";
      let suggestions: string[] = ["Retry Request"];

      if (error.message === "QUOTA_EXCEEDED") {
        errorText = "### ⚠️ Capacity Limit Reached\n\nYour current project has exceeded its allowed quota. To continue building at high speed, please switch to a project with a paid billing account or wait for the cooldown.\n\n*   **Free Tier**: Limited to a few requests per minute.\n*   **Paid Tier**: High throughput and unlimited scaling.";
        suggestions = ["Switch API Key", "Retry in 60s"];
      } else if (error.message === "API_KEY_EXPIRED") {
        errorText = "### 🔑 Authentication Error\n\nThe current API key is no longer valid. Please re-authenticate to restore the connection.";
        suggestions = ["Switch API Key"];
      }

      setMessages(prev => prev.map(msg => 
        msg.id === modelMessageId 
          ? { ...msg, content: errorText, isThinking: false, suggestions: suggestions } 
          : msg
      ));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (opt: string) => {
    if (opt.toLowerCase().includes("switch") || opt.toLowerCase().includes("key")) {
      handleOpenKeyPicker();
    } else {
      const cleanedOpt = opt.toLowerCase().includes("retry") ? messages[messages.length - 2]?.content || "" : opt;
      handleSubmit(undefined, cleanedOpt);
    }
  };

  const activeFile = files.find(f => f.id === activeFileId);
  const lastMessage = messages[messages.length - 1];
  const showSuggestions = lastMessage?.role === 'model' && lastMessage.suggestions && lastMessage.suggestions.length > 0 && !isLoading;

  return (
    <div className="flex h-screen bg-[#050608] text-slate-100 overflow-hidden font-inter selection:bg-indigo-500/30">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/5 blur-[120px]"></div>
      </div>

      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-[#0c0e12] border-r border-white/5 transition-all duration-500 ease-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xs font-black uppercase tracking-widest text-slate-600">Project Manager</h2>
            <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-white/5 rounded-full text-slate-500">
              <Plus className="rotate-45" size={20} />
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto pr-2">
            {files.map(file => (
              <button 
                key={file.id}
                onClick={() => { setActiveFileId(file.id); setIsSidebarOpen(false); }}
                className={`w-full group text-left px-4 py-3 rounded-2xl flex items-center justify-between transition-all ${
                  activeFileId === file.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileCode size={18} />
                  <span className="text-sm font-bold truncate">{file.name}</span>
                </div>
                {lastUpdatedFile === file.id && <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
              </button>
            ))}
          </div>
          <button 
            onClick={() => { setIsSettingsOpen(true); setIsSidebarOpen(false); }}
            className="mt-6 p-4 bg-white/5 hover:bg-white/10 rounded-2xl flex items-center gap-3 transition-all text-slate-400"
          >
            <SettingsIcon size={18} />
            <span className="text-xs font-black uppercase tracking-widest">Settings</span>
          </button>
        </div>
      </div>

      <main className="flex-1 flex flex-col relative">
        <header className="h-20 flex items-center justify-between px-8 bg-[#050608]/50 backdrop-blur-2xl border-b border-white/5 z-20">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(true)} className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all">
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 rounded-lg">
                <Activity size={16} className="text-emerald-500" />
              </div>
              <div className="flex flex-col">
                <span className="text-[8px] font-black text-slate-600 uppercase tracking-widest">Logic Engine</span>
                <span className="text-xs font-bold text-white/90">{activeFile?.name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsCodeVisible(!isCodeVisible)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all border ${
                isCodeVisible ? 'bg-white text-black border-white' : 'bg-white/5 text-white/60 border-white/5 hover:bg-white/10'
              }`}
            >
              <Code size={16} />
              {isCodeVisible ? 'Hide Code' : 'Show Code'}
            </button>
            <button 
              onClick={() => setIsBuildModalOpen(true)}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 active:scale-95 flex items-center gap-2"
            >
              <Rocket size={16} />
              Export
            </button>
          </div>
        </header>

        <div className="flex-1 relative flex overflow-hidden">
          <div className={`flex-1 flex flex-col transition-all duration-500 ${isCodeVisible ? 'w-1/2 opacity-40 blur-[4px] pointer-events-none' : 'w-full'}`}>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-12 max-w-4xl mx-auto w-full space-y-10 scroll-smooth pb-32">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-12 animate-in fade-in duration-700">
                  <div className="relative group">
                    <div className="absolute -inset-10 bg-indigo-600/10 rounded-full blur-3xl animate-pulse"></div>
                    <Sparkles size={64} className="text-indigo-500 relative" />
                  </div>
                  <div className="space-y-4 max-w-sm">
                    <h1 className="text-3xl font-black text-white tracking-tight">App Setup Wizard</h1>
                    <p className="text-slate-500 text-sm leading-relaxed">
                      Choose a project type to start our design consultation.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
                    {[
                      { icon: <Layout />, label: "Shopping App", text: "Design a modern store with products." },
                      { icon: <Palette />, label: "Travel Guide", text: "Create a beautiful place explorer." },
                      { icon: <Activity />, label: "Task Tracker", text: "Build a productivity dashboard." },
                      { icon: <MessageSquare />, label: "Chat UI", text: "Implement a messaging interface." }
                    ].map((item, i) => (
                      <button 
                        key={i}
                        onClick={() => handleSubmit(undefined, `I want to build a ${item.label}. Let's start with the basic layout.`)}
                        className="p-6 bg-white/5 border border-white/5 rounded-[32px] hover:bg-white/[0.08] hover:border-white/10 text-left transition-all group flex items-start gap-4"
                      >
                        <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-2xl group-hover:scale-110 transition-transform">
                          {item.icon}
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-black text-white">{item.label}</p>
                          <p className="text-[11px] text-slate-500 leading-normal">{item.text}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map(msg => (
                  <ChatMessage key={msg.id} message={msg} onApplyCode={handleApplyCode} />
                ))
              )}
            </div>

            <div className="absolute bottom-0 inset-x-0 p-6 md:p-12 z-10 bg-gradient-to-t from-[#050608] via-[#050608]/90 to-transparent">
              <div className="max-w-4xl mx-auto space-y-6">
                
                {showSuggestions && (
                  <div className="flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
                    {lastMessage.suggestions?.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSuggestionClick(opt)}
                        className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all active:scale-95 shadow-lg flex items-center gap-2 ${
                          opt.toLowerCase().includes("switch") || opt.toLowerCase().includes("key")
                            ? "bg-amber-500 border border-amber-600 text-white hover:bg-amber-400"
                            : "bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-600 hover:text-white"
                        }`}
                      >
                        {opt.toLowerCase().includes("switch") || opt.toLowerCase().includes("key") ? <Key size={14} /> : <ArrowRight size={14} />}
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-[32px] opacity-10 group-focus-within:opacity-30 blur-xl transition-all duration-500"></div>
                  <div className="relative flex items-end gap-3 bg-[#11141a]/90 backdrop-blur-2xl border border-white/5 focus-within:border-indigo-500/50 rounded-[32px] p-4 pr-3 shadow-2xl">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSubmit();
                        }
                      }}
                      placeholder="Ask the engine or pick an option above..."
                      className="flex-1 bg-transparent border-none focus:ring-0 text-slate-200 py-3 px-4 resize-none min-h-[50px] max-h-48 text-base placeholder:text-slate-600"
                      rows={1}
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !input.trim()}
                      className={`p-4 rounded-2xl transition-all ${
                        isLoading || !input.trim() 
                          ? 'bg-white/5 text-white/10' 
                          : 'bg-indigo-600 text-white hover:scale-105 active:scale-95 shadow-xl shadow-indigo-600/30'
                      }`}
                    >
                      {isLoading ? <RefreshCw className="animate-spin" size={20} /> : <Send size={20} />}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className={`
            absolute inset-y-0 right-0 z-30 w-full md:w-1/2 bg-[#0c0e12] border-l border-white/5 transition-all duration-700 ease-in-out
            ${isCodeVisible ? 'translate-x-0' : 'translate-x-full'}
          `}>
             <div className="h-full flex flex-col">
                <div className="flex items-center justify-between px-8 py-6 border-b border-white/5">
                   <div className="flex items-center gap-4">
                      <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
                        <Terminal size={18} />
                      </div>
                      <h3 className="font-black text-xs uppercase tracking-[0.2em]">Source Code: <span className="text-white">{activeFile?.name}</span></h3>
                   </div>
                   <button onClick={() => setIsCodeVisible(false)} className="p-2 hover:bg-white/5 rounded-full text-slate-500">
                     <ArrowRight size={20} />
                   </button>
                </div>
                <textarea 
                  value={activeFile?.content || ''}
                  onChange={(e) => {
                    if (activeFileId) {
                      setFiles(files.map(f => f.id === activeFileId ? { ...f, content: e.target.value } : f));
                    }
                  }}
                  className="flex-1 bg-transparent p-8 fira-code text-[13px] text-slate-400 resize-none focus:outline-none leading-relaxed overflow-auto scrollbar-hide"
                  spellCheck={false}
                />
                <div className="p-6 bg-white/5 border-t border-white/5 flex items-center justify-between">
                   <div className="flex items-center gap-3">
                     <div className={`w-2 h-2 rounded-full ${lastUpdatedFile === activeFileId ? 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]' : 'bg-slate-700'}`}></div>
                     <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">
                       {lastUpdatedFile === activeFileId ? 'Propagating Logic...' : 'Framework Sync Active'}
                     </span>
                   </div>
                   <button onClick={() => setFiles([...files])} className="text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-indigo-300">
                     Force Save
                   </button>
                </div>
             </div>
          </div>
        </div>

        {isBuildModalOpen && (
          <BuildModal projectName={activeFile?.name.split('.')[0] || 'App'} onClose={() => setIsBuildModalOpen(false)} projectFiles={files} />
        )}

        {isSettingsOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#050608]/90 backdrop-blur-3xl animate-in fade-in zoom-in duration-300">
            <div className="bg-[#11141a] border border-white/5 w-full max-w-lg rounded-[40px] shadow-2xl overflow-hidden">
              <div className="p-10 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-indigo-500 rounded-2xl shadow-lg shadow-indigo-500/20">
                    <SettingsIcon size={24} className="text-white" />
                  </div>
                  <h3 className="text-2xl font-black text-white tracking-tight">System Settings</h3>
                </div>
                <button onClick={() => setIsSettingsOpen(false)} className="p-3 hover:bg-white/5 rounded-full transition-colors text-slate-500">
                  <Plus size={28} className="rotate-45" />
                </button>
              </div>
              <div className="p-10 space-y-10">
                <div className="space-y-4">
                  <label className="block text-[10px] font-black text-slate-600 uppercase tracking-widest">Model Brain</label>
                  <div className="grid grid-cols-1 gap-3">
                    {MODELS.map(m => (
                      <button
                        key={m.id}
                        onClick={() => setConfig({ ...config, model: m.id })}
                        className={`w-full p-6 rounded-3xl text-left border-2 transition-all ${
                          config.model === m.id ? 'bg-indigo-600/10 border-indigo-500 shadow-xl shadow-indigo-500/10' : 'bg-white/5 border-transparent'
                        }`}
                      >
                        <p className="font-black text-sm text-white uppercase tracking-widest">{m.name}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                   <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-black text-slate-600 uppercase tracking-widest">Billing & Limits</label>
                      <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-indigo-400 hover:underline">Billing Docs</a>
                   </div>
                   <button 
                    onClick={handleOpenKeyPicker}
                    className="w-full p-6 bg-white/5 border border-white/5 rounded-3xl flex items-center justify-between hover:border-amber-500/50 transition-all group"
                   >
                     <div className="flex items-center gap-4">
                        <ShieldAlert className="text-amber-500" size={20} />
                        <div className="text-left">
                          <p className="text-sm font-bold text-white">Select Paid API Key</p>
                          <p className="text-[10px] text-slate-500">Bypass 429 Rate Limits</p>
                        </div>
                     </div>
                     <ChevronRight className="text-slate-700 group-hover:translate-x-1 transition-transform" />
                   </button>
                </div>
              </div>
              <div className="p-10 pt-0">
                <button onClick={() => setIsSettingsOpen(false)} className="w-full py-5 bg-indigo-600 rounded-3xl font-black text-sm uppercase tracking-widest shadow-2xl shadow-indigo-600/30">Commit Changes</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
