import { useState, useEffect } from 'react'
import UploadPage from './UploadPage'
import ReviewPage from './ReviewPage'
import TemplatesPage from './TemplatesPage'
import ProcessesPage from './ProcessesPage'
import ExtractionFieldsPage from './ExtractionFieldsPage'
import ConferencePage from './ConferencePage'
import { Toaster } from 'sonner'
import { FileSearch, LayoutTemplate, Menu, X, Briefcase, Tag, Scale, Sun, Moon } from 'lucide-react'
import logoBranca from './assets/logo_branca.png'

function App() {
  const [extractionData, setExtractionData] = useState<any[] | null>(null);
  const [activePage, setActivePage] = useState<'extracao' | 'processos' | 'modelos' | 'aliases' | 'conferencia'>('extracao');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [editingDocId, setEditingDocId] = useState<number | null>(null);

  // Dark mode
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    const root = document.documentElement;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (isDarkMode) {
      root.classList.add('dark');
      if (meta) meta.setAttribute('content', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      if (meta) meta.setAttribute('content', 'light');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'theme') {
        setIsDarkMode(e.newValue === 'dark');
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleUploadComplete = (data: any[]) => {
    setExtractionData(data);
    setEditingDocId(null);
  };

  const handleEditDocument = (docData: any) => {
    setExtractionData([docData]);
    setEditingDocId(docData.id);
    setActivePage('extracao');
  };

  const handleReset = () => {
    setExtractionData(null);
    setEditingDocId(null);
  };

  const renderContent = () => {
    if (activePage === 'modelos') {
      return <TemplatesPage />;
    }
    if (activePage === 'processos') {
      return <ProcessesPage onEditDocument={handleEditDocument} />;
    }
    if (activePage === 'aliases') {
      return <ExtractionFieldsPage />;
    }
    if (activePage === 'conferencia') {
      return <ConferencePage />;
    }

    return !extractionData ? (
      <UploadPage onUploadComplete={handleUploadComplete} />
    ) : (
      <ReviewPage
        initialData={extractionData}
        onReset={handleReset}
        existingId={editingDocId}
      />
    );
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-accent selection:text-primary flex overflow-hidden">
      <Toaster position="top-center" richColors theme={isDarkMode ? 'dark' : 'light'} />

      {/* Sidebar */}
      <div className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-primary dark:bg-slate-900 transition-all duration-300 flex flex-col border-r border-white/10 dark:border-slate-800 relative z-50 shrink-0`}>
        <div className="p-6 flex items-center justify-between">
          {isSidebarOpen && (
            <img src={logoBranca} alt="Logo MR4" className="h-7 w-auto object-contain" />
          )}
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="text-white hover:text-accent transition-colors"
            title={isSidebarOpen ? "Recolher menu" : "Expandir menu"}
          >
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        <nav className="mt-8 flex-1 px-4 space-y-2">
          <button
            onClick={() => { setActivePage('extracao'); handleReset(); }}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all font-bold uppercase text-xs tracking-widest
              ${activePage === 'extracao' ? 'bg-accent text-primary shadow-sm' : 'text-slate-300 dark:text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <FileSearch size={20} />
            {isSidebarOpen && "Novo Upload"}
          </button>

          <button
            onClick={() => setActivePage('processos')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all font-bold uppercase text-xs tracking-widest
              ${activePage === 'processos' ? 'bg-accent text-primary shadow-sm' : 'text-slate-300 dark:text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Briefcase size={20} />
            {isSidebarOpen && "Processos Salvos"}
          </button>

          <button
            onClick={() => setActivePage('modelos')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all font-bold uppercase text-xs tracking-widest
              ${activePage === 'modelos' ? 'bg-accent text-primary shadow-sm' : 'text-slate-300 dark:text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <LayoutTemplate size={20} />
            {isSidebarOpen && "Modelos de PDF"}
          </button>

          <button
            onClick={() => setActivePage('aliases')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all font-bold uppercase text-xs tracking-widest
              ${activePage === 'aliases' ? 'bg-accent text-primary shadow-sm' : 'text-slate-300 dark:text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Tag size={20} />
            {isSidebarOpen && "Campos IA"}
          </button>

          <button
            onClick={() => setActivePage('conferencia')}
            className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all font-bold uppercase text-xs tracking-widest
              ${activePage === 'conferencia' ? 'bg-accent text-primary shadow-sm' : 'text-slate-300 dark:text-slate-400 hover:bg-white/5 hover:text-white'}`}
          >
            <Scale size={20} />
            {isSidebarOpen && "Conferência"}
          </button>
        </nav>

        {/* Botão de Alternar Modo */}
        <div className="p-4 border-t border-white/10 dark:border-slate-800">
          {isSidebarOpen ? (
            <div
              role="group"
              aria-label="Alternar tema claro ou escuro"
              className="bg-black/30 dark:bg-slate-950/90 p-1.5 rounded-2xl border border-white/10 dark:border-slate-800 flex items-center justify-between gap-1 shadow-inner relative"
            >
              {/* Modo Claro */}
              <button
                type="button"
                onClick={() => setIsDarkMode(false)}
                className={`flex-1 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider transition-all duration-300 ${!isDarkMode
                  ? 'bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-slate-950 shadow-md shadow-amber-500/30 scale-100 ring-1 ring-amber-300/60'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 opacity-70'
                  }`}
                title="Ativar Modo Claro"
              >
                <Sun
                  size={16}
                  className={`transition-transform duration-300 ${!isDarkMode ? 'rotate-90 text-slate-950 fill-amber-950/20 drop-shadow-xs' : 'text-slate-400'}`}
                />
                <span>Claro</span>
              </button>

              {/* Modo Escuro */}
              <button
                type="button"
                onClick={() => setIsDarkMode(true)}
                className={`flex-1 py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider transition-all duration-300 ${isDarkMode
                  ? 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-600/40 scale-100 ring-1 ring-indigo-400/60'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 opacity-70'
                  }`}
                title="Ativar Modo Escuro"
              >
                <Moon
                  size={16}
                  className={`transition-transform duration-300 ${isDarkMode ? '-rotate-12 text-amber-300 fill-amber-300 drop-shadow-sm' : 'text-slate-400'}`}
                />
                <span>Escuro</span>
              </button>
            </div>
          ) : (
            /* Menu recolhido */
            <button
              type="button"
              onClick={() => setIsDarkMode(prev => !prev)}
              className="w-12 h-20 mx-auto bg-black/30 dark:bg-slate-950/90 p-1.5 rounded-2xl border border-white/10 dark:border-slate-800 flex flex-col justify-between items-center transition-all shadow-inner group cursor-pointer"
              title={isDarkMode ? "Alternar para Modo Claro" : "Alternar para Modo Escuro"}
            >
              {/* Ícone Sol */}
              <div className={`w-9 h-8 rounded-xl flex items-center justify-center transition-all ${!isDarkMode
                ? 'bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/40 ring-1 ring-amber-300 scale-105'
                : 'text-slate-500 group-hover:text-slate-300'
                }`}>
                <Sun size={17} className={!isDarkMode ? 'rotate-45' : ''} />
              </div>

              {/* Ícone Lua */}
              <div className={`w-9 h-8 rounded-xl flex items-center justify-center transition-all ${isDarkMode
                ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-amber-300 shadow-md shadow-indigo-600/40 ring-1 ring-indigo-400 scale-105'
                : 'text-slate-500 group-hover:text-slate-300'
                }`}>
                <Moon size={17} className={isDarkMode ? 'fill-amber-300 text-amber-300 -rotate-12' : ''} />
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex justify-center items-start min-h-screen p-4 overflow-y-auto bg-slate-100/60 dark:bg-slate-950">
        <div className={`w-full flex justify-center ${activePage === 'modelos' ? 'py-2' : 'py-8'}`}>
          {renderContent()}
        </div>
      </div>
    </div>
  )
}

export default App
