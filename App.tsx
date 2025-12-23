
import React, { useState, useRef, useEffect } from 'react';
import { DocumentState, SimplificationLevel, Message } from './types';
import { simplifyDocument, chatWithDocument } from './services/geminiService';
import { 
  FileText, 
  Upload, 
  Zap, 
  MessageSquare, 
  RefreshCcw, 
  ChevronRight, 
  HelpCircle,
  X,
  Send,
  Loader2,
  BookOpen
} from 'lucide-react';

const App: React.FC = () => {
  const [activeDoc, setActiveDoc] = useState<DocumentState | null>(null);
  const [level, setLevel] = useState<SimplificationLevel>(SimplificationLevel.TEEN);
  const [explanation, setExplanation] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setActiveDoc({
        name: file.name,
        type: file.type,
        mimeType: file.type,
        content: result
      });
      // Auto-simplify on upload
      triggerSimplification({
        name: file.name,
        type: file.type,
        mimeType: file.type,
        content: result
      }, level);
    };

    if (file.type.startsWith('image/')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const triggerSimplification = async (doc: DocumentState, targetLevel: SimplificationLevel) => {
    setIsLoading(true);
    setExplanation('');
    try {
      const res = await simplifyDocument(doc, targetLevel);
      setExplanation(res);
    } catch (error) {
      console.error(error);
      setExplanation("Sorry, I encountered an error while trying to simplify that document. Please check your API key and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || !activeDoc || isChatLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userInput,
      timestamp: Date.now()
    };

    setChatMessages(prev => [...prev, userMsg]);
    setUserInput('');
    setIsChatLoading(true);

    try {
      const history = chatMessages.map(m => ({
        role: m.role,
        parts: [{ text: m.content }]
      }));

      const response = await chatWithDocument(activeDoc, history, userInput);
      
      const modelMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: response || "I couldn't process that.",
        timestamp: Date.now()
      };
      setChatMessages(prev => [...prev, modelMsg]);
    } catch (error) {
      console.error(error);
    } finally {
      setIsChatLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-morphism border-b border-slate-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-xl">
            <Zap className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800">Samjhao AI</h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Simplify Everything</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           {activeDoc && (
             <button 
               onClick={() => { setActiveDoc(null); setExplanation(''); setChatMessages([]); }}
               className="text-sm font-medium text-slate-500 hover:text-red-500 flex items-center gap-1 transition-colors"
             >
               <X className="w-4 h-4" /> Reset
             </button>
           )}
           <div className="h-6 w-[1px] bg-slate-200"></div>
           <a href="https://leap.in/blueprint/omk3z/samjhao-ai" target="_blank" className="text-xs text-indigo-600 font-bold hover:underline">Built on Leap</a>
        </div>
      </nav>

      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Input & Controls */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {!activeDoc ? (
            <div className="bg-white rounded-3xl border-2 border-dashed border-slate-300 p-12 flex flex-col items-center justify-center text-center gap-6 hover:border-indigo-400 transition-colors group cursor-pointer relative overflow-hidden">
              <input 
                type="file" 
                className="absolute inset-0 opacity-0 cursor-pointer" 
                onChange={handleFileUpload}
                accept=".txt,.md,.jpg,.jpeg,.png"
              />
              <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <Upload className="w-10 h-10 text-indigo-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-800">Drop your document here</h3>
                <p className="text-slate-500 mt-2 max-w-xs">Upload images of contracts, long articles, or technical specs. We'll handle the rest.</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 mt-4 text-xs font-medium text-slate-400">
                <span className="px-3 py-1 bg-slate-100 rounded-full">Images (OCR)</span>
                <span className="px-3 py-1 bg-slate-100 rounded-full">Text Files</span>
                <span className="px-3 py-1 bg-slate-100 rounded-full">Markdown</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-slate-100 rounded-lg">
                      <FileText className="w-5 h-5 text-slate-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800 truncate max-w-[200px]">{activeDoc.name}</h4>
                      <p className="text-xs text-slate-500 uppercase">{activeDoc.type || 'Document'}</p>
                    </div>
                  </div>
                  <button className="text-slate-400 hover:text-slate-600">
                    <RefreshCcw className="w-4 h-4" onClick={() => triggerSimplification(activeDoc, level)} />
                  </button>
                </div>
                
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Explanation Level</label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(SimplificationLevel).map((l) => (
                      <button
                        key={l}
                        onClick={() => {
                          setLevel(l);
                          triggerSimplification(activeDoc, l);
                        }}
                        className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          level === l 
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Document Preview (If text) */}
              {!activeDoc.mimeType.startsWith('image/') && (
                <div className="bg-slate-100 rounded-2xl p-5 border border-slate-200">
                   <div className="flex items-center gap-2 mb-3 text-slate-500">
                     <BookOpen className="w-4 h-4" />
                     <span className="text-xs font-bold uppercase tracking-wider">Source Text Preview</span>
                   </div>
                   <div className="text-sm text-slate-600 line-clamp-[10] leading-relaxed italic">
                     {activeDoc.content}
                   </div>
                </div>
              )}
              {activeDoc.mimeType.startsWith('image/') && (
                <div className="bg-slate-100 rounded-2xl p-2 border border-slate-200 overflow-hidden">
                   <img src={activeDoc.content} alt="Preview" className="w-full h-auto rounded-xl object-contain max-h-[300px]" />
                </div>
              )}
            </div>
          )}

          {/* Quick Stats/Tips */}
          <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
            <h4 className="flex items-center gap-2 text-indigo-900 font-bold mb-2">
              <HelpCircle className="w-4 h-4" /> Why Samjhao?
            </h4>
            <p className="text-sm text-indigo-700 leading-relaxed">
              We use <strong>Gemini 3 Flash</strong> to perform deep semantic analysis. 
              Instead of just summarizing, we re-contextualize information for your chosen audience level.
            </p>
          </div>
        </div>

        {/* Right Column: Results & Chat */}
        <div className="lg:col-span-7 flex flex-col gap-6 h-full min-h-[600px]">
          {/* Explanation Section */}
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 flex flex-col overflow-hidden min-h-[400px]">
            <div className="border-b border-slate-100 px-8 py-5 flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <h2 className="font-bold text-slate-800">Simplified Reality</h2>
              </div>
              <div className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-bold uppercase tracking-widest">
                Target: {level}
              </div>
            </div>

            <div className="p-8 flex-1 overflow-y-auto">
              {!activeDoc ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
                  <div className="p-6 bg-slate-50 rounded-full">
                    <ChevronRight className="w-10 h-10 opacity-20" />
                  </div>
                  <p className="text-sm font-medium">Upload a document to see the magic</p>
                </div>
              ) : isLoading ? (
                <div className="h-full flex flex-col items-center justify-center gap-4 py-20">
                  <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                  <div className="space-y-1 text-center">
                    <p className="text-slate-800 font-bold">Samjhao is thinking...</p>
                    <p className="text-slate-500 text-sm">Decoding jargon and rebuilding for you.</p>
                  </div>
                </div>
              ) : (
                <div className="prose prose-slate prose-indigo max-w-none prose-headings:font-bold prose-h1:text-2xl prose-h2:text-xl prose-p:text-slate-600 prose-p:leading-relaxed">
                  <div dangerouslySetInnerHTML={{ __html: formatMarkdown(explanation) }} />
                </div>
              )}
            </div>
          </div>

          {/* Chat Interface */}
          {activeDoc && (
            <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 flex flex-col flex-1 max-h-[500px]">
              <div className="px-8 py-4 border-b border-slate-100 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-800 text-sm">Have a question? Ask about the doc</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center py-10 opacity-50 flex flex-col items-center gap-2">
                    <HelpCircle className="w-8 h-8 text-slate-300" />
                    <p className="text-xs font-medium italic">Example: "What does clause 4.2 mean?" or "Who is the primary contact?"</p>
                  </div>
                )}
                {chatMessages.map(m => (
                  <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                      m.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-slate-50 text-slate-700 border border-slate-100 rounded-tl-none'
                    }`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {isChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-50 px-4 py-3 rounded-2xl rounded-tl-none border border-slate-100 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                      <span className="text-xs text-slate-400">Typing...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
                <input 
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Ask a follow-up question..."
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!userInput.trim() || isChatLoading}
                  className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-100"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-auto border-t border-slate-200 py-8 px-6 text-center text-slate-400 text-xs font-medium">
        <p>© 2024 Samjhao AI. Powered by Google Gemini. Confusing documents solved.</p>
      </footer>
    </div>
  );
};

// Helper to format simple markdown - in a real app, use react-markdown
const formatMarkdown = (text: string) => {
  if (!text) return "";
  let html = text
    .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mt-8 mb-4">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mt-6 mb-3">$1</h2>')
    .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mt-4 mb-2">$1</h3>')
    .replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc mb-1">$1</li>')
    .replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc mb-1">$1</li>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-bold text-slate-800">$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>')
    .replace(/\n\n/g, '</p><p class="mb-4">')
    .replace(/\n/g, '<br />');
    
  return `<p class="mb-4">${html}</p>`;
};

export default App;
