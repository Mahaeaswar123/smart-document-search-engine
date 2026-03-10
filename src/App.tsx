import React, { useState, useEffect, useCallback } from 'react';
import { 
  Upload, Search, FileText, ExternalLink, Loader2, X, 
  CheckCircle2, AlertCircle, LogOut, User, Lock, Mail,
  FileUp, Database, Sparkles, Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SearchResult {
  id: string;
  name: string;
  fileName: string;
  score: number;
}

interface DocumentInfo {
  id: string;
  name: string;
  fileName: string;
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchDocuments();
    }
  }, [isLoggedIn, fetchDocuments]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simple mock login with validation
    if (email && password && password.length >= 6) {
      setIsLoggedIn(true);
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setResults([]);
    setQuery('');
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchDocuments();
        // Also remove from results if it was there
        setResults(prev => prev.filter(r => r.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadStatus(null);

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setUploadStatus({ type: 'success', message: `${files.length} file(s) uploaded successfully!` });
        fetchDocuments();
      } else {
        setUploadStatus({ type: 'error', message: 'Failed to upload files.' });
      }
    } catch (error) {
      setUploadStatus({ type: 'error', message: 'An error occurred during upload.' });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        setResults(data);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-teal-light flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="bg-white rounded-3xl shadow-xl shadow-teal-900/5 p-8">
            <div className="text-center mb-10">
              <motion.div 
                initial={{ y: -20 }}
                animate={{ y: 0 }}
                className="inline-flex items-center justify-center w-16 h-16 bg-teal-primary rounded-2xl mb-4 shadow-lg shadow-teal-primary/20"
              >
                <FileText className="text-white w-8 h-8" />
              </motion.div>
              <h1 className="text-3xl font-bold text-slate-800 tracking-tight">SmartSearch</h1>
              <p className="text-slate-500 mt-2">Intelligent Document Engine</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-slate-50 rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-primary/20 transition-all shadow-inner"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input 
                    type="password" 
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-50 rounded-2xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-primary/20 transition-all shadow-inner"
                  />
                </div>
              </div>

              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full bg-teal-primary text-white font-bold py-4 rounded-2xl shadow-lg shadow-teal-primary/25 hover:bg-teal-secondary transition-all"
              >
                Sign In
              </motion.button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-slate-500 text-sm">
                Don't have an account? <span className="text-teal-primary font-bold cursor-pointer hover:underline">Create Account</span>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-teal-light text-slate-800 font-sans">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.div 
              whileHover={{ rotate: 10 }}
              className="bg-teal-primary p-2 rounded-xl shadow-md shadow-teal-primary/20"
            >
              <FileText className="text-white w-6 h-6" />
            </motion.div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">SmartSearch</h1>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-teal-50 rounded-full">
              <User className="w-4 h-4 text-teal-secondary" />
              <span className="text-xs font-bold text-teal-secondary uppercase tracking-wider">{email.split('@')[0]}</span>
            </div>
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all shadow-sm"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden xs:inline">Logout</span>
            </motion.button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-10">
        {/* Hero Section */}
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid lg:grid-cols-2 gap-10 items-center"
        >
          <div className="space-y-6">
            <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 leading-tight">
              Intelligent document <span className="text-teal-primary">discovery.</span>
            </h2>
            <p className="text-lg text-slate-600 max-w-lg">
              Search, analyze, and retrieve information from your documents instantly.
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl shadow-teal-900/5 p-8">
            <div className="relative group">
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.txt"
                onChange={handleUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                disabled={isUploading}
              />
              <motion.div 
                whileHover={{ scale: 1.01 }}
                className={`rounded-2xl p-12 transition-all glow-hover shadow-inner ${
                  isUploading ? 'bg-teal-50' : 'bg-white group-hover:bg-teal-50/50'
                }`}
              >
                {isUploading ? (
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-12 h-12 text-teal-primary animate-spin" />
                    <p className="font-bold text-teal-primary">Analyzing documents...</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 bg-teal-light rounded-2xl flex items-center justify-center text-teal-primary group-hover:scale-110 transition-transform">
                      <FileUp className="w-8 h-8" />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-slate-800 text-lg">Drop your files here</p>
                      <p className="text-sm text-slate-500 mt-1">PDF, DOCX, or TXT (Max 50MB)</p>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>

            <AnimatePresence>
              {uploadStatus && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 overflow-hidden"
                >
                  <div className={`flex items-center justify-between p-4 rounded-xl text-sm font-bold shadow-sm ${
                    uploadStatus.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    <div className="flex items-center gap-2">
                      {uploadStatus.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                      {uploadStatus.message}
                    </div>
                    <button onClick={() => setUploadStatus(null)} className="hover:opacity-70">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* Search Section */}
        <section className="space-y-8">
          <div className="max-w-3xl mx-auto space-y-4">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search keywords, phrases, or topics..."
                className="w-full bg-white rounded-2xl py-5 pl-14 pr-6 shadow-lg shadow-teal-900/5 focus:outline-none focus:ring-4 focus:ring-teal-primary/10 transition-all text-xl font-medium"
              />
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-teal-primary w-6 h-6" />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSearching || !query.trim()}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-teal-primary text-white px-6 py-2.5 rounded-xl font-bold hover:bg-teal-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md shadow-teal-primary/20"
              >
                {isSearching ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Search'}
              </motion.button>
            </form>
          </div>

          {/* Results Area */}
          <div className="space-y-6">
            <AnimatePresence mode="wait">
              {results.length > 0 ? (
                <motion.div 
                  key="results"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between pb-4">
                    <div className="flex items-center gap-2">
                      <Database className="w-5 h-5 text-teal-primary" />
                      <h3 className="font-bold text-slate-800 text-lg">Relevant Matches</h3>
                    </div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Top {results.length} Results</span>
                  </div>
                  
                  <div className="grid gap-4">
                    {results.map((result, idx) => (
                      <motion.div
                        key={result.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="bg-white p-6 rounded-3xl flex items-center justify-between hover:shadow-xl hover:shadow-teal-900/5 transition-all group"
                      >
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 bg-teal-light rounded-2xl flex items-center justify-center text-teal-primary font-bold text-xl shadow-inner">
                            {idx + 1}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 text-lg group-hover:text-teal-primary transition-colors">{result.name}</h4>
                            <div className="flex items-center gap-4 mt-2">
                              <div className="flex items-center gap-1.5">
                                <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${result.score * 100}%` }}
                                    className="h-full bg-teal-primary"
                                  />
                                </div>
                                <span className="text-xs font-bold text-teal-secondary">{(result.score * 100).toFixed(1)}% Match</span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <motion.a
                          whileHover={{ scale: 1.1, rotate: 5 }}
                          href={`/documents/${result.fileName}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-3 bg-teal-light text-teal-primary rounded-2xl hover:bg-teal-primary hover:text-white transition-all shadow-sm"
                        >
                          <ExternalLink className="w-6 h-6" />
                        </motion.a>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              ) : query && !isSearching ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20 bg-white rounded-3xl shadow-sm"
                >
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-10 h-10 text-slate-300" />
                  </div>
                  <h4 className="text-xl font-bold text-slate-800">No matches found</h4>
                  <p className="text-slate-500 mt-2">Try adjusting your keywords or uploading more documents.</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </section>

        {/* Library Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-xl">Document Library</h3>
            <span className="bg-teal-primary text-white text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-tighter">
              {documents.length} Files
            </span>
          </div>
          
          <div className="bg-white rounded-3xl overflow-hidden shadow-lg shadow-teal-900/5">
            {documents.length > 0 ? (
              <div className="space-y-2 p-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-teal-50/30 rounded-2xl transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-slate-50 rounded-lg text-slate-400">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-sm font-bold text-slate-700 block">{doc.name}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Processed</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <motion.a
                        whileHover={{ x: 3 }}
                        href={`/documents/${doc.fileName}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-bold text-teal-primary hover:text-teal-dark flex items-center gap-1.5 px-3 py-1.5 bg-teal-light rounded-lg"
                      >
                        Open <ExternalLink className="w-3 h-3" />
                      </motion.a>
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDelete(doc.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete document"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-20 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Database className="w-8 h-8 text-slate-300" />
                </div>
                <p className="text-slate-400 font-medium">Your document library is empty.</p>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-6 py-16 mt-20">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-3 opacity-50">
            <FileText className="w-6 h-6" />
            <span className="font-bold text-lg tracking-tight">SmartSearch</span>
          </div>
          <div className="flex items-center gap-8 text-sm font-bold text-slate-400">
            <span className="hover:text-teal-primary transition-colors cursor-pointer">Privacy</span>
            <span className="hover:text-teal-primary transition-colors cursor-pointer">Terms</span>
            <span className="hover:text-teal-primary transition-colors cursor-pointer">API</span>
            <span className="hover:text-teal-primary transition-colors cursor-pointer">Support</span>
          </div>
          <p className="text-slate-400 text-xs font-medium">
            © 2026 SmartSearch Engine. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
