import React, { useState } from 'react';
import { generateConceptImage, editCabinetImage, generateWalkthroughVideo } from '../services/geminiService';

const MediaStudio: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'gen' | 'edit' | 'video'>('gen');
  
  // State
  const [prompt, setPrompt] = useState('');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Gen Specific
  const [res, setRes] = useState<'1K' | '2K' | '4K'>('1K');
  
  // Edit Specific
  const [sourceImage, setSourceImage] = useState<string | null>(null);

  // Video Specific
  const [aspect, setAspect] = useState<'16:9' | '9:16'>('16:9');

  const handleSourceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result as string;
        // Keep the prefix for display, remove for API
        setSourceImage(res);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExecute = async () => {
    if (!prompt) return;
    setLoading(true);
    setError(null);
    setResultUrl(null);

    try {
      if (activeTab === 'gen') {
        const url = await generateConceptImage(prompt, res);
        setResultUrl(url);
      } else if (activeTab === 'edit') {
        if (!sourceImage) throw new Error("Please upload a source image to edit.");
        // Strip prefix for API
        const base64 = sourceImage.split(',')[1];
        const url = await editCabinetImage(base64, prompt);
        setResultUrl(url);
      } else if (activeTab === 'video') {
        const url = await generateWalkthroughVideo(prompt, aspect);
        setResultUrl(url);
      }
    } catch (err: any) {
      setError(err.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full bg-slate-900 p-4 md:p-8 overflow-y-auto">
      <div className="max-w-3xl mx-auto space-y-6">
        <h2 className="text-2xl font-bold text-white mb-6">Design Studio</h2>

        {/* Tabs */}
        <div className="flex bg-slate-800 rounded-lg p-1">
          <button onClick={() => setActiveTab('gen')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'gen' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>New Concept</button>
          <button onClick={() => setActiveTab('edit')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'edit' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>Edit Existing</button>
          <button onClick={() => setActiveTab('video')} className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'video' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}>Veo Video</button>
        </div>

        {/* Controls */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 space-y-4">
          
          {activeTab === 'edit' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-400">Source Image</label>
              <div className="flex items-center gap-4">
                <label className="cursor-pointer bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded text-sm text-white transition-colors">
                  Upload Photo
                  <input type="file" className="hidden" accept="image/*" onChange={handleSourceUpload} />
                </label>
                {sourceImage && <img src={sourceImage} className="h-12 w-12 object-cover rounded border border-slate-600" alt="Source" />}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-400">
                {activeTab === 'gen' ? 'Concept Description' : activeTab === 'edit' ? 'Edit Instruction' : 'Video Scene Description'}
            </label>
            <textarea 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:ring-2 focus:ring-brand-blue focus:outline-none"
              rows={3}
              placeholder={activeTab === 'gen' ? "Modern shaker kitchen, navy blue island..." : activeTab === 'edit' ? "Change cabinets to oak wood..." : "Cinematic pan of a luxury marble kitchen..."}
            />
          </div>

          <div className="flex justify-between items-center pt-2">
            {activeTab === 'gen' && (
               <select value={res} onChange={(e: any) => setRes(e.target.value)} className="bg-slate-900 border border-slate-700 text-white text-sm rounded px-3 py-2">
                 <option value="1K">1K Resolution</option>
                 <option value="2K">2K Resolution</option>
                 <option value="4K">4K Resolution</option>
               </select>
            )}
            {activeTab === 'video' && (
               <select value={aspect} onChange={(e: any) => setAspect(e.target.value)} className="bg-slate-900 border border-slate-700 text-white text-sm rounded px-3 py-2">
                 <option value="16:9">Landscape (16:9)</option>
                 <option value="9:16">Portrait (9:16)</option>
               </select>
            )}
            <div className="flex-1"></div>
            <button 
                onClick={handleExecute}
                disabled={loading || !prompt}
                className="bg-brand-orange hover:bg-orange-600 disabled:opacity-50 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
            >
                {loading && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                {activeTab === 'video' ? 'Generate Video' : 'Generate Image'}
            </button>
          </div>

          {activeTab === 'video' && (
              <p className="text-xs text-slate-500 mt-2">
                  *Video generation requires a paid billing project. You may be prompted to select a key.
              </p>
          )}
        </div>

        {/* Results */}
        {error && (
            <div className="bg-red-900/20 border border-red-900 text-red-200 p-4 rounded-lg text-sm">
                Error: {error}
            </div>
        )}

        {resultUrl && (
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-black">
                {activeTab === 'video' ? (
                    <video src={resultUrl} controls className="w-full h-auto" autoPlay loop />
                ) : (
                    <img src={resultUrl} alt="Generated Result" className="w-full h-auto" />
                )}
                <div className="p-3 bg-slate-800 flex justify-end">
                    <a href={resultUrl} download={`design-studio-${Date.now()}.${activeTab === 'video' ? 'mp4' : 'png'}`} className="text-sm text-brand-blue hover:underline">Download Asset</a>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default MediaStudio;
