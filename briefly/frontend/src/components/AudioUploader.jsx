import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, Loader2, FileAudio, X, AlignLeft, Headphones } from 'lucide-react';

export default function AudioUploader({ onClose, onUploadComplete }) {
  const [mode, setMode] = useState('audio'); // 'audio' or 'text'
  const [file, setFile] = useState(null);
  const [transcriptText, setTranscriptText] = useState('');
  const [transcriptTitle, setTranscriptTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  function handleFileSelect(e) {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  }

  async function handleUpload() {
    setIsUploading(true);
    setError(null);

    try {
      if (mode === 'audio') {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('http://localhost:3001/api/upload/audio', {
          method: 'POST',
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        if (onUploadComplete) onUploadComplete();
        navigate(`/meetings/${data.id}`);
      } else {
        if (!transcriptText.trim()) throw new Error('Please paste transcript text');
        
        const res = await fetch('http://localhost:3001/api/upload/text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            title: transcriptTitle,
            text: transcriptText 
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        if (onUploadComplete) onUploadComplete();
        navigate(`/meetings/${data.id}`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white rounded-3xl shadow-promax w-full max-w-lg overflow-hidden"
        >
          <div className="flex items-center justify-between p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900 tracking-tight">Add Meeting</h2>
            <button 
              onClick={onClose}
              disabled={isUploading}
              className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="flex p-1 bg-gray-100 rounded-xl m-6 mb-0">
            <button
              onClick={() => setMode('audio')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                mode === 'audio' ? 'bg-white text-brand-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Headphones size={16} />
              Audio File
            </button>
            <button
              onClick={() => setMode('text')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-lg transition-all ${
                mode === 'text' ? 'bg-white text-brand-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <AlignLeft size={16} />
              Paste Transcript
            </button>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm shadow-sm">
                {error}
              </div>
            )}

            {mode === 'audio' ? (
              <>
                <p className="text-sm text-gray-500 mb-6 text-pretty">
                  Upload an audio recording of your meeting. AssemblyAI will transcribe it with speaker labels so Claude can analyze it.
                </p>

                {!file ? (
                  <div 
                    className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center hover:bg-brand-50 hover:border-brand-300 transition-colors cursor-pointer group"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="audio/*" 
                      onChange={handleFileSelect} 
                    />
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-brand-100 transition-colors">
                      <UploadCloud className="text-gray-500 group-hover:text-brand-500 transition-colors" size={24} />
                    </div>
                    <p className="text-sm font-medium text-gray-900 mb-1">Click to browse or drag file here</p>
                    <p className="text-xs text-gray-400">Supports MP3, WAV, M4A up to 50MB</p>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-10 h-10 bg-brand-100 rounded-xl flex items-center justify-center shrink-0">
                        <FileAudio className="text-brand-600" size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
                        <p className="text-xs text-gray-500">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                      </div>
                    </div>
                    {!isUploading && (
                      <button 
                        onClick={() => setFile(null)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-gray-500 mb-2 text-pretty">
                  Paste a text transcript directly. Briefly will analyze it and extract action items for you.
                </p>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Meeting Title</label>
                  <input
                    type="text"
                    value={transcriptTitle}
                    onChange={(e) => setTranscriptTitle(e.target.value)}
                    placeholder="e.g. Project Sync with Client"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Transcript Content</label>
                  <textarea
                    rows={8}
                    value={transcriptText}
                    onChange={(e) => setTranscriptText(e.target.value)}
                    placeholder="Paste your meeting text here...&#10;Speaker A: Hello&#10;Speaker B: Hi there!"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all font-mono"
                  />
                </div>
              </div>
            )}

            <div className="mt-8 flex justify-end gap-3">
              <button 
                onClick={onClose}
                disabled={isUploading}
                className="px-5 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={handleUpload}
                disabled={isUploading || (mode === 'audio' ? !file : !transcriptText.trim())}
                className="px-6 py-2.5 bg-brand-500 text-white rounded-xl text-sm font-medium hover:bg-brand-600 disabled:opacity-50 disabled:bg-brand-500 transition-all shadow-soft flex items-center gap-2"
              >
                {isUploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {mode === 'audio' ? 'Transcribing...' : 'Saving...'}
                  </>
                ) : (
                  mode === 'audio' ? 'Upload & Transcribe' : 'Save Transcript'
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
