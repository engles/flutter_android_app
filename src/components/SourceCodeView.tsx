import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderOpen } from 'lucide-react';
import type { SourceFileEntry } from '../types';
import { fetchJson } from '../utils/api';

export const SourceCodeView: React.FC = () => {
  const [files, setFiles] = useState<SourceFileEntry[]>([]);
  const [project, setProject] = useState<'flask' | 'flutter'>('flask');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadSources = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchJson<SourceFileEntry[]>('/api/sources');
      setFiles(data);
      const firstFlask = data.find((f) => f.project === 'flask');
      if (firstFlask) setSelectedPath(firstFlask.path);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat daftar file kode sumber.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const projectFiles = files.filter((f) => f.project === project);
  const activeFile =
    projectFiles.find((f) => f.path === selectedPath) || projectFiles[0] || null;

  const handleSwitchProject = (next: 'flask' | 'flutter') => {
    setProject(next);
    const first = files.find((f) => f.project === next);
    if (first) setSelectedPath(first.path);
  };

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Kode Sumber Python Flask HTML &amp; Flutter Android
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Unduh bundel proyek siap jalan (.zip) atau salin kode langsung per file.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/download/flask"
            className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download Flask (.zip)</span>
          </a>
          <a
            href="/api/download/flutter"
            className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download Flutter (.zip)</span>
          </a>
        </div>
      </div>

      {/* Project Toggle */}
      <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => handleSwitchProject('flask')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            project === 'flask' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          Python Flask + HTML ({files.filter((f) => f.project === 'flask').length} file)
        </button>
        <button
          type="button"
          onClick={() => handleSwitchProject('flutter')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            project === 'flutter' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          Flutter Android ({files.filter((f) => f.project === 'flutter').length} file)
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center text-sm text-stone-500">
          Memuat daftar file kode sumber...
        </div>
      ) : loadError ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadSources()}
            className="px-4 py-2 bg-red-700 hover:bg-red-800 text-white text-xs font-semibold rounded-xl"
          >
            Muat Ulang Kode Sumber
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 bg-white border border-stone-200 rounded-2xl overflow-hidden min-h-[560px]">
          {/* File Tree */}
          <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-stone-200 p-4 space-y-1 bg-[#FAFAF8]">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-600 px-2 pb-2">
              <FolderOpen className="w-4 h-4" />
              <span>{project === 'flask' ? 'python_flask_app/' : 'flutter_android_app/'}</span>
            </div>
            {projectFiles.map((file) => {
              const active = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono flex items-center gap-2 transition-colors ${
                    active
                      ? 'bg-stone-900 text-white'
                      : 'text-stone-700 hover:bg-stone-200/60'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{file.path}</span>
                </button>
              );
            })}
          </aside>

          {/* Code Viewer */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col">
            <div className="px-5 py-3 border-b border-stone-200 flex items-center justify-between gap-4 bg-white">
              <span className="font-mono text-xs font-semibold text-stone-700 truncate">
                {activeFile ? `${project === 'flask' ? 'python_flask_app' : 'flutter_android_app'}/${activeFile.path}` : ''}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-xs font-semibold text-stone-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
              </button>
            </div>
            <pre className="p-5 text-xs font-mono text-stone-800 overflow-auto max-h-[540px] leading-relaxed bg-stone-50/50">
              <code>{activeFile?.content || ''}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
