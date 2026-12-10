import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Layout, FileText, Upload, Loader2, Sparkles, Database,
  Trash2, Copy, Search, ArrowLeft, Save, CheckCircle, FilePlus,
  Move, Type, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Palette, ZoomIn, ZoomOut, RotateCcw, Sliders, Eye,
  EyeOff, Check, MousePointer, X, Download, Bold, Italic, AlertTriangle
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

interface Template {
  id: number;
  nome_modelo: string;
  tipo_documento?: string;
  caminho_pdf_base: string;
  coordenadas: any;
}

interface FieldConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  font_family: 'helv' | 'times' | 'couri';
  font_size: number;
  is_bold: boolean;
  is_italic: boolean;
  alignment: 'left' | 'center' | 'right' | 'justify';
  vertical_alignment: 'top' | 'middle' | 'bottom';
  color: string;
  border_style: 'none' | 'full' | 'bottom';
  border_color: string;
  background_color: string;
  prefix: string;
  suffix: string;
  fallback_text: string;
}

const SAMPLE_VALUES: Record<string, string> = {
  invoice_number: 'INV-2026/8942',
  fatura: 'INV-2026/8942',
  numero_di: '26/0451239-0',
  di: '26/0451239-0',
  invoice_date: '30/10/2026',
  data_emissao: '30/10/2026',
  data_desembaraco: '05/11/2026',
  shipper: 'SHANGHAI INDUSTRIAL TRADING CORP.\n123 HARBOR ROAD, SHANGHAI',
  exportador: 'SHANGHAI INDUSTRIAL TRADING CORP.\n123 HARBOR ROAD, SHANGHAI',
  consignee: 'MR4 BROKER IMPORTAÇÃO E LOGÍSTICA LTDA\nAV. DAS NAÇÕES, 500 - SANTOS/SP',
  importador: 'MR4 BROKER IMPORTAÇÃO E LOGÍSTICA LTDA\nAV. DAS NAÇÕES, 500 - SANTOS/SP',
  notify_party: 'MR4 BROKER ADUANEIRA BRASIL\nRUA DO COMÉRCIO, 100 - SANTOS/SP',
  incoterm: 'FOB - SHANGHAI',
  currency: 'USD',
  moeda: 'USD',
  valor_total: '148.500,00',
  total_value: '148.500,00',
  gross_weight: '16.450,00',
  peso_bruto: '16.450,00',
  net_weight: '15.200,00',
  peso_liquido: '15.200,00',
  conhecimento_embarque: 'MAEU982347102',
  bl_number: 'MAEU982347102',
  container_number: 'MSCU7829103 / 40HC',
  seal_number: 'SL-BR882910',
  port_of_loading: 'PORT OF SHANGHAI (CNSHA)',
  porto_embarque: 'SHANGHAI (CNSHA)',
  port_of_discharge: 'PORTO DE SANTOS (BRSSZ)',
  porto_destino: 'SANTOS (BRSSZ)',
  ncm_hs_code: '8471.30.12',
  country_of_origin: 'CHINA',
  pais_origem: 'CHINA',
  payment_terms: 'T/T 30 DIAS'
};

const getSampleFieldValue = (fieldKey: string, label: string): string => {
  const lowerKey = fieldKey.toLowerCase();
  for (const [k, v] of Object.entries(SAMPLE_VALUES)) {
    if (lowerKey.includes(k) || k.includes(lowerKey)) {
      return v;
    }
  }
  if (lowerKey.includes('valor') || lowerKey.includes('preco') || lowerKey.includes('total') || lowerKey.includes('amount')) {
    return '12.450,00';
  }
  if (lowerKey.includes('peso') || lowerKey.includes('weight')) {
    return '1.250,50';
  }
  if (lowerKey.includes('data') || lowerKey.includes('date')) {
    return '30/10/2026';
  }
  if (lowerKey.includes('numero') || lowerKey.includes('codigo') || lowerKey.includes('number') || lowerKey.includes('code')) {
    return '9841203';
  }
  return label;
};

const findNextAvailablePosition = (existingCoords: Record<string, any>) => {
  let candidateX = 50;
  let candidateY = 60;
  const existing = Object.values(existingCoords || {}).map((c: any) => ({
    x: Number(c?.x ?? 50),
    y: Number(c?.y ?? 50),
    w: Number(c?.width ?? 180),
    h: Number(c?.height ?? 22)
  }));

  while (existing.some(e => Math.abs(e.x - candidateX) < 40 && Math.abs(e.y - candidateY) < 22)) {
    candidateY += 32;
    if (candidateY > 760) {
      candidateY = 60;
      candidateX += 200;
      if (candidateX > 380) candidateX = 50;
    }
  }
  return { x: candidateX, y: candidateY };
};

const getDefaultFieldConfig = (x = 50, y = 50): FieldConfig => ({
  x: Math.round(x),
  y: Math.round(y),
  width: 180,
  height: 22,
  font_family: 'helv',
  font_size: 10,
  is_bold: false,
  is_italic: false,
  alignment: 'left',
  vertical_alignment: 'middle',
  color: '#002B49',
  border_style: 'none',
  border_color: '#000000',
  background_color: '',
  prefix: '',
  suffix: '',
  fallback_text: ''
});

const getFieldConfig = (raw: any): FieldConfig => {
  let border_style: 'none' | 'full' | 'bottom' = 'none';
  if (raw?.border_style) {
    border_style = raw.border_style;
  } else if (raw?.has_border) {
    border_style = 'full';
  }

  const is_bold = Boolean(
    raw?.is_bold ?? (raw?.font_weight === 'bold' || raw?.font_weight === 'bold_italic')
  );
  const is_italic = Boolean(
    raw?.is_italic ?? (raw?.font_weight === 'italic' || raw?.font_weight === 'bold_italic')
  );

  return {
    x: Number(raw?.x ?? 50),
    y: Number(raw?.y ?? 50),
    width: Number(raw?.width ?? 180),
    height: Number(raw?.height ?? 22),
    font_family: raw?.font_family ?? 'helv',
    font_size: Number(raw?.font_size ?? 10),
    is_bold,
    is_italic,
    alignment: raw?.alignment ?? 'left',
    vertical_alignment: raw?.vertical_alignment ?? 'middle',
    color: raw?.color ?? '#002B49',
    border_style,
    border_color: raw?.border_color ?? '#000000',
    background_color: raw?.background_color ?? '',
    prefix: raw?.prefix ?? '',
    suffix: raw?.suffix ?? '',
    fallback_text: raw?.fallback_text ?? ''
  };
};

const checkFieldOverflow = (cfg: FieldConfig, text: string) => {
  const approxCharWidth = cfg.font_family === 'couri' ? cfg.font_size * 0.6 : cfg.font_size * 0.52;
  const minLineHeight = cfg.font_size * 1.05;

  if (cfg.height < minLineHeight) {
    return {
      isOverflowing: true,
      reason: `Altura (${cfg.height}pt) insuficiente para fonte tamanho ${cfg.font_size}pt (mínimo ~${Math.ceil(minLineHeight + 2)}pt)`
    };
  }

  if (cfg.width < cfg.font_size * 1.5) {
    return {
      isOverflowing: true,
      reason: `Largura (${cfg.width}pt) muito pequena para exibir o conteúdo`
    };
  }

  const lines = String(text || '').split('\n');
  let totalEstimatedLines = 0;
  for (const line of lines) {
    const lineW = line.length * approxCharWidth;
    const wrappedCount = Math.max(1, Math.ceil(lineW / Math.max(15, cfg.width - 4)));
    totalEstimatedLines += wrappedCount;
  }
  const requiredHeight = totalEstimatedLines * (cfg.font_size * 1.18);
  if (cfg.height < requiredHeight && totalEstimatedLines > 1) {
    return {
      isOverflowing: true,
      reason: `Texto com ${totalEstimatedLines} linhas precisa de ~${Math.ceil(requiredHeight)}pt de altura (disponível: ${cfg.height}pt)`
    };
  }

  return { isOverflowing: false, reason: '' };
};

const COLOR_PRESETS = [
  { label: 'Azul MR4', hex: '#002B49' },
  { label: 'Dourado MR4', hex: '#E1B12C' },
  { label: 'Preto', hex: '#000000' },
  { label: 'Cinza Escuro', hex: '#334155' },
  { label: 'Azul Real', hex: '#1D4ED8' },
  { label: 'Vermelho', hex: '#DC2626' }
];

export const TemplatesPage: React.FC = () => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingTest, setIsGeneratingTest] = useState(false);

  const [isTestPdfModalOpen, setIsTestPdfModalOpen] = useState(false);
  const [testPdfBlobUrl, setTestPdfBlobUrl] = useState<string | null>(null);

  const [showSampleData, setShowSampleData] = useState<boolean>(false);

  const [nomeModelo, setNomeModelo] = useState('');
  const [tipoDocumento, setTipoDocumento] = useState('Invoice');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useBlankPage, setUseBlankPage] = useState(false);

  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [coords, setCoords] = useState<Record<string, any>>({});
  const [activeFieldForMapping, setActiveFieldForMapping] = useState<string | null>(null);
  const [dynamicFieldLabels, setDynamicFieldLabels] = useState<Record<string, string>>({});
  const [filterUnmapped, setFilterUnmapped] = useState(false);
  const [fieldSearch, setFieldSearch] = useState('');
  const [zoom, setZoom] = useState<number>(1.0);

  const [basePdfPreviewUrl, setBasePdfPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (editingTemplate?.id && editingTemplate.caminho_pdf_base && editingTemplate.caminho_pdf_base !== 'blank') {
      setBasePdfPreviewUrl(`http://localhost:8000/api/templates/${editingTemplate.id}/preview?v=${editingTemplate.id}`);
    } else {
      setBasePdfPreviewUrl('');
    }
  }, [editingTemplate?.id, editingTemplate?.caminho_pdf_base]);

  const paperRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [resizingHandle, setResizingHandle] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{
    mouseX: number;
    mouseY: number;
    startX: number;
    startY: number;
    startW: number;
    startH: number;
  } | null>(null);

  const hasMovedRef = useRef<boolean>(false);
  const justFinishedInteractionRef = useRef<boolean>(false);

  const fetchTemplates = async () => {
    try {
      setIsFetching(true);
      const [tResp, aResp] = await Promise.all([
        axios.get('http://localhost:8000/api/templates'),
        axios.get('http://localhost:8000/api/aliases')
      ]);
      setTemplates(tResp.data);

      const labels: Record<string, string> = {};
      aResp.data.forEach((a: any) => {
        labels[a.campo_sistema] = a.label_exibicao;
      });
      setDynamicFieldLabels(labels);
    } catch (err) {
      toast.error('Erro ao carregar dados do sistema.');
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStart || !activeFieldForMapping || !paperRef.current) return;
      const rect = paperRef.current.getBoundingClientRect();
      const scaleX = 595 / rect.width;
      const scaleY = 842 / rect.height;
      const deltaX = (e.clientX - dragStart.mouseX) * scaleX;
      const deltaY = (e.clientY - dragStart.mouseY) * scaleY;

      if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
        hasMovedRef.current = true;
      }

      if (isDragging) {
        const newX = Math.max(0, Math.min(595 - dragStart.startW, Math.round(dragStart.startX + deltaX)));
        const newY = Math.max(0, Math.min(842 - dragStart.startH, Math.round(dragStart.startY + deltaY)));
        setCoords(prev => ({
          ...prev,
          [activeFieldForMapping]: {
            ...getFieldConfig(prev[activeFieldForMapping]),
            x: newX,
            y: newY
          }
        }));
      } else if (resizingHandle) {
        const { startX, startY, startW, startH } = dragStart;
        let newX = startX;
        let newY = startY;
        let newW = startW;
        let newH = startH;

        if (resizingHandle.includes('e')) {
          newW = Math.max(25, Math.min(595 - startX, Math.round(startW + deltaX)));
        } else if (resizingHandle.includes('w')) {
          const maxDeltaW = startW - 25;
          const clampedDeltaX = Math.min(maxDeltaW, Math.max(-startX, deltaX));
          newX = Math.round(startX + clampedDeltaX);
          newW = Math.round(startW - clampedDeltaX);
        }

        if (resizingHandle.includes('s')) {
          newH = Math.max(12, Math.min(842 - startY, Math.round(startH + deltaY)));
        } else if (resizingHandle.includes('n')) {
          const maxDeltaH = startH - 12;
          const clampedDeltaY = Math.min(maxDeltaH, Math.max(-startY, deltaY));
          newY = Math.round(startY + clampedDeltaY);
          newH = Math.round(startH - clampedDeltaY);
        }

        setCoords(prev => ({
          ...prev,
          [activeFieldForMapping]: {
            ...getFieldConfig(prev[activeFieldForMapping]),
            x: newX,
            y: newY,
            width: newW,
            height: newH
          }
        }));
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setResizingHandle(null);
      setDragStart(null);
      justFinishedInteractionRef.current = true;
      setTimeout(() => {
        justFinishedInteractionRef.current = false;
        hasMovedRef.current = false;
      }, 150);
    };

    if (isDragging || resizingHandle) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, resizingHandle, dragStart, activeFieldForMapping]);

  const handleStartResize = (e: React.MouseEvent, key: string, handleDir: string) => {
    e.stopPropagation();
    setActiveFieldForMapping(key);
    setResizingHandle(handleDir);
    hasMovedRef.current = false;
    const cfg = getFieldConfig(coords[key]);
    setDragStart({
      mouseX: e.clientX,
      mouseY: e.clientY,
      startX: cfg.x,
      startY: cfg.y,
      startW: cfg.width,
      startH: cfg.height
    });
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeModelo) return;
    if (!useBlankPage && !selectedFile) {
      toast.error('Selecione um PDF ou escolha folha em branco.');
      return;
    }

    setIsLoading(true);
    const formData = new FormData();
    if (selectedFile) formData.append('file', selectedFile);
    formData.append('nome_modelo', nomeModelo);
    formData.append('tipo_documento', tipoDocumento);

    try {
      await axios.post('http://localhost:8000/api/templates/upload-base', formData);
      toast.success('Modelo criado com sucesso!');
      setIsModalOpen(false);
      setNomeModelo('');
      setSelectedFile(null);
      setUseBlankPage(false);
      fetchTemplates();
    } catch (err) {
      toast.error('Erro ao enviar modelo.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      await axios.post(`http://localhost:8000/api/templates/${id}/duplicate`);
      toast.success('Modelo duplicado com sucesso!');
      fetchTemplates();
    } catch (err) {
      toast.error('Erro ao duplicar.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Deseja excluir este modelo permanentemente?')) return;
    try {
      await axios.delete(`http://localhost:8000/api/templates/${id}`);
      toast.success('Modelo excluído.');
      setTemplates(templates.filter(t => t.id !== id));
    } catch (err) {
      toast.error('Erro ao excluir.');
    }
  };

  const handleSaveCoords = async () => {
    if (!editingTemplate) return;
    try {
      setIsSaving(true);
      await axios.put(`http://localhost:8000/api/templates/${editingTemplate.id}/coordenadas`, coords);
      toast.success('Layout salvo com sucesso!');
      fetchTemplates();
      setEditingTemplate(null);
    } catch (err) {
      toast.error('Erro ao salvar layout.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenTestPdfModal = async () => {
    if (!editingTemplate) return;
    try {
      setIsGeneratingTest(true);
      toast.info('Salvando layout e gerando PDF de teste...');
      await axios.put(`http://localhost:8000/api/templates/${editingTemplate.id}/coordenadas`, coords);

      const response = await axios.get(
        `http://localhost:8000/api/templates/${editingTemplate.id}/test-pdf?use_sample=${showSampleData}`,
        { responseType: 'blob' }
      );

      if (testPdfBlobUrl) {
        window.URL.revokeObjectURL(testPdfBlobUrl);
      }
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      setTestPdfBlobUrl(url);
      setIsTestPdfModalOpen(true);
      toast.success(
        showSampleData
          ? 'Pré-visualização gerada com dados fictícios!'
          : 'Pré-visualização gerada com os nomes dos campos!'
      );
    } catch (err) {
      console.error(err);
      toast.error('Erro ao gerar PDF de teste.');
    } finally {
      setIsGeneratingTest(false);
    }
  };

  const handleCloseTestPdfModal = () => {
    setIsTestPdfModalOpen(false);
    if (testPdfBlobUrl) {
      window.URL.revokeObjectURL(testPdfBlobUrl);
      setTestPdfBlobUrl(null);
    }
  };

  const handleInsertAtDefaultPosition = (fieldKey?: string) => {
    const targetKey = fieldKey || activeFieldForMapping;
    if (!targetKey) {
      toast.info('Selecione um campo na lista à esquerda primeiro.');
      return;
    }

    const { x, y } = findNextAvailablePosition(coords);
    const existing = coords[targetKey] ? getFieldConfig(coords[targetKey]) : getDefaultFieldConfig(x, y);

    setCoords(prev => ({
      ...prev,
      [targetKey]: {
        ...existing,
        x,
        y
      }
    }));
    setActiveFieldForMapping(targetKey);
    const label = dynamicFieldLabels[targetKey] || targetKey;
    toast.success(`Campo "${label}" posicionado em (${x}, ${y})!`);
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging || resizingHandle || justFinishedInteractionRef.current || hasMovedRef.current) {
      return;
    }
    if (!activeFieldForMapping) {
      toast.info('Selecione um campo na lista à esquerda antes de posicionar!');
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x_px = e.clientX - rect.left;
    const y_px = e.clientY - rect.top;
    const scaleX = 595 / rect.width;
    const scaleY = 842 / rect.height;
    const x_pt = Math.round(x_px * scaleX);
    const y_pt = Math.round(y_px * scaleY);

    const currentConfig = coords[activeFieldForMapping]
      ? getFieldConfig(coords[activeFieldForMapping])
      : getDefaultFieldConfig(x_pt, y_pt);

    setCoords(prev => ({
      ...prev,
      [activeFieldForMapping]: {
        ...currentConfig,
        x: x_pt,
        y: y_pt
      }
    }));

    const label = dynamicFieldLabels[activeFieldForMapping] || activeFieldForMapping;
    toast.info(`Campo "${label}" posicionado em (${x_pt}, ${y_pt})`);
  };

  const updateActiveFieldProperty = (key: keyof FieldConfig, value: any) => {
    if (!activeFieldForMapping) return;
    const current = getFieldConfig(coords[activeFieldForMapping]);
    setCoords(prev => ({
      ...prev,
      [activeFieldForMapping]: {
        ...current,
        [key]: value
      }
    }));
  };

  const handleCenterHorizontal = () => {
    if (!activeFieldForMapping || !coords[activeFieldForMapping]) return;
    const current = getFieldConfig(coords[activeFieldForMapping]);
    const centeredX = Math.round((595 - current.width) / 2);
    updateActiveFieldProperty('x', centeredX);
    toast.info('Campo centralizado horizontalmente na folha.');
  };

  const handleFullWidth = () => {
    if (!activeFieldForMapping || !coords[activeFieldForMapping]) return;
    updateActiveFieldProperty('x', 40);
    updateActiveFieldProperty('width', 515);
    toast.info('Campo estendido para a largura das margens (515 pt).');
  };

  const handleCopyStyleToAll = () => {
    if (!activeFieldForMapping || !coords[activeFieldForMapping]) return;
    const src = getFieldConfig(coords[activeFieldForMapping]);
    const updated = { ...coords };
    Object.keys(updated).forEach(k => {
      updated[k] = {
        ...getFieldConfig(updated[k]),
        font_family: src.font_family,
        font_size: src.font_size,
        is_bold: src.is_bold,
        is_italic: src.is_italic,
        alignment: src.alignment,
        vertical_alignment: src.vertical_alignment,
        color: src.color,
        border_style: src.border_style,
        border_color: src.border_color,
        background_color: src.background_color,
        height: src.height
      };
    });
    setCoords(updated);
    toast.success('Estilo (fonte, tamanho, estilo, cores, alinhamentos, borda e altura) replicado para todos os campos mapeados!');
  };

  const handleRemoveMapping = (fieldKey: string) => {
    const updated = { ...coords };
    delete updated[fieldKey];
    setCoords(updated);
    if (activeFieldForMapping === fieldKey) {
      setActiveFieldForMapping(null);
    }
    toast.info('Mapeamento do campo removido.');
  };

  const filteredTemplates = (templates || []).filter(t =>
    t.nome_modelo.toLowerCase().includes(search.toLowerCase())
  );

  const activeConfig = activeFieldForMapping && coords[activeFieldForMapping]
    ? getFieldConfig(coords[activeFieldForMapping])
    : null;

  if (isFetching) {
    return (
      <div className="w-full h-full flex items-center justify-center p-20 min-h-[400px]">
        <div className="text-center">
          <Loader2 className="animate-spin text-accent mx-auto mb-4" size={48} />
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sincronizando Modelos...</p>
        </div>
      </div>
    );
  }

  if (editingTemplate) {
    const safeCoords = coords || {};
    const fieldEntries = Object.entries(dynamicFieldLabels).filter(([k, label]) => {
      if (filterUnmapped && safeCoords[k]) return false;
      if (fieldSearch) {
        const query = fieldSearch.toLowerCase();
        return k.toLowerCase().includes(query) || label.toLowerCase().includes(query);
      }
      return true;
    });

    const customSheetCursor = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23002B49' stroke-width='2'><circle cx='12' cy='12' r='4' fill='%23E1B12C'/><line x1='12' y1='2' x2='12' y2='8'/><line x1='12' y1='16' x2='12' y2='22'/><line x1='2' y1='12' x2='8' y2='12'/><line x1='16' y1='12' x2='22' y2='12'/></svg>") 12 12, crosshair`;

    return (
      <div className="w-full h-full px-3 md:px-5 pt-0 pb-0 flex flex-col min-h-screen">
        {/* Barra Superior de Ferramentas */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3 bg-white dark:bg-slate-900 p-3 px-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (confirm('Deseja sair do editor? As alterações não salvas serão descartadas.')) {
                  setEditingTemplate(null);
                }
              }}
              className="p-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-primary hover:text-white dark:hover:bg-slate-700 rounded-xl text-slate-700 dark:text-slate-200 transition-all border border-slate-200 dark:border-slate-700"
              title="Voltar à lista"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-primary dark:text-slate-100 uppercase tracking-tight">
                  Editor de Layout: <span className="text-accent">{editingTemplate.nome_modelo}</span>
                </h1>
                <span className="bg-accent/15 text-primary dark:text-amber-300 border border-accent/40 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase">
                  {editingTemplate.tipo_documento || 'A4'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                {Object.keys(safeCoords).length} campo(s) mapeado(s) na folha
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Controles de Zoom */}
            <div className="flex items-center bg-slate-50 dark:bg-slate-800 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setZoom(z => Math.max(0.6, Number((z - 0.1).toFixed(1))))}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-slate-700 transition"
                title="Reduzir Zoom"
              >
                <ZoomOut size={16} />
              </button>
              <span className="text-xs font-black text-slate-700 dark:text-slate-200 px-2 min-w-[50px] text-center font-mono">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom(z => Math.min(1.5, Number((z + 0.1).toFixed(1))))}
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-slate-700 transition"
                title="Aumentar Zoom"
              >
                <ZoomIn size={16} />
              </button>
              <button
                onClick={() => setZoom(1.0)}
                className="p-1.5 text-slate-400 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-white dark:hover:bg-slate-700 transition"
                title="Resetar Zoom (100%)"
              >
                <RotateCcw size={14} />
              </button>
            </div>

            {/* Alternar Dados Fictícios */}
            <button
              type="button"
              onClick={() => setShowSampleData(prev => !prev)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition border ${showSampleData
                ? 'bg-accent text-primary border-accent shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              title="Exibir com dados simulados nos campos"
            >
              {showSampleData ? <EyeOff size={15} /> : <Eye size={15} />}
              {showSampleData ? 'Exibir Nomes dos Campos' : 'Ver com Dados Fictícios'}
            </button>

            {/* Inserir na posição padrão */}
            <button
              onClick={() => handleInsertAtDefaultPosition()}
              disabled={!activeFieldForMapping}
              className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 hover:bg-accent/20 border border-slate-200 dark:border-slate-700 text-primary dark:text-slate-200 px-3.5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition shadow-sm disabled:opacity-40"
              title="Insere o campo selecionado em uma posição livre na folha"
            >
              <MousePointer size={15} className="text-accent" />
              INSERIR NA FOLHA
            </button>

            {/* Botão ver PDF */}
            <button
              onClick={handleOpenTestPdfModal}
              disabled={isGeneratingTest}
              className="flex items-center gap-2 bg-accent text-primary hover:brightness-105 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-sm disabled:opacity-50"
              title="Abre a pré-visualização do PDF em um modal interativo dentro do sistema"
            >
              {isGeneratingTest ? <Loader2 size={16} className="animate-spin" /> : <Eye size={16} />}
              VER PDF
            </button>

            {/* Botão Salvar Layout */}
            <button
              onClick={handleSaveCoords}
              disabled={isSaving}
              className="flex items-center gap-2 bg-primary text-white hover:bg-primary/90 px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-sm disabled:opacity-50"
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              SALVAR LAYOUT
            </button>
          </div>
        </div>

        {/* Área Principal de Edição: 3 Colunas */}
        <div className="flex-1 grid grid-cols-12 gap-4 overflow-hidden">

          {/* Painel Esquerdo: Lista de Campos */}
          <div className="col-span-12 lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col h-[calc(100vh-130px)]">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-black text-primary dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Database size={15} className="text-accent" /> Campos do Sistema
              </h3>
              <span className="text-[10px] font-black bg-primary/10 dark:bg-accent/20 text-primary dark:text-accent px-2.5 py-0.5 rounded-md">
                {Object.keys(safeCoords).length}/{Object.keys(dynamicFieldLabels).length}
              </span>
            </div>

            {/* Busca de campos & Filtro */}
            <div className="space-y-2 mb-3">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400" />
                <input
                  type="text"
                  placeholder="Filtrar campos..."
                  value={fieldSearch}
                  onChange={e => setFieldSearch(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-accent font-bold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
              <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-bold cursor-pointer uppercase tracking-tight">
                <input
                  type="checkbox"
                  checked={filterUnmapped}
                  onChange={e => setFilterUnmapped(e.target.checked)}
                  className="rounded text-accent accent-accent h-3.5 w-3.5"
                />
                Exibir somente não mapeados
              </label>
            </div>

            {/* Lista com Scroll */}
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {fieldEntries.map(([key, label]) => {
                const isMapped = !!safeCoords[key];
                const isActive = activeFieldForMapping === key;
                const fieldCfg = isMapped ? getFieldConfig(safeCoords[key]) : null;

                return (
                  <div
                    key={key}
                    onClick={() => setActiveFieldForMapping(key)}
                    className={`w-full p-2.5 rounded-xl border text-left cursor-pointer transition-all flex items-center justify-between ${isActive
                      ? 'border-accent bg-accent/10 dark:bg-accent/20 text-primary dark:text-accent shadow-sm ring-1 ring-accent'
                      : isMapped
                        ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/40 hover:border-emerald-300'
                        : 'border-slate-100 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-black truncate uppercase tracking-tight ${isActive ? 'text-primary dark:text-accent' : 'text-slate-800 dark:text-slate-200'}`}>
                          {label}
                        </span>
                      </div>
                      {fieldCfg && (
                        <p className="text-[9px] text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                          X: {fieldCfg.x} | Y: {fieldCfg.y} | {fieldCfg.width}x{fieldCfg.height}pt
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {isMapped ? (
                        <CheckCircle size={15} className="text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleInsertAtDefaultPosition(key);
                          }}
                          className="text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-accent hover:text-primary dark:hover:bg-accent dark:hover:text-primary text-slate-700 dark:text-slate-300 font-bold px-2 py-0.5 rounded transition"
                          title="Inserir na folha em posição livre"
                        >
                          + Posicionar
                        </button>
                      )}
                      {isMapped && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveMapping(key);
                          }}
                          className="p-1 text-slate-400 hover:text-red-500 rounded hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                          title="Remover campo da folha"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {fieldEntries.length === 0 && (
                <p className="text-center py-6 text-xs text-slate-400 font-bold uppercase">Nenhum campo encontrado.</p>
              )}
            </div>
          </div>

          {/* Painel Central: Folha A4 com Bounding Box Padrão de Mercado */}
          <div className="col-span-12 lg:col-span-6 bg-slate-200/80 dark:bg-slate-950/80 rounded-2xl p-4 overflow-auto flex justify-center items-start h-[calc(100vh-130px)] shadow-inner">
            <div
              ref={paperRef}
              onClick={handleMapClick}
              className="relative bg-white pdf-canvas-sheet shadow-2xl group border border-slate-300 rounded overflow-hidden select-none transition-all"
              style={{
                width: `${210 * zoom}mm`,
                height: `${297 * zoom}mm`,
                minWidth: `${210 * zoom}mm`,
                minHeight: `${297 * zoom}mm`,
                cursor: customSheetCursor
              }}
            >
              {/* Imagem de Fundo (PDF Base) */}
              {basePdfPreviewUrl ? (
                <img
                  src={basePdfPreviewUrl}
                  alt="PDF Base"
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <div
                  onClick={handleMapClick}
                  className="w-full h-full bg-white flex flex-col items-center justify-center select-none"
                >
                  <div className="text-center pointer-events-none opacity-25">
                    <FilePlus size={56} className="text-primary mx-auto mb-2" />
                    <p className="text-xs font-black text-primary uppercase tracking-widest">Folha A4 em Branco (595 x 842 pt)</p>
                    <p className="text-[10px] text-slate-500 mt-1 font-bold">Clique em qualquer local para posicionar o campo selecionado</p>
                  </div>
                </div>
              )}

              {/* Indicador de Margens da Folha (40pt ~ 6.7%) */}
              <div className="absolute inset-[6.7%] border border-dashed border-slate-300 pointer-events-none" />

              {/* Caixas dos Campos Mapeados */}
              {Object.entries(safeCoords).map(([key, rawCfg]: [string, any]) => {
                const cfg = getFieldConfig(rawCfg);
                const isSelected = activeFieldForMapping === key;
                const label = dynamicFieldLabels[key] || key;

                // Texto exibido: Nome do campo OU Dados Fictícios de Exemplo
                const displayedValue = showSampleData
                  ? getSampleFieldValue(key, label)
                  : label;

                // Verificação de Overflow (Aviso se texto não couber)
                const overflow = checkFieldOverflow(cfg, displayedValue);

                // Estilos tipográficos CSS
                const fontFamilyCss = cfg.font_family === 'times'
                  ? '"Times New Roman", Times, serif'
                  : cfg.font_family === 'couri'
                    ? '"Courier New", Courier, monospace'
                    : 'Helvetica, Arial, sans-serif';

                // Determinação da Borda CSS baseada na opção escolhida
                let borderStyles: React.CSSProperties = {};
                const bColor = cfg.border_color || '#000000';
                if (cfg.border_style === 'full') {
                  borderStyles = {
                    border: `1.5px solid ${bColor}`,
                    outline: isSelected ? '1.5px solid #002B49' : undefined,
                    outlineOffset: isSelected ? '1px' : undefined
                  };
                } else if (cfg.border_style === 'bottom') {
                  borderStyles = {
                    borderBottom: `2px solid ${bColor}`,
                    outline: isSelected ? '1.5px solid #002B49' : undefined,
                    outlineOffset: isSelected ? '1px' : undefined
                  };
                } else {
                  borderStyles = {
                    border: isSelected
                      ? '1.5px solid #002B49'
                      : (overflow.isOverflowing ? '1.5px dashed #f59e0b' : '1px dashed #94a3b8')
                  };
                }

                return (
                  <div
                    key={key}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveFieldForMapping(key);
                    }}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setActiveFieldForMapping(key);
                      setIsDragging(true);
                      hasMovedRef.current = false;
                      setDragStart({
                        mouseX: e.clientX,
                        mouseY: e.clientY,
                        startX: cfg.x,
                        startY: cfg.y,
                        startW: cfg.width,
                        startH: cfg.height
                      });
                    }}
                    style={{
                      left: `${(cfg.x / 595) * 100}%`,
                      top: `${(cfg.y / 842) * 100}%`,
                      width: `${(cfg.width / 595) * 100}%`,
                      height: `${(cfg.height / 842) * 100}%`,
                      color: cfg.color || '#002B49',
                      backgroundColor: cfg.background_color || (isSelected ? 'rgba(0, 43, 73, 0.08)' : 'rgba(255, 255, 255, 0.88)'),
                      ...borderStyles,
                      fontFamily: fontFamilyCss,
                      fontSize: `${Math.max(7, cfg.font_size * (zoom * 0.95))}px`,
                      fontWeight: cfg.is_bold ? 'bold' : 'normal',
                      fontStyle: cfg.is_italic ? 'italic' : 'normal',
                      justifyContent: cfg.vertical_alignment === 'top' ? 'flex-start' : cfg.vertical_alignment === 'bottom' ? 'flex-end' : 'center',
                      paddingTop: cfg.vertical_alignment === 'top' ? '2px' : undefined,
                      paddingBottom: cfg.vertical_alignment === 'bottom' ? (cfg.border_style === 'bottom' ? '4px' : '2px') : undefined,
                      lineHeight: '1.2'
                    }}
                    className={`absolute flex flex-col px-1.5 cursor-move select-none overflow-hidden ${isSelected
                      ? 'z-30 shadow-md'
                      : 'z-10 hover:border-accent hover:shadow-xs'
                      }`}
                    title={`${label} (${cfg.width}x${cfg.height}pt) - Arraste para mover ou use as alças para redimensionar`}
                  >
                    <div
                      className="w-full pointer-events-none font-semibold"
                      style={{
                        textAlign: cfg.alignment,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        lineHeight: '1.2'
                      }}
                    >
                      {cfg.prefix}{displayedValue}{cfg.suffix}
                    </div>

                    {/* Alerta Visual de Espaço Insuficiente */}
                    {overflow.isOverflowing && (
                      <div
                        className="absolute -top-2.5 -right-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-full p-1 shadow-md z-40 transition animate-pulse pointer-events-auto cursor-help"
                        title={`⚠️ Atenção: ${overflow.reason}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveFieldForMapping(key);
                        }}
                      >
                        <AlertTriangle size={11} strokeWidth={2.8} />
                      </div>
                    )}

                    {/* Alças de Redimensionamento Padrão Figma / Canva */}
                    {isSelected && (
                      <>
                        {/* Cantos */}
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'nw')}
                          style={{ top: 0, left: 0, transform: 'translate(-50%, -50%)' }}
                          className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-primary rounded-[2px] cursor-nw-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Redimensionar Canto Superior Esquerdo"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'ne')}
                          style={{ top: 0, left: '100%', transform: 'translate(-50%, -50%)' }}
                          className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-primary rounded-[2px] cursor-ne-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Redimensionar Canto Superior Direito"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'sw')}
                          style={{ top: '100%', left: 0, transform: 'translate(-50%, -50%)' }}
                          className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-primary rounded-[2px] cursor-sw-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Redimensionar Canto Inferior Esquerdo"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'se')}
                          style={{ top: '100%', left: '100%', transform: 'translate(-50%, -50%)' }}
                          className="absolute w-2.5 h-2.5 bg-white border-[1.5px] border-primary rounded-[2px] cursor-se-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Redimensionar Canto Inferior Direito"
                        />

                        {/* Laterais e Topo/Base */}
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'e')}
                          style={{ top: '50%', left: '100%', transform: 'translate(-50%, -50%)' }}
                          className="absolute w-1.5 h-3.5 bg-white border-[1.5px] border-primary rounded-full cursor-e-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Ajustar Largura (Direita)"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'w')}
                          style={{ top: '50%', left: 0, transform: 'translate(-50%, -50%)' }}
                          className="absolute w-1.5 h-3.5 bg-white border-[1.5px] border-primary rounded-full cursor-w-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Ajustar Largura (Esquerda)"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 's')}
                          style={{ top: '100%', left: '50%', transform: 'translate(-50%, -50%)' }}
                          className="absolute w-3.5 h-1.5 bg-white border-[1.5px] border-primary rounded-full cursor-s-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Ajustar Altura (Inferior)"
                        />
                        <div
                          onMouseDown={(e) => handleStartResize(e, key, 'n')}
                          style={{ top: 0, left: '50%', transform: 'translate(-50%, -50%)' }}
                          className="absolute w-3.5 h-1.5 bg-white border-[1.5px] border-primary rounded-full cursor-n-resize hover:scale-125 transition-transform z-40 shadow-sm"
                          title="Ajustar Altura (Superior)"
                        />
                      </>
                    )}
                  </div>
                );
              })}

              {/* Indicador Flutuante do Campo em Mapeamento */}
              {activeFieldForMapping && !safeCoords[activeFieldForMapping] && (
                <div className="absolute top-2 left-2 bg-primary text-accent text-[10px] font-black uppercase px-3 py-1.5 rounded-xl shadow-xl pointer-events-none flex items-center gap-1.5 animate-pulse z-40 border border-accent/40">
                  <Move size={12} /> Clique na folha para posicionar: {dynamicFieldLabels[activeFieldForMapping] || activeFieldForMapping}
                </div>
              )}
            </div>
          </div>

          {/* Painel Direito: Inspetor de Propriedades */}
          <div className="col-span-12 lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col h-[calc(100vh-130px)] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-black text-primary dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Sliders size={15} className="text-accent" /> Propriedades do Campo
              </h3>
              {activeFieldForMapping && safeCoords[activeFieldForMapping] && (
                <button
                  type="button"
                  onClick={() => handleRemoveMapping(activeFieldForMapping)}
                  className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition"
                  title="Remover campo"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            {activeConfig && activeFieldForMapping ? (
              <div className="space-y-4">

                {/* Nome do Campo Selecionado */}
                <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-black text-slate-400 dark:text-slate-400 uppercase tracking-wider">Campo Selecionado</span>
                  <p className="text-sm font-black text-primary dark:text-accent truncate uppercase mt-0.5">
                    {dynamicFieldLabels[activeFieldForMapping] || activeFieldForMapping}
                  </p>
                </div>

                {/* Banner de Aviso de Espaço Insuficiente */}
                {(() => {
                  const displayedVal = showSampleData
                    ? getSampleFieldValue(activeFieldForMapping, dynamicFieldLabels[activeFieldForMapping] || activeFieldForMapping)
                    : (dynamicFieldLabels[activeFieldForMapping] || activeFieldForMapping);
                  const activeOverflow = checkFieldOverflow(activeConfig, displayedVal);

                  if (!activeOverflow.isOverflowing) return null;

                  return (
                    <div className="bg-amber-50 dark:bg-amber-950/60 border-2 border-amber-300 dark:border-amber-700/80 rounded-2xl p-3 flex items-start gap-2.5 text-amber-900 dark:text-amber-200 shadow-xs animate-in fade-in">
                      <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-black uppercase tracking-tight block text-amber-800 dark:text-amber-300">
                          Aviso de Espaço no PDF
                        </span>
                        <p className="text-[11px] mt-0.5 text-amber-700 dark:text-amber-300 leading-snug">
                          {activeOverflow.reason}. Aumente as dimensões do campo ou reduza o tamanho da fonte para evitar cortes.
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {/* Seção 1: Dimensões e Posição */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-primary dark:text-slate-100 uppercase tracking-wider flex items-center gap-1">
                      <Move size={13} className="text-accent" /> Posição & Tamanho
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Início X (Esquerda)</label>
                      <input
                        type="number"
                        min="0"
                        max="595"
                        value={activeConfig.x}
                        onChange={e => updateActiveFieldProperty('x', Math.round(Number(e.target.value)))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Início Y (Topo)</label>
                      <input
                        type="number"
                        min="0"
                        max="842"
                        value={activeConfig.y}
                        onChange={e => updateActiveFieldProperty('y', Math.round(Number(e.target.value)))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Largura (Tamanho X)</label>
                      <input
                        type="number"
                        min="25"
                        max="595"
                        value={activeConfig.width}
                        onChange={e => updateActiveFieldProperty('width', Math.round(Number(e.target.value)))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Altura (Tamanho Y)</label>
                      <input
                        type="number"
                        min="12"
                        max="400"
                        value={activeConfig.height}
                        onChange={e => updateActiveFieldProperty('height', Math.round(Number(e.target.value)))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent"
                      />
                    </div>
                  </div>

                  {/* Resumo de Início e Fim */}
                  <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-xl text-[10px] text-slate-600 dark:text-slate-300 flex justify-between font-mono font-bold">
                    <span>Fim X: <strong className="text-primary dark:text-accent">{activeConfig.x + activeConfig.width} pt</strong></span>
                    <span>Fim Y: <strong className="text-primary dark:text-accent">{activeConfig.y + activeConfig.height} pt</strong></span>
                  </div>

                  {/* Botões Rápidos de Alinhamento na Página */}
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={handleCenterHorizontal}
                      className="flex-1 text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-primary dark:hover:bg-slate-700 hover:text-white p-1.5 rounded-lg font-bold text-slate-700 dark:text-slate-200 transition"
                    >
                      Centralizar na Folha
                    </button>
                    <button
                      type="button"
                      onClick={handleFullWidth}
                      className="flex-1 text-[10px] bg-slate-100 dark:bg-slate-800 hover:bg-primary dark:hover:bg-slate-700 hover:text-white p-1.5 rounded-lg font-bold text-slate-700 dark:text-slate-200 transition"
                    >
                      Largura Total
                    </button>
                  </div>
                </div>

                {/* Seção 2: Tipografia (Fonte, Tamanho, Negrito e Itálico com visual padrão de mercado B e I) */}
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[11px] font-black text-primary dark:text-slate-100 uppercase tracking-wider flex items-center gap-1">
                    <Type size={13} className="text-accent" /> Tipografia
                  </span>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Família da Fonte</label>
                    <select
                      value={activeConfig.font_family}
                      onChange={e => updateActiveFieldProperty('font_family', e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent mt-0.5"
                    >
                      <option value="helv">Helvetica</option>
                      <option value="times">Times New Roman</option>
                      <option value="couri">Courier</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Tamanho</label>
                      <input
                        type="number"
                        min="6"
                        max="36"
                        value={activeConfig.font_size}
                        onChange={e => updateActiveFieldProperty('font_size', Number(e.target.value))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent mt-0.5"
                      />
                    </div>

                    {/* Botões de Negrito (B) e Itálico (I) Padrão do Mercado */}
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Estilo do Texto</label>
                      <div className="flex gap-1.5 mt-0.5">
                        <button
                          type="button"
                          onClick={() => updateActiveFieldProperty('is_bold', !activeConfig.is_bold)}
                          className={`flex-1 h-8 rounded-lg border flex items-center justify-center transition-all ${activeConfig.is_bold
                            ? 'bg-primary dark:bg-slate-950 text-accent border-primary dark:border-accent shadow-sm ring-1 ring-accent'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          title="Negrito (Bold)"
                        >
                          <Bold size={15} strokeWidth={activeConfig.is_bold ? 3 : 2.2} />
                        </button>

                        <button
                          type="button"
                          onClick={() => updateActiveFieldProperty('is_italic', !activeConfig.is_italic)}
                          className={`flex-1 h-8 rounded-lg border flex items-center justify-center transition-all ${activeConfig.is_italic
                            ? 'bg-primary dark:bg-slate-950 text-accent border-primary dark:border-accent shadow-sm ring-1 ring-accent'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          title="Itálico (Italic)"
                        >
                          <Italic size={15} strokeWidth={activeConfig.is_italic ? 3 : 2.2} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Alinhamento Horizontal e Vertical */}
                  <div className="space-y-2 pt-1">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Alinhamento Horizontal</label>
                      <div className="flex border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden mt-0.5 bg-slate-50 dark:bg-slate-800/80 p-0.5 gap-0.5">
                        {(['left', 'center', 'right', 'justify'] as const).map(align => (
                          <button
                            key={align}
                            type="button"
                            onClick={() => updateActiveFieldProperty('alignment', align)}
                            className={`flex-1 py-1.5 flex justify-center items-center rounded transition ${activeConfig.alignment === align
                              ? 'bg-primary dark:bg-slate-950 text-accent font-bold shadow-xs dark:border dark:border-accent/40'
                              : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            title={`Alinhar ${align === 'left' ? 'à Esquerda' : align === 'center' ? 'ao Centro' : align === 'right' ? 'à Direita' : 'Justificado'}`}
                          >
                            {align === 'left' && <AlignLeft size={14} />}
                            {align === 'center' && <AlignCenter size={14} />}
                            {align === 'right' && <AlignRight size={14} />}
                            {align === 'justify' && <AlignJustify size={14} />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Alinhamento Vertical</label>
                      <div className="flex border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden mt-0.5 bg-slate-50 dark:bg-slate-800/80 p-0.5 gap-0.5">
                        {(['top', 'middle', 'bottom'] as const).map(valign => (
                          <button
                            key={valign}
                            type="button"
                            onClick={() => updateActiveFieldProperty('vertical_alignment', valign)}
                            className={`flex-1 py-1.5 flex justify-center items-center rounded transition ${activeConfig.vertical_alignment === valign
                              ? 'bg-primary dark:bg-slate-950 text-accent font-bold shadow-xs dark:border dark:border-accent/40'
                              : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                            title={`Alinhamento Vertical: ${valign === 'top' ? 'Superior (Topo)' : valign === 'middle' ? 'Central (Meio)' : 'Inferior (Base)'}`}
                          >
                            {valign === 'top' && (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="3" x2="21" y2="3" strokeWidth="2.5" />
                                <rect x="6" y="7" width="12" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                                <rect x="6" y="14" width="8" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                              </svg>
                            )}
                            {valign === 'middle' && (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" strokeWidth="1.5" />
                                <rect x="6" y="5" width="12" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                                <rect x="6" y="15" width="8" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                              </svg>
                            )}
                            {valign === 'bottom' && (
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="3" y1="21" x2="21" y2="21" strokeWidth="2.5" />
                                <rect x="6" y="6" width="8" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                                <rect x="6" y="13" width="12" height="4" rx="1" fill="currentColor" fillOpacity="0.2" />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Seção 3: Cores e Bordas Estilo Visual */}
                <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[11px] font-black text-primary dark:text-slate-100 uppercase tracking-wider flex items-center gap-1">
                    <Palette size={13} className="text-accent" /> Cores & Aparência
                  </span>

                  {/* Cor do Texto - Quadrados Maiores */}
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Cor do Texto</label>
                      <span className="text-[10px] font-mono font-bold text-primary dark:text-slate-200">{activeConfig.color || '#002B49'}</span>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {/* Botão Personalizada Maior com Label Clara */}
                      <label
                        className="relative col-span-2 h-11 flex items-center justify-center gap-2 px-2 rounded-xl border-2 border-dashed border-accent bg-accent/10 dark:bg-accent/15 hover:bg-accent/20 cursor-pointer transition"
                        title="Clique aqui para abrir a paleta e escolher uma cor personalizada"
                      >
                        <input
                          type="color"
                          value={activeConfig.color || '#002B49'}
                          onChange={e => updateActiveFieldProperty('color', e.target.value)}
                          className="w-6 h-6 rounded-md border border-slate-300 dark:border-slate-600 cursor-pointer p-0 bg-transparent"
                        />
                        <span className="text-[11px] font-black text-primary dark:text-accent uppercase truncate">
                          🎨 Cor Personalizada
                        </span>
                      </label>

                      {COLOR_PRESETS.slice(0, 2).map(preset => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => updateActiveFieldProperty('color', preset.hex)}
                          style={{ backgroundColor: preset.hex }}
                          className={`h-11 rounded-xl border flex items-center justify-center transition shadow-sm ${activeConfig.color === preset.hex ? 'ring-2 ring-primary dark:ring-accent ring-offset-2 scale-105' : 'hover:opacity-90'
                            }`}
                          title={preset.label}
                        >
                          {activeConfig.color === preset.hex && <Check size={14} className="text-white drop-shadow" />}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-4 gap-2 mt-2">
                      {COLOR_PRESETS.slice(2).map(preset => (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => updateActiveFieldProperty('color', preset.hex)}
                          style={{ backgroundColor: preset.hex }}
                          className={`h-10 rounded-xl border flex items-center justify-center transition shadow-sm ${activeConfig.color === preset.hex ? 'ring-2 ring-primary dark:ring-accent ring-offset-2 scale-105' : 'hover:opacity-90'
                            }`}
                          title={preset.label}
                        >
                          {activeConfig.color === preset.hex && <Check size={14} className="text-white drop-shadow" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cor de Fundo - Quadrado Maior */}
                  <div className="pt-2 border-t border-slate-50 dark:border-slate-800">
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Cor de Fundo</label>
                      {activeConfig.background_color && (
                        <button
                          type="button"
                          onClick={() => updateActiveFieldProperty('background_color', '')}
                          className="text-[9px] text-red-500 font-bold hover:underline"
                        >
                          Remover Fundo
                        </button>
                      )}
                    </div>
                    <label
                      className="flex items-center gap-3 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition h-11"
                      title="Clique para escolher uma cor de preenchimento para a caixa"
                    >
                      <input
                        type="color"
                        value={activeConfig.background_color || '#ffffff'}
                        onChange={e => updateActiveFieldProperty('background_color', e.target.value)}
                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {activeConfig.background_color ? `Fundo: ${activeConfig.background_color}` : 'Transparente (Sem fundo)'}
                      </span>
                    </label>
                  </div>

                  {/* Estilo da Borda */}
                  <div className="pt-2 border-t border-slate-50 dark:border-slate-800">
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1.5">
                      Estilo da Borda
                    </label>
                    <div className="flex border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-800/80 p-1 gap-1">
                      {/* 1. Sem Borda */}
                      <button
                        type="button"
                        onClick={() => updateActiveFieldProperty('border_style', 'none')}
                        className={`flex-1 h-10 flex items-center justify-center rounded-lg transition border ${activeConfig.border_style === 'none'
                          ? 'bg-primary dark:bg-slate-950 text-accent border-primary dark:border-accent shadow-sm'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-300 border-transparent'
                          }`}
                        title="Sem Borda"
                      >
                        <div className="w-6 h-4 rounded-xs border border-dashed border-current relative flex items-center justify-center">
                          <div className="w-full h-[1.5px] bg-red-400 rotate-45 absolute" />
                        </div>
                      </button>

                      {/* 2. Borda Completa */}
                      <button
                        type="button"
                        onClick={() => updateActiveFieldProperty('border_style', 'full')}
                        className={`flex-1 h-10 flex items-center justify-center rounded-lg transition border ${activeConfig.border_style === 'full'
                          ? 'bg-primary dark:bg-slate-950 text-accent border-primary dark:border-accent shadow-sm'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-300 border-transparent'
                          }`}
                        title="Borda Completa (Caixa)"
                      >
                        <div className="w-6 h-4 rounded-xs border-2 border-current" />
                      </button>

                      {/* 3. Linha Abaixo */}
                      <button
                        type="button"
                        onClick={() => updateActiveFieldProperty('border_style', 'bottom')}
                        className={`flex-1 h-10 flex items-center justify-center rounded-lg transition border ${activeConfig.border_style === 'bottom'
                          ? 'bg-primary dark:bg-slate-950 text-accent border-primary dark:border-accent shadow-sm'
                          : 'hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 dark:text-slate-300 border-transparent'
                          }`}
                        title="Linha Abaixo (Sublinhado)"
                      >
                        <div className="w-6 h-4 flex flex-col justify-end">
                          <div className="w-full h-1 bg-current rounded-xs" />
                        </div>
                      </button>
                    </div>

                    {/* Cor da Borda */}
                    {activeConfig.border_style !== 'none' && (
                      <div className="mt-2 p-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase">Cor da Borda</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={activeConfig.border_color || '#000000'}
                            onChange={e => updateActiveFieldProperty('border_color', e.target.value)}
                            className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
                          />
                          <span className="text-[11px] font-mono font-bold text-primary dark:text-slate-200 uppercase">
                            {activeConfig.border_color || '#000000'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Seção 4: Prefixo e Sufixo */}
                <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <span className="text-[11px] font-black text-primary dark:text-slate-100 uppercase tracking-wider block">
                    Formatação Especial
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Prefixo (Ex: "R$ ")</label>
                      <input
                        type="text"
                        value={activeConfig.prefix || ''}
                        onChange={e => updateActiveFieldProperty('prefix', e.target.value)}
                        placeholder="R$ "
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent mt-0.5"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">Sufixo (Ex: " KG")</label>
                      <input
                        type="text"
                        value={activeConfig.suffix || ''}
                        onChange={e => updateActiveFieldProperty('suffix', e.target.value)}
                        placeholder=" KG"
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-accent mt-0.5"
                      />
                    </div>
                  </div>
                </div>

                {/* Ação: Copiar Estilo para Todos */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                  <button
                    type="button"
                    onClick={handleCopyStyleToAll}
                    className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-primary dark:hover:bg-slate-700 hover:text-white text-slate-700 dark:text-slate-200 rounded-xl font-black text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5 shadow-sm"
                    title="Aplica a mesma fonte, tamanho, estilo negrito/itálico, cores, borda e alinhamento em todos os outros campos"
                  >
                    <Copy size={13} /> Replicar Estilo para Todos
                  </button>
                </div>

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-400 dark:text-slate-500">
                <Sliders size={36} className="text-slate-300 dark:text-slate-600 mb-2" />
                <p className="text-xs font-black text-primary dark:text-slate-200 uppercase">Nenhum campo selecionado</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium">
                  Selecione um campo na lista à esquerda ou clique numa caixa na folha para ajustar tamanho, posições, fonte e cores.
                </p>
              </div>
            )}
          </div>

        </div>

        {/* MODAL INTERNO: Pré-visualização do PDF de Teste no site */}
        {isTestPdfModalOpen && testPdfBlobUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/60 backdrop-blur-sm animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 w-full max-w-5xl h-[88vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800 animate-in zoom-in-95">

              {/* Header do Modal */}
              <div className="bg-primary p-4 px-6 flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-accent/20 flex items-center justify-center text-accent">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black uppercase tracking-tight">
                      Pré-visualização do PDF: <span className="text-accent">{editingTemplate.nome_modelo}</span>
                    </h3>
                    <p className="text-[11px] text-slate-300 font-medium">
                      {showSampleData
                        ? 'Visualização gerada com dados fictícios realistas'
                        : 'Visualização gerada com identificação dos campos mapeados'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={testPdfBlobUrl}
                    download={`teste_${editingTemplate.nome_modelo}.pdf`}
                    className="flex items-center gap-1.5 bg-accent text-primary px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider hover:brightness-105 transition"
                    title="Baixar arquivo PDF"
                  >
                    <Download size={15} /> Baixar PDF
                  </a>
                  <button
                    onClick={handleCloseTestPdfModal}
                    className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition"
                    title="Fechar modal"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Corpo do Modal: Visualizador PDF embutido */}
              <div className="flex-1 bg-slate-100 dark:bg-slate-950 p-2 relative">
                <iframe
                  src={testPdfBlobUrl}
                  className="w-full h-full border-0 rounded-2xl shadow-inner bg-white"
                  title="PDF Preview"
                />
              </div>

              {/* Rodapé do Modal */}
              <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center px-6">
                <span className="text-xs text-slate-500 font-medium">
                </span>
                <button
                  type="button"
                  onClick={handleCloseTestPdfModal}
                  className="px-5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold uppercase transition"
                >
                  Voltar ao Editor
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    );
  }

  // --- MODO LISTA DE MODELOS ---
  return (
    <div className="w-full max-w-6xl p-6 py-12 animate-in fade-in duration-700 h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-12 border-b border-slate-100 dark:border-slate-800 pb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-slate-900 dark:text-slate-100 uppercase">
            Modelos de <span className="text-accent">PDF</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold tracking-widest text-[10px] uppercase mt-1">
            Configuração Avançada de Layout e Templates Aduaneiros
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Buscar modelos..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-11 pr-6 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold uppercase tracking-widest focus:border-accent outline-none transition-all w-64 shadow-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 bg-primary text-white hover:brightness-110 px-8 py-4 rounded-xl font-black transition-all shadow-lg active:scale-95"
          >
            <Plus size={20} />
            NOVO MODELO
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredTemplates.map((template) => (
          <div key={template.id} className="group relative bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-xl hover:shadow-2xl hover:border-accent/40 transition-all">
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleDuplicate(template.id)}
                className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-accent rounded-lg transition-colors border border-slate-100 dark:border-slate-700"
                title="Duplicar Modelo"
              >
                <Copy size={16} />
              </button>
              <button
                onClick={() => handleDelete(template.id)}
                className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-red-500 rounded-lg transition-colors border border-slate-100 dark:border-slate-700"
                title="Excluir Modelo"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div className="mb-6 w-14 h-14 bg-slate-50 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-primary dark:text-accent group-hover:bg-primary group-hover:text-white transition-all">
              <FileText size={28} />
            </div>

            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 uppercase mb-2 truncate pr-16">{template.nome_modelo}</h3>
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-widest mb-6">
              <span className="flex items-center gap-2">
                <Database size={12} /> {Object.keys(template.coordenadas || {}).length} Campos Mapeados
              </span>
              <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded text-[8px] font-bold">{template.tipo_documento || 'Invoice'}</span>
            </div>

            <button
              onClick={() => {
                setEditingTemplate(template);
                setCoords(template.coordenadas || {});
                setActiveFieldForMapping(null);
              }}
              className="w-full py-3 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-primary dark:hover:bg-slate-700 hover:text-white rounded-xl font-black text-xs uppercase tracking-widest border border-slate-100 dark:border-slate-700 transition-all shadow-sm"
            >
              Configurar Layout
            </button>
          </div>
        ))}

        {templates.length === 0 && !isFetching && (
          <div className="col-span-full py-20 text-center bg-slate-50 dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800">
            <div className="mx-auto w-20 h-20 mb-6 bg-slate-100 dark:bg-slate-800 rounded-3xl flex items-center justify-center text-slate-300 dark:text-slate-600">
              <Layout size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-400 uppercase mb-2">Nenhum modelo encontrado</h2>
            <p className="text-slate-400 font-bold tracking-widest text-[10px] uppercase">Comece criando um novo modelo de PDF</p>
          </div>
        )}
      </div>

      {/* Modal Novo Modelo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/40 backdrop-blur-md animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95">
            <div className="bg-primary p-8 text-center relative overflow-hidden">
              <h2 className="text-2xl font-black text-white uppercase tracking-tight relative z-10">
                Novo <span className="text-accent">Modelo</span>
              </h2>
              <p className="text-slate-300 text-xs mt-1 font-bold">Defina o tipo e o PDF base do seu template</p>
            </div>

            <form onSubmit={handleUpload} className="p-8 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Nome do Modelo</label>
                <input
                  type="text"
                  required
                  value={nomeModelo}
                  onChange={(e) => setNomeModelo(e.target.value)}
                  placeholder="Ex: Fatura Comercial MR4"
                  className="w-full bg-slate-50 dark:bg-slate-800 px-5 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 focus:border-accent outline-none text-sm font-bold text-slate-900 dark:text-slate-100 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">Tipo de Documento</label>
                <select
                  value={tipoDocumento}
                  onChange={e => setTipoDocumento(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 px-5 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 focus:border-accent outline-none text-sm font-bold text-slate-900 dark:text-slate-100 transition-all"
                >
                  <option value="Invoice">Invoice (Fatura Comercial)</option>
                  <option value="Packing List">Packing List (Romaneio)</option>
                  <option value="ISF">ISF Form</option>
                  <option value="Certificado">Certificado de Origem</option>
                  <option value="Conhecimento">Conhecimento de Embarque (BL/AWB)</option>
                </select>
              </div>

              <div className="flex items-center gap-3 px-1">
                <input
                  type="checkbox"
                  id="blankPageCheck"
                  checked={useBlankPage}
                  onChange={e => setUseBlankPage(e.target.checked)}
                  className="w-4 h-4 rounded text-accent accent-accent cursor-pointer"
                />
                <label htmlFor="blankPageCheck" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                  Começar com Folha em Branco (Sem PDF base)
                </label>
              </div>

              {!useBlankPage && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest px-1">PDF Base (Formulário Vazio)</label>
                  <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-accent/30 rounded-2xl cursor-pointer hover:bg-accent/5 transition-all bg-accent/5">
                    <div className="flex flex-col items-center justify-center pt-3 pb-3 text-center px-4">
                      <Upload className="mb-2 text-accent" size={24} />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {selectedFile ? selectedFile.name : 'Clique para selecionar o PDF'}
                      </p>
                    </div>
                    <input type="file" className="hidden" accept=".pdf" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                  </label>
                </div>
              )}

              {useBlankPage && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 text-center">
                  <FilePlus size={28} className="mx-auto text-slate-400 mb-1" />
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Folha limpa A4 (595x842 pt) será gerada para o layout.</p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-accent text-primary rounded-2xl font-black text-sm uppercase tracking-wider transition-all shadow-lg hover:brightness-105 active:scale-95 disabled:bg-slate-300 dark:disabled:bg-slate-700"
              >
                {isLoading ? <Loader2 className="animate-spin mx-auto" size={20} /> : <><Sparkles size={18} className="inline mr-2" /> CRIAR MODELO</>}
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-full text-xs font-bold text-slate-400 uppercase hover:text-slate-600 dark:hover:text-slate-300 transition-all text-center block pt-1"
              >
                Cancelar
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplatesPage;
