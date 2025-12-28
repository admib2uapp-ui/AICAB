import React, { useState, useRef, useEffect } from 'react';
import { Message, Sender, CabinetrySpecs } from '../types';
import { sendMessageToGemini } from '../services/geminiService';

interface ChatInterfaceProps {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  onSpecsGenerated: (specs: CabinetrySpecs) => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, setMessages, onSpecsGenerated }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [mode, setMode] = useState<'fast' | 'reasoning' | 'search'>('reasoning');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // remove data url prefix for API
        const base64Data = base64String.split(',')[1];
        setSelectedImage({ data: base64Data, mimeType: file.type });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !selectedImage) || isLoading) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      sender: Sender.USER,
      text: input,
      timestamp: new Date(),
      imageUrl: selectedImage ? `data:${selectedImage.mimeType};base64,${selectedImage.data}` : undefined
    };

    setMessages(prev => [...prev, newMessage]);
    setInput('');
    const imageToSend = selectedImage;
    setSelectedImage(null); // Clear preview immediately
    setIsLoading(true);

    try {
      const response = await sendMessageToGemini(newMessage.text, imageToSend, mode, messages);
      
      // Check for JSON block in response
      const jsonMatch = response.text.match(/```json\n([\s\S]*?)\n```/);
      let parsedSpecs: CabinetrySpecs | undefined;

      if (jsonMatch) {
        try {
          parsedSpecs = JSON.parse(jsonMatch[1]);
          if (parsedSpecs && onSpecsGenerated) {
            onSpecsGenerated(parsedSpecs);
          }
        } catch (e) {
          console.error("Failed to parse JSON specs", e);
        }
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: Sender.AI,
        text: response.text.replace(/```json[\s\S]*?```/, '[Spec Sheet Generated - Check Specs Tab]'), // Hide raw JSON in chat
        timestamp: new Date(),
        specs: parsedSpecs
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: Sender.SYSTEM,
        text: "Error communicating with Engineering AI. Please try again.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.length === 0 && (
            <div className="text-center text-slate-500 mt-20">
                <h3 className="text-xl font-bold text-slate-300 mb-2">Senior Cabinetry Estimator</h3>
                <p className="max-w-md mx-auto text-sm">Upload a sketch or describe your joinery requirements. I will enforce industry standards (Height 870mm) and generate precise JSON specs.</p>
            </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.sender === Sender.USER ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[70%] rounded-xl p-4 ${
              msg.sender === Sender.USER 
                ? 'bg-brand-blue text-white' 
                : msg.sender === Sender.SYSTEM 
                ? 'bg-red-900/50 text-red-200 border border-red-800'
                : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}>
              {msg.imageUrl && (
                <img src={msg.imageUrl} alt="Uploaded" className="mb-3 rounded-lg max-h-60 border border-slate-600" />
              )}
              <div className="prose prose-invert prose-sm whitespace-pre-wrap">
                {msg.text}
              </div>
              <div className="text-[10px] opacity-50 mt-2 text-right">
                {msg.timestamp.toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                <div className="bg-slate-800 p-3 rounded-xl border border-slate-700 flex items-center gap-2">
                    <div className="w-2 h-2 bg-brand-orange rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-brand-orange rounded-full animate-bounce delay-75"></div>
                    <div className="w-2 h-2 bg-brand-orange rounded-full animate-bounce delay-150"></div>
                    <span className="text-xs text-slate-400 ml-2">
                        {mode === 'reasoning' ? 'Analyzing Geometry...' : 'Processing...'}
                    </span>
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-slate-950 border-t border-slate-800">
        {/* Mode Selector */}
        <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
            <button 
                onClick={() => setMode('reasoning')}
                className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border transition-all ${mode === 'reasoning' ? 'bg-brand-orange text-white border-brand-orange' : 'bg-transparent text-slate-400 border-slate-700 hover:border-slate-500'}`}
            >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                Deep Engineering
            </button>
            <button 
                onClick={() => setMode('fast')}
                className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border transition-all ${mode === 'fast' ? 'bg-brand-blue text-white border-brand-blue' : 'bg-transparent text-slate-400 border-slate-700 hover:border-slate-500'}`}
            >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                Quick Response
            </button>
            <button 
                onClick={() => setMode('search')}
                className={`flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border transition-all ${mode === 'search' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-transparent text-slate-400 border-slate-700 hover:border-slate-500'}`}
            >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                Web Search
            </button>
        </div>

        {/* Image Preview */}
        {selectedImage && (
            <div className="mb-2 relative inline-block">
                <img src={`data:${selectedImage.mimeType};base64,${selectedImage.data}`} alt="Preview" className="h-16 rounded border border-slate-600" />
                <button 
                    onClick={() => setSelectedImage(null)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5 hover:bg-red-600"
                >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
        )}

        <div className="flex gap-2">
            <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white p-3 rounded-lg transition-colors border border-slate-700 flex items-center justify-center">
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            </label>
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={selectedImage ? "Describe this layout (e.g., 'Generate specs')..." : "Ask for estimate or specs..."}
                className="flex-1 bg-slate-800 text-white placeholder-slate-500 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue border border-slate-700"
            />
            <button
                onClick={handleSend}
                disabled={isLoading || (!input && !selectedImage)}
                className="bg-brand-blue hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-all"
            >
                Send
            </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
