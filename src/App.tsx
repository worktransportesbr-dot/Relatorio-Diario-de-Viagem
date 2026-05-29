import React, { useState, useEffect, useRef } from 'react';
import {
  Settings,
  Upload,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Check,
  Camera,
  MessageSquare,
  ClipboardList,
  RefreshCw,
  Clock,
  Car,
  Calendar,
  AlertOctagon,
  AlertTriangle,
  X,
  Plus,
  Eye,
  CheckCircle2,
  User,
  UserCheck,
  ChevronDown
} from 'lucide-react';
import {
  ResponseType,
  FarolStatus,
  ImageEvidence,
  SettingsConfig,
  ReportHeader,
  ReportState,
  Driver
} from './types';
import { checklistSections } from './data/checklistData';
import { generateReportPDF } from './lib/pdfGenerator';
import SettingsModal from './components/SettingsModal';
import DistributionModal from './components/DistributionModal';
import DriverRegistryModal from './components/DriverRegistryModal';

const INITIAL_SETTINGS: SettingsConfig = {
  companyLogo: null,
  emailContacts: [
    { id: '1', name: 'Gestão de Frotas Central', email: 'frotas@empresa.com' },
    { id: '2', name: 'Suporte Operações SGI', email: 'sgi-checklist@empresa.com' }
  ],
  driveConnected: false,
  driveFolderId: '',
  driveFolderName: 'Relatórios de Viagem'
};

const DEFAULT_DOC_ID = 'PRO – PDR – 001 – ANEXO V';
const DEFAULT_REVISION = '09';

export default function App() {
  // --- STATE ---
  const [driverName, setDriverName] = useState('');
  const [plateCavalo, setPlateCavalo] = useState('');
  const [plateReboque1, setPlateReboque1] = useState('');
  const [plateReboque2, setPlateReboque2] = useState('');
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isDriverModalOpen, setIsDriverModalOpen] = useState(false);
  const [isDriverDropdownOpen, setIsDriverDropdownOpen] = useState(false);

  // Computed plate string to preserve compatibility in existing render functions and PDF
  const plate = [
    plateCavalo ? `${plateCavalo}` : '',
    plateReboque1 ? `R1: ${plateReboque1}` : '',
    plateReboque2 ? `R2: ${plateReboque2}` : ''
  ].filter(Boolean).join(' / ');

  // Plate formatter helper
  const formatPlate = (val: string) => {
    let raw = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (raw.length > 3) {
      raw = raw.slice(0, 3) + '-' + raw.slice(3, 7);
    }
    return raw.slice(0, 8);
  };
  const [dateStr, setDateStr] = useState(() => {
    // Current date in YYYY-MM-DD
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [farol, setFarol] = useState<FarolStatus>('VERDE');
  const [docId, setDocId] = useState(DEFAULT_DOC_ID);
  const [revision, setRevision] = useState(DEFAULT_REVISION);

  // Responses state (Question ID -> Reply Choice)
  const [responses, setResponses] = useState<Record<number, ResponseType>>({});
  
  // Images Uploads state
  const [images, setImages] = useState<ImageEvidence[]>([]);
  
  // Custom textarea notes
  const [notes, setNotes] = useState('');
  
  // Current wizard workflow step: 0 to 4 (representing Etapa 1 de 5)
  const [currentStep, setCurrentStep] = useState(0);

  // Settings Configuration State
  const [settings, setSettings] = useState<SettingsConfig>(INITIAL_SETTINGS);

  // Modals visibility state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDistributionOpen, setIsDistributionOpen] = useState(false);
  const [generatedPdf, setGeneratedPdf] = useState<any>(null);

  // Toast message notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Custom alert and confirm states for reliable iframe execution without browser alert blockers
  const [customAlert, setCustomAlert] = useState<{ title?: string; message: string } | null>(null);
  const [customConfirm, setCustomConfirm] = useState<{
    title?: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const showAlert = (message: string, title: string = 'Atenção') => {
    setCustomAlert({ title, message });
  };

  const showConfirm = (message: string, onConfirm: () => void, title: string = 'Confirmação') => {
    setCustomConfirm({ title, message, onConfirm });
  };

  // Selected image for fullscreen light-box zoom
  const [zoomImage, setZoomImage] = useState<string | null>(null);

  // Drag and Drop drag over tracker
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Dismiss zoom image overlay on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomImage(null);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // --- LOCALSTORAGE BACKUP ---
  useEffect(() => {
    // 1. Initial Load settings
    const storedSettings = localStorage.getItem('rdv_settings');
    if (storedSettings) {
      try {
        setSettings(JSON.parse(storedSettings));
      } catch (e) {
        console.error(e);
      }
    }

    // 2. Initial Load drivers list
    const storedDrivers = localStorage.getItem('rdv_drivers_list');
    if (storedDrivers) {
      try {
        setDrivers(JSON.parse(storedDrivers));
      } catch (e) {
        console.error(e);
      }
    }

    // 3. Initial Load draft checklist data
    const storedDraft = localStorage.getItem('rdv_draft_report_state');
    if (storedDraft) {
      try {
        const draft: ReportState = JSON.parse(storedDraft);
        setDriverName(draft.header.driverName);
        setPlateCavalo(draft.header.plateCavalo || draft.header.plate || '');
        setPlateReboque1(draft.header.plateReboque1 || '');
        setPlateReboque2(draft.header.plateReboque2 || '');
        setDateStr(draft.header.date);
        setFarol(draft.header.farol);
        setDocId(draft.header.docId || DEFAULT_DOC_ID);
        setRevision(draft.header.revision || DEFAULT_REVISION);
        setResponses(draft.checklistResponses || {});
        setImages(draft.images || []);
        setNotes(draft.notes || '');
        setCurrentStep(draft.currentStep || 0);

        showToast('Rascunho recuperado com sucesso para continuar preenchimento!');
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Save current report details state to localStorage on any input changes
  useEffect(() => {
    const reportDraft: ReportState = {
      header: {
        driverName,
        plate,
        plateCavalo,
        plateReboque1,
        plateReboque2,
        date: dateStr,
        farol,
        docId,
        revision
      },
      checklistResponses: responses,
      images,
      notes,
      currentStep
    };
    try {
      localStorage.setItem('rdv_draft_report_state', JSON.stringify(reportDraft));
    } catch (e) {
      console.warn('Draft failed storage save:', e);
    }
  }, [driverName, plateCavalo, plateReboque1, plateReboque2, dateStr, farol, docId, revision, responses, images, notes, currentStep, plate]);

  // Handle saving of Settings
  const handleSaveSettings = (newSettings: SettingsConfig) => {
    setSettings(newSettings);
    localStorage.setItem('rdv_settings', JSON.stringify(newSettings));
  };

  // Toast automation
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // --- ACTIONS ---
  // Driver Database Management
  const handleAddDriver = (newDriver: Omit<Driver, "id">) => {
    const created: Driver = {
      ...newDriver,
      id: Date.now().toString(),
    };
    const updated = [...drivers, created];
    setDrivers(updated);
    localStorage.setItem('rdv_drivers_list', JSON.stringify(updated));
    showToast(`Motorista "${newDriver.name}" cadastrado com sucesso!`);
  };

  const handleDeleteDriver = (id: string) => {
    const updated = drivers.filter((d) => d.id !== id);
    setDrivers(updated);
    localStorage.setItem('rdv_drivers_list', JSON.stringify(updated));
    showToast('Motorista removido da base de dados.');
  };

  const handleSelectDriver = (driver: Driver) => {
    setDriverName(driver.name);
    setPlateCavalo(driver.plateCavalo);
    setPlateReboque1(driver.plateReboque1 || '');
    setPlateReboque2(driver.plateReboque2 || '');
    setIsDriverModalOpen(false);
    showToast(`Condutor "${driver.name}" e veículo vinculados!`);
  };

  // Clean form / reset draft
  const handleResetChecklist = () => {
    showConfirm(
      'Deseja limpar o rascunho atual e começar um relatório diário de viagem do zero? Todos os dados inseridos serão apagados.',
      () => {
        setDriverName('');
        setPlateCavalo('');
        setPlateReboque1('');
        setPlateReboque2('');
        setDateStr(new Date().toISOString().split('T')[0]);
        setFarol('VERDE');
        setResponses({});
        setImages([]);
        setNotes('');
        setCurrentStep(0);
        localStorage.removeItem('rdv_draft_report_state');
        showToast('O sistema foi limpo! Rascunho descarregado.');
      },
      'Limpar Formulário'
    );
  };

  // File addition base64 processing
  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesList = e.target.files;
    if (!filesList) return;
    addFileList(filesList);
  };

  const addFileList = (files: FileList) => {
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) {
        showAlert('Por favor, faça upload de imagens apenas.');
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64Str = reader.result as string;
        const newImg: ImageEvidence = {
          id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
          dataUrl: base64Str,
          caption: ''
        };
        setImages((prev) => [...prev, newImg]);
      };
      reader.readAsDataURL(file);
    });
    showToast('Imagens adicionadas com sucesso!');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      addFileList(files);
    }
  };

  const handleRemoveImage = (id: string) => {
    setImages(images.filter((img) => img.id !== id));
    showToast('Foto removida!');
  };

  const handleUpdateCaption = (id: string, text: string) => {
    setImages(
      images.map((img) => (img.id === id ? { ...img, caption: text } : img))
    );
  };

  // STEP BACK AND FORWARD SYSTEM
  const handleNextStep = () => {
    // Validate current step
    if (currentStep === 0) {
      if (!driverName.trim()) {
        showAlert('Por favor, informe o Nome do Condutor!');
        return;
      }
      if (!plateCavalo.trim() || plateCavalo.length < 8) {
        showAlert('Por favor, informe uma Placa do Cavalo válida no formato AAA-0000 ou AAA-0A00!');
        return;
      }
      if (!dateStr) {
        showAlert('Por favor, informe a Data da viagem!');
        return;
      }
    }



    // Go next
    setCurrentStep((prev) => Math.min(prev + 1, 4));
    showToast(`Etapa ${currentStep + 1} concluída com sucesso!`);
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  // CHECKLIST ANSWER HANDLING
  const handleAnswerAllInCurrentSection = (sectionId: string, replyType: ResponseType) => {
    const section = checklistSections.find((s) => s.id === sectionId);
    if (!section) return;

    const newResponses = { ...responses };
    section.items.forEach((item) => {
      newResponses[item.id] = replyType;
    });
    setResponses(newResponses);
    showToast(`Toda a seção "${section.title}" marcada como ${replyType}!`);
  };

  const handleSetSingleAnswer = (questionId: number, answer: ResponseType) => {
    setResponses({
      ...responses,
      [questionId]: answer
    });
  };

  // VALIDATION CHECKS
  const getUnansweredQuestions = () => {
    const unanswered: number[] = [];
    checklistSections.forEach((section) => {
      section.items.forEach((item) => {
        if (!responses[item.id]) {
          unanswered.push(item.id);
        }
      });
    });
    return unanswered;
  };

  // GENERATE THE FINAL PDF REPORT
  const handleGeneratePDFAndDistribute = () => {
    // Correct validations
    if (!driverName.trim() || !plateCavalo.trim() || !dateStr) {
      showAlert('Cabeçalho incompleto! Por favor preencha o nome do condutor, placa do cavalo e data da viagem na Etapa 1.');
      setCurrentStep(0);
      return;
    }

    // Standard validate - all 38 checkmarked
    const unanswered = getUnansweredQuestions();
    if (unanswered.length > 0) {
      showAlert(`Todas as perguntas devem ser respondidas! Existem ${unanswered.length} itens pendentes de preenchimento (Itens: ${unanswered.join(', ')}).`);
      setCurrentStep(1); // Jump back to checklist tab
      return;
    }



    // Draw Report Programmatically
    const doc = generateReportPDF({
      driverName,
      plate,
      date: dateStr,
      farol,
      docId,
      revision,
      checklistResponses: responses,
      images,
      notes,
      settings
    });

    // Save drawn PDF into component state
    setGeneratedPdf(doc);
    // Expand Distribution options
    setIsDistributionOpen(true);
  };

  // Statistics counters
  const totalQuestionsListCount = checklistSections.reduce((sum, sec) => sum + sec.items.length, 0);
  const totalRepliedCount = Object.keys(responses).length;
  const unansweredCount = totalQuestionsListCount - totalRepliedCount;

  // Render variables
  const stepTitlesList = [
    '01. Cabeçalho',
    '02. Checklist SGI',
    '03. Fotos (2+)',
    '04. Anotações',
    '05. Resumo e Emissão'
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 border-8 border-slate-900 flex flex-col font-sans select-text">
      
      {/* HEADER SECTION IN GEOMETRIC BALANCE DESIGN */}
      <header className="bg-slate-900 text-white flex items-center justify-between px-6 py-4 border-b-2 border-slate-900">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-emerald-500 rounded-sm flex items-center justify-center font-extrabold text-xl text-slate-900 shadow-sm border border-slate-900 select-none">
            RDV
          </div>
          <div>
            <h1 className="text-md sm:text-lg font-extrabold uppercase tracking-tight">Relatório Diário de Viagem</h1>
            <p className="text-[10px] sm:text-[11px] opacity-70 font-semibold tracking-wider uppercase">SISTEMA DE GESTÃO INTEGRADO (SGI)</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Step visual meter for Desktop/Tablet */}
          <div className="hidden md:flex flex-col text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Progresso de Preenchimento</span>
            <div className="flex items-center gap-2 mt-1">
              <div className="h-2 bg-slate-800 w-44 rounded-sm border border-slate-700 overflow-hidden relative">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${(totalRepliedCount / totalQuestionsListCount) * 100}%` }}
                />
              </div>
              <span className="text-[10px] font-mono font-bold text-emerald-400">{totalRepliedCount}/{totalQuestionsListCount}</span>
            </div>
          </div>

          {/* Settings Trigger Icon */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-10 h-10 bg-slate-800 hover:bg-slate-700 hover:text-emerald-400 border border-slate-700 rounded-md flex items-center justify-center cursor-pointer transition-all shadow-md shrink-0"
            title="Abrir Configurações do Sistema"
          >
            <Settings className="w-5 h-5 animate-spin-slow" />
          </button>
        </div>
      </header>

      {/* TOP WIZARD PROGRESS BAR (Etapa X de 5) */}
      <div className="bg-slate-800 text-slate-300 px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-900">
        <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider text-white">
          <Clock className="w-4 h-4 text-emerald-500" />
          <span>Etapa {currentStep + 1} de 5:</span>
          <span className="text-emerald-400 font-extrabold">{stepTitlesList[currentStep]}</span>
        </div>

        {/* Wizard indicator bulbs */}
        <div className="flex gap-1.5">
          {stepTitlesList.map((_, idx) => (
            <button
              key={idx}
              onClick={() => {
                // If moving far ahead, validate step 1
                if (idx > 0 && (!driverName.trim() || !plateCavalo.trim())) {
                  showAlert('Preencha os dados do condutor e a placa do cavalo na Etapa 1 primeiro!');
                  return;
                }
                setCurrentStep(idx);
              }}
              className={`w-7 h-7 rounded-xs font-mono font-bold text-xs flex items-center justify-center border transition-all ${
                idx === currentStep
                  ? 'bg-emerald-500 text-slate-900 border-slate-950 font-black'
                  : idx < currentStep
                  ? 'bg-slate-700 text-emerald-400 border-slate-900 hover:bg-slate-650'
                  : 'bg-slate-800 text-slate-500 border-slate-750'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* APP WORKSPACE (GRID SHIPPED WITH ASIDE PANEL VIEW IN GENERAL FLOW) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[280px_1fr] overflow-hidden">
        
        {/* ASIDE PREVIEW BAR: STATIC STATS AND HEADER DATA VIEW */}
        <aside className="bg-white border-r border-slate-900 p-5 flex flex-col gap-6 lg:overflow-y-auto select-none">
          
          <div className="border border-slate-200 bg-slate-50 p-4 rounded-sm flex flex-col gap-2">
            <h3 className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">Documento de Controle</h3>
            <div className="text-xs font-bold text-slate-800 flex flex-col gap-1">
              <span className="font-mono text-slate-700">{docId}</span>
              <span className="text-slate-500">Revisão: <strong className="text-slate-900">{revision}</strong></span>
            </div>
            
            <div className="flex gap-2 mt-2">
              <div className="flex-1 flex flex-col gap-1">
                <span className="text-[8px] font-bold uppercase text-slate-500">Cód. Interno</span>
                <input
                  type="text"
                  value={docId}
                  onChange={(e) => setDocId(e.target.value)}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[10px] font-mono focus:outline-none focus:border-slate-800"
                />
              </div>
              <div className="w-14 flex flex-col gap-1">
                <span className="text-[8px] font-bold uppercase text-slate-500">Revisão</span>
                <input
                  type="text"
                  value={revision}
                  onChange={(e) => setRevision(e.target.value)}
                  className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[10px] font-mono focus:outline-none focus:border-slate-800 text-center"
                />
              </div>
            </div>
          </div>

          {/* Quick Info card */}
          <div className="flex flex-col gap-4">
            <h4 className="text-[11px] font-extrabold uppercase text-slate-800 tracking-wider border-b border-slate-200 pb-1.5 flex items-center gap-1">
              <Car className="w-3.5 h-3.5 text-slate-500" />
              Detalhador Operacional
            </h4>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-800 uppercase">Condutor</label>
              <div className="bg-slate-100 px-3 py-2 border border-slate-200 rounded-sm text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>{driverName || <span className="text-slate-400 font-semibold italic">Não informado</span>}</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-800 uppercase">Veículo / Placa</label>
              <div className="bg-slate-100 px-3 py-2 border border-slate-200 rounded-sm text-xs font-bold text-slate-800 font-mono">
                {plate || <span className="text-slate-400 font-semibold italic">Não informada</span>}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-800 uppercase">Data da Viagem</label>
              <div className="bg-slate-100 px-3 py-2 border border-slate-200 rounded-sm text-xs font-bold text-slate-800">
                {dateStr ? dateStr.split('-').reverse().join('/') : 'N/D'}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-slate-800 uppercase">Farol de Segurança</label>
              <div className="flex gap-1 mt-1">
                <span className={`flex-1 py-1 text-[9px] font-extrabold text-center rounded-xs ${farol === 'VERDE' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 opacity-40'}`}>VERDE</span>
                <span className={`flex-1 py-1 text-[9px] font-extrabold text-center rounded-xs ${farol === 'AMARELO' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-400 opacity-40'}`}>AMARELO</span>
                <span className={`flex-1 py-1 text-[9px] font-extrabold text-center rounded-xs ${farol === 'VERMELHO' ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-400 opacity-40'}`}>VERMELHO</span>
              </div>
            </div>
          </div>

          {/* Completion tracker status bubble */}
          <div className="mt-auto pt-4 border-t border-slate-200">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[9px] font-bold text-slate-500 uppercase">Respondidas</span>
              <span className="text-[10px] font-mono font-bold text-slate-800">{totalRepliedCount} / {totalQuestionsListCount}</span>
            </div>
            
            {unansweredCount > 0 ? (
              <div className="p-2 border border-amber-200 bg-amber-50 rounded-xs text-[9px] text-amber-800 flex gap-1.5 font-semibold leading-relaxed">
                <AlertOctagon className="w-3.5 h-3.5 shrink-0" />
                <span>Resta responder {unansweredCount} perguntas do checklist para a emissão!</span>
              </div>
            ) : (
              <div className="p-2 border border-emerald-200 bg-emerald-50 rounded-xs text-[9px] text-emerald-800 flex gap-1.5 font-bold leading-relaxed items-center">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                <span>Formulário completo! Checklist liberado.</span>
              </div>
            )}

            <button
              onClick={handleResetChecklist}
              className="mt-3 w-full flex items-center justify-center gap-1 py-1.5 bg-slate-900 border border-slate-950 text-white rounded text-[9px] font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-emerald-500" /> Limpar Formulário
            </button>
          </div>
        </aside>

        {/* MAIN WIZARD STEPS BOX */}
        <main className="bg-white p-5 md:p-8 overflow-y-auto flex flex-col border-b border-slate-900">
          
          {/* STEP 1: CABEÇALHO FORM */}
          {currentStep === 0 && (
            <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
              <div className="border-b border-slate-900 pb-3">
                <h2 className="font-mono italic font-bold text-lg text-slate-900">Etapa 1: Cabeçalho do Relatório</h2>
                <p className="text-xs text-slate-500 mt-1">Preencha os dados do motorista condutor, detalhes do veículo e selecione o farol de monitoramento inicial.</p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Nome do Condutor *</label>
                    <button
                      type="button"
                      onClick={() => setIsDriverModalOpen(true)}
                      className="text-[10px] font-extrabold text-indigo-700 hover:text-indigo-950 uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded border border-slate-300"
                    >
                      <UserCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" /> Gerenciar Motoristas
                    </button>
                  </div>
                  <div className="relative">
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={driverName}
                        onChange={(e) => {
                          setDriverName(e.target.value);
                          setIsDriverDropdownOpen(true);
                        }}
                        onFocus={() => setIsDriverDropdownOpen(true)}
                        placeholder="Nome completo do motorista"
                        className="w-full bg-slate-50 border border-slate-350 rounded-sm pl-3.5 pr-10 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                      />
                      <button
                        type="button"
                        onClick={() => setIsDriverDropdownOpen(!isDriverDropdownOpen)}
                        className="absolute right-2 text-slate-450 hover:text-slate-850 focus:outline-none p-1.5 cursor-pointer"
                        title="Ver lista de motoristas"
                      >
                        <ChevronDown 
                          className="w-4 h-4 transition-transform duration-250 text-slate-600" 
                          style={{ transform: isDriverDropdownOpen ? 'rotate(180deg)' : 'none' }}
                        />
                      </button>
                    </div>

                    {/* Custom Dropdown Dialog overlay (iframe safe) */}
                    {isDriverDropdownOpen && (
                      <>
                        <div 
                          className="fixed inset-0 z-30 bg-transparent" 
                          onClick={() => setIsDriverDropdownOpen(false)}
                        />
                        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-900 shadow-2xl rounded-sm z-40 max-h-60 overflow-y-auto animate-fade-in divide-y divide-slate-150">
                          {drivers.length === 0 ? (
                            <div className="p-4 text-center select-none">
                              <p className="text-xs text-slate-500 italic">Nenhum motorista cadastrado ainda no sistema.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  setIsDriverDropdownOpen(false);
                                  setIsDriverModalOpen(true);
                                }}
                                className="mt-2 text-[10px] font-black text-indigo-700 hover:text-indigo-950 uppercase tracking-wider bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded transition-all cursor-pointer"
                              >
                                + Cadastrar Motorista
                              </button>
                            </div>
                          ) : (
                            <div className="py-1">
                              <div className="px-3 py-1.5 bg-slate-100 text-[9px] font-mono font-black text-slate-500 uppercase tracking-widest select-none">
                                Escolha um Motorista para Vincular
                              </div>
                              {drivers
                                .filter(d => d.name.toLowerCase().includes(driverName.toLowerCase()))
                                .map((d) => (
                                  <button
                                    key={d.id}
                                    type="button"
                                    onClick={() => {
                                      setDriverName(d.name);
                                      setPlateCavalo(d.plateCavalo);
                                      setPlateReboque1(d.plateReboque1 || '');
                                      setPlateReboque2(d.plateReboque2 || '');
                                      setIsDriverDropdownOpen(false);
                                      showToast(`Condutor "${d.name}" e reboques preenchidos!`);
                                    }}
                                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex flex-col gap-0.5 cursor-pointer transition-colors border-b border-slate-100 last:border-b-0"
                                  >
                                    <span className="text-xs font-bold text-slate-900 italic">{d.name}</span>
                                    <span className="text-[10px] font-mono font-medium text-slate-500">
                                      Placa Cavalo: <strong className="text-slate-800 font-bold">{d.plateCavalo}</strong>
                                      {d.plateReboque1 && ` | Reboque 1: ${d.plateReboque1}`}
                                      {d.plateReboque2 && ` | Reboque 2: ${d.plateReboque2}`}
                                    </span>
                                  </button>
                                ))}
                              {drivers.filter(d => d.name.toLowerCase().includes(driverName.toLowerCase())).length === 0 && (
                                <div className="p-4 text-center text-xs text-slate-500 italic">
                                  Nenhum motorista encontrado com "{driverName}"
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  
                  {/* Quick Select Chips */}
                  {drivers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1 border border-dashed border-slate-200 p-2 bg-slate-50 rounded-sm">
                      <span className="text-[9px] font-mono font-bold text-slate-450 self-center uppercase mr-1">Vínculo Rápido:</span>
                      {drivers.slice(0, 4).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => {
                            setDriverName(d.name);
                            setPlateCavalo(d.plateCavalo);
                            setPlateReboque1(d.plateReboque1 || '');
                            setPlateReboque2(d.plateReboque2 || '');
                            showToast(`Motorista "${d.name}" carregado!`);
                          }}
                          className="text-[9px] font-mono font-bold bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-250 hover:border-slate-900 px-2.5 py-1 rounded transition-all cursor-pointer truncate max-w-[140px]"
                          title={`${d.name} (${d.plateCavalo})`}
                        >
                          {d.name.split(' ')[0]} ({d.plateCavalo})
                        </button>
                      ))}
                      {drivers.length > 4 && (
                        <button
                          type="button"
                          onClick={() => setIsDriverModalOpen(true)}
                          className="text-[9px] text-indigo-600 font-extrabold self-center hover:underline cursor-pointer uppercase"
                        >
                          + {drivers.length - 4} outros
                        </button>
                      )}
                    </div>
                  )}
                  
                  <p className="text-[10px] text-slate-400 italic">Preenchimento obrigatório para homologação.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Placa do Cavalo *</label>
                    <input
                      type="text"
                      value={plateCavalo}
                      onChange={(e) => setPlateCavalo(formatPlate(e.target.value))}
                      placeholder="Ex: AAA-0000"
                      className="w-full bg-slate-50 border border-slate-350 rounded-sm px-3.5 py-3 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                    />
                    <p className="text-[9px] text-slate-400 italic">Caminhão trator.</p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Placa do Reboque 1</label>
                    <input
                      type="text"
                      value={plateReboque1}
                      onChange={(e) => setPlateReboque1(formatPlate(e.target.value))}
                      placeholder="Ex: BBB-1111 (Opcional)"
                      className="w-full bg-slate-50 border border-slate-350 rounded-sm px-3.5 py-3 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                    />
                    <p className="text-[9px] text-slate-400 italic">Opcional.</p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Placa do Reboque 2</label>
                    <input
                      type="text"
                      value={plateReboque2}
                      onChange={(e) => setPlateReboque2(formatPlate(e.target.value))}
                      placeholder="Ex: CCC-2222 (Opcional)"
                      className="w-full bg-slate-50 border border-slate-350 rounded-sm px-3.5 py-3 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                    />
                    <p className="text-[9px] text-slate-400 italic">Opcional.</p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 border-t border-slate-100 pt-4">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Data da Viagem *</label>
                  <input
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-350 rounded-sm px-3.5 py-3 text-sm font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                  />
                </div>

                {/* FAROL SELECTOR */}
                <div className="flex flex-col gap-1.5 p-4 border border-slate-200 bg-slate-50 rounded">
                  <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider">Farol de Segurança</label>
                  <p className="text-xs text-slate-500 mb-2">Informe o nível geral de alerta / criticidade da viagem:</p>
                  
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setFarol('VERDE')}
                      className={`py-3 rounded text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                        farol === 'VERDE'
                          ? 'bg-emerald-500 text-white border-emerald-600 shadow-md scale-102 ring-2 ring-emerald-300'
                          : 'bg-white text-slate-500 border-slate-200 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white border border-emerald-700 inline-block shrink-0" />
                      Verde (Seguro)
                    </button>

                    <button
                      type="button"
                      onClick={() => setFarol('AMARELO')}
                      className={`py-3 rounded text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                        farol === 'AMARELO'
                          ? 'bg-amber-500 text-white border-amber-600 shadow-md scale-102 ring-2 ring-amber-300'
                          : 'bg-white text-slate-500 border-slate-200 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white border border-amber-700 inline-block shrink-0" />
                      Amarelo (Atenção)
                    </button>

                    <button
                      type="button"
                      onClick={() => setFarol('VERMELHO')}
                      className={`py-3 rounded text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                        farol === 'VERMELHO'
                          ? 'bg-rose-500 text-white border-rose-600 shadow-md scale-102 ring-2 ring-rose-300'
                          : 'bg-white text-slate-500 border-slate-200 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full bg-white border border-rose-700 inline-block shrink-0" />
                      Vermelho (Risco)
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* STEP 2: CHECKLIST QUESTIONS */}
          {currentStep === 1 && (
            <div className="flex flex-col gap-6 max-w-3xl mx-auto w-full">
              <div className="border-b border-slate-900 pb-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <h2 className="font-mono italic font-bold text-lg text-slate-900">Etapa 2: Checklist do Motorista</h2>
                  <p className="text-xs text-slate-500 mt-1">É obrigatório preencher todas as 38 perguntas do SGI para liberar o relatório diário.</p>
                </div>
                
                <div className="flex gap-2">
                  <div className="p-2 border border-slate-250 bg-slate-50 rounded-sm text-center">
                    <p className="text-[9px] font-bold text-slate-500 uppercase">Preenchidas</p>
                    <p className="text-sm font-mono font-bold text-slate-800">{totalRepliedCount}/{totalQuestionsListCount}</p>
                  </div>
                </div>
              </div>

              {/* Loop Sections */}
              <div className="flex flex-col gap-8">
                {checklistSections.map((section, secIdx) => {
                  const sectionItemIds = section.items.map(i => i.id);
                  const isSectionFullyAnswered = sectionItemIds.every(id => !!responses[id]);

                  return (
                    <div key={section.id} className="border border-slate-900 rounded-md overflow-hidden bg-white shadow-xs">
                      {/* Section header in Design Palette */}
                      <div className="bg-slate-900 text-white p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                          <p className="text-[9px] font-bold text-emerald-400 uppercase tracking-widest leading-none mb-1">Seção {secIdx + 1}</p>
                          <h3 className="font-serif italic text-md text-white font-semibold leading-relaxed">{section.title}</h3>
                        </div>

                        {/* Bulk choices trigger */}
                        <div className="flex items-center gap-1 bg-slate-800 p-1 rounded pr-2 self-end sm:self-auto select-none">
                          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest px-1.5">Marcar tudo:</span>
                          <button
                            type="button"
                            onClick={() => handleAnswerAllInCurrentSection(section.id, 'SIM')}
                            className="px-2 py-1 bg-slate-950 hover:bg-slate-900 rounded text-[9px] font-extrabold text-emerald-400"
                          >
                            SIM
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAnswerAllInCurrentSection(section.id, 'NÃO')}
                            className="px-2 py-1 bg-slate-950 hover:bg-slate-900 rounded text-[9px] font-extrabold text-rose-400"
                          >
                            NÃO
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAnswerAllInCurrentSection(section.id, 'NA')}
                            className="px-2 py-1 bg-slate-950 hover:bg-slate-900 rounded text-[9px] font-extrabold text-slate-300"
                          >
                            NA
                          </button>
                        </div>
                      </div>

                      {/* Section Questions */}
                      <div className="divide-y divide-slate-200">
                        {section.items.map((item) => {
                          const replyValue = responses[item.id];
                          return (
                            <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50 transition-colors">
                              <div className="flex-1 flex gap-2 w-full">
                                <span className="font-mono font-bold text-slate-400 text-xs mt-0.5">{String(item.id).padStart(2, '0')}.</span>
                                <p className="text-xs font-semibold text-slate-800 leading-relaxed max-w-xl">{item.text}</p>
                              </div>

                              {/* Simulation Choices */}
                              <div className="flex bg-slate-100 p-1.5 rounded-full select-none justify-between w-48 shrink-0 self-end md:self-auto border border-slate-200">
                                <button
                                  type="button"
                                  onClick={() => handleSetSingleAnswer(item.id, 'SIM')}
                                  className={`w-[52px] py-1 text-[10px] font-bold uppercase transition-all rounded-full ${
                                    replyValue === 'SIM'
                                      ? 'bg-slate-900 text-white shadow-xs font-black'
                                      : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                                  }`}
                                >
                                  SIM
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetSingleAnswer(item.id, 'NÃO')}
                                  className={`w-[52px] py-1 text-[10px] font-bold uppercase transition-all rounded-full ${
                                    replyValue === 'NÃO'
                                      ? 'bg-rose-600 text-white shadow-xs font-black'
                                      : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                                  }`}
                                >
                                  NÃO
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetSingleAnswer(item.id, 'NA')}
                                  className={`w-[52px] py-1 text-[10px] font-bold uppercase transition-all rounded-full ${
                                    replyValue === 'NA'
                                      ? 'bg-slate-700 text-white shadow-xs font-black'
                                      : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
                                  }`}
                                >
                                  N.A
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: PHOTO EVIDENCE UPLOAD */}
          {currentStep === 2 && (
            <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
              <div className="border-b border-slate-900 pb-3">
                <h2 className="font-mono italic font-bold text-lg text-slate-900">Etapa 3: Upload de Imagens</h2>
                <p className="text-xs text-slate-500 mt-1">Carregue as fotos que desejar do início ou fim da viagem para vinculação no PDF do checklist diário (opcional).</p>
              </div>

              {/* Photo Area Dropzone */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                    : 'border-slate-350 bg-slate-50 text-slate-600 hover:border-slate-800 hover:bg-slate-100'
                }`}
              >
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileSelection}
                  ref={fileInputRef}
                />
                
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center border border-slate-200 shadow-sm text-slate-700 mb-3 select-none">
                  <Camera className="w-6 h-6 text-slate-850" />
                </div>
                
                <p className="text-xs font-bold text-slate-800">Arraste fotos aqui ou clique para selecionar</p>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal max-w-md">Formatos suportados: PNG, JPEG ou SVG. Capturas diretas de câmera de smartphones e galeria do frotista.</p>
              </div>

              {/* Photos Counter Validation Info */}
              <div className="flex items-center justify-between px-3 py-2 bg-slate-100 border border-slate-250 rounded select-none">
                <span className="text-[10px] font-bold uppercase text-slate-500">Mídia(s) Carregada(s)</span>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800">
                  {images.length} {images.length === 1 ? 'foto' : 'fotos'}
                </span>
              </div>

              {/* Images Grid */}
              {images.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  {images.map((img, idx) => (
                    <div key={img.id} className="border border-slate-900 bg-white rounded overflow-hidden shadow-xs flex flex-col group">
                      <div className="relative aspect-video bg-slate-100 border-b border-slate-200 overflow-hidden">
                        <img 
                          src={img.dataUrl} 
                          alt={`Mídia ${idx + 1}`} 
                          className="w-full h-full object-cover cursor-zoom-in transition-transform duration-300 group-hover:scale-105" 
                          onClick={() => setZoomImage(img.dataUrl)}
                          title="Clique para ampliar"
                        />
                        <div 
                          onClick={() => setZoomImage(img.dataUrl)}
                          className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-zoom-in pointer-events-none"
                        >
                          <span className="bg-black/80 text-white text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider">
                            Ampliar Foto
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(img.id)}
                          className="absolute top-2 right-2 p-1.5 bg-black/75 hover:bg-black text-white rounded transition-colors z-10"
                          title="Remover Imagem"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="p-3 flex flex-col gap-1.5">
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest pl-1">Legenda da Foto (Opcional)</label>
                        <input
                          type="text"
                          value={img.caption}
                          onChange={(e) => handleUpdateCaption(img.id, e.target.value)}
                          placeholder="Ex: Painel do odômetro, carga amarrada..."
                          className="w-full bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: NOTES & COMMENTS */}
          {currentStep === 3 && (
            <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
              <div className="border-b border-slate-900 pb-3">
                <h2 className="font-mono italic font-bold text-lg text-slate-900">Etapa 4: Observações / Anotações Adicionais</h2>
                <p className="text-xs text-slate-500 mt-1">O motorista ou fiscal pode relatar anormalidades de rota, atrasos, quebras de equipamento ou comunicados de frotas nesta caixa de texto adicional.</p>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-bold text-slate-800 uppercase tracking-wider pl-1">Anotações Adicionais</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                  placeholder="Relate aqui desvios, cansaços, trechos de rota bloqueados..."
                  rows={6}
                  className="w-full bg-slate-50 border border-slate-350 rounded-sm p-3.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:bg-white focus:border-slate-850"
                  maxLength={500}
                />
                
                <div className="flex justify-between items-center px-1 text-[10px] text-slate-400 font-bold select-none">
                  <span>Recomendamos clareza no preenchimento de frotas.</span>
                  <span className={`${notes.length >= 480 ? 'text-rose-500' : 'text-slate-500'}`}>
                    {notes.length} / 500 caracteres
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: RESUMO / CHECK VALIDATIONS */}
          {currentStep === 4 && (
            <div className="flex flex-col gap-6 max-w-xl mx-auto w-full">
              <div className="border-b border-slate-900 pb-3">
                <h2 className="font-mono italic font-bold text-lg text-slate-900">Etapa 5: Resumo e Gerar Relatório</h2>
                <p className="text-xs text-slate-500 mt-1">Valide os canais preenchidos e feche o relatório gerando o PDF final de vistoria.</p>
              </div>

              {/* Validation Status Boxes */}
              <div className="flex flex-col gap-3">
                
                {/* 1. Driver info validation status */}
                <div className="border border-slate-900 rounded p-4 bg-slate-50 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Cabeçalho Operacional</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">{driverName} / {plate}</p>
                  </div>
                  <span className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-800">
                    <Check className="w-4 h-4" />
                  </span>
                </div>

                {/* 2. Checklist unanswered validation status */}
                <div className={`border rounded p-4 flex items-center justify-between ${
                  unansweredCount === 0 ? 'border-slate-900 bg-slate-50' : 'border-rose-300 bg-rose-50'
                }`}>
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Controle de Segurança (SGI)</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {unansweredCount === 0 
                        ? 'Todas as 38 perguntas foram devidamente atendidas' 
                        : `Pendente de resposta: ${unansweredCount} itens do checklist`
                      }
                    </p>
                  </div>
                  {unansweredCount === 0 ? (
                    <span className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-800">
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      onClick={() => setCurrentStep(1)}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] uppercase font-bold"
                    >
                      Preencher
                    </button>
                  )}
                </div>

                {/* 3. Photos counts validation status */}
                <div className="border border-slate-900 bg-slate-50 rounded p-4 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900 uppercase">Mídia de Evidência</h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {images.length > 0 
                        ? `Registradas de forma unificada: ${images.length} ${images.length === 1 ? 'foto' : 'fotos'}` 
                        : 'Nenhuma foto carregada (opcional)'
                      }
                    </p>
                  </div>
                  {images.length > 0 ? (
                    <span className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-800">
                      <Check className="w-4 h-4" />
                    </span>
                  ) : (
                    <button
                      onClick={() => setCurrentStep(2)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-950 text-emerald-400 rounded text-[10px] uppercase font-extrabold cursor-pointer"
                    >
                      Adicionar
                    </button>
                  )}
                </div>

                {/* 4. Notes previews */}
                <div className="border border-slate-900 rounded p-4 bg-slate-50 flex flex-col gap-1">
                  <h4 className="text-xs font-extrabold text-slate-900 uppercase">Observações Complementares</h4>
                  <p className="text-[11px] text-slate-650 font-mono leading-normal italic mt-1 break-all">
                    "{notes || 'Nenhuma observação ou anotação relatada para esta viagem.'}"
                  </p>
                </div>

                {/* GENERATION TRIGGER */}
                <button
                  type="button"
                  onClick={handleGeneratePDFAndDistribute}
                  disabled={unansweredCount > 0}
                  className="mt-4 w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-350 disabled:text-slate-500 text-slate-900 rounded-md py-4 font-black uppercase text-xs tracking-wider transition-colors shadow-lg cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-5 h-5 shrink-0" />
                  Gerar Relatório PDF & Distribuir
                </button>

              </div>
            </div>
          )}

          {/* PREVIOUS AND BACK FOOTER BUTTONS */}
          <div className="mt-12 pt-6 border-t border-slate-200 flex items-center justify-between">
            <button
              onClick={handlePrevStep}
              disabled={currentStep === 0}
              className="px-4 py-2.5 border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold text-xs uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4" /> Voltar
            </button>

            {currentStep < 4 ? (
              <button
                onClick={handleNextStep}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md font-bold text-xs uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all shrink-0 shadow-md"
              >
                Avançar <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <span className="text-[10px] text-center font-bold text-slate-400 select-none uppercase tracking-wider">checklist finalizado</span>
            )}
          </div>

        </main>
      </div>

      {/* FOOTER METADATA STATUSBAR */}
      <footer className="bg-slate-900 text-slate-400 flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t-2 border-slate-900 text-[10px] sm:text-xs uppercase tracking-wider gap-3">
        <div className="font-semibold text-slate-400 select-none flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse shrink-0" />
          STATUS: Sincronizado com LocalStorage
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 select-none text-slate-300">
          <span>SIM - Atendido</span>
          <span>NÃO - Não Atendido</span>
          <span>NA - Não Aplicável</span>
        </div>
        
        <div className="font-mono text-slate-400 select-none">
          CÓD: PRO - PDR - 001 - ANEXO V
        </div>
      </footer>

      {/* --- FLOATING TOASTS NOTIFICATION --- */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-emerald-500 text-emerald-400 px-4 py-3 rounded shadow-2xl flex items-center gap-2 max-w-sm animate-fade-in font-sans">
          <span className="text-emerald-500">✓</span>
          <span className="text-xs font-semibold leading-relaxed">{toastMessage}</span>
        </div>
      )}

      {/* --- INTEGRATED CONFIGURATIONS MODAL --- */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />

      {/* --- INTEGRATED DISTRIBUTION / SHARER DIALOG --- */}
      {isDistributionOpen && generatedPdf && (
        <DistributionModal
          isOpen={isDistributionOpen}
          onClose={() => {
            setIsDistributionOpen(false);
            setGeneratedPdf(null);
          }}
          pdfDoc={generatedPdf}
          reportInfo={{
            driverName,
            plate,
            date: dateStr,
            farol,
            notes
          }}
          settings={settings}
        />
      )}

      {/* --- INTEGRATED DRIVER REGISTRY / VEHICLE BINDER MODAL --- */}
      {isDriverModalOpen && (
        <DriverRegistryModal
          isOpen={isDriverModalOpen}
          onClose={() => setIsDriverModalOpen(false)}
          drivers={drivers}
          onAddDriver={handleAddDriver}
          onDeleteDriver={handleDeleteDriver}
          onSelectDriver={handleSelectDriver}
          showAlert={showAlert}
        />
      )}

      {/* --- IMAGE ZOOM LIGHTBOX Overlay --- */}
      {zoomImage && (
        <div 
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md p-4 transition-all duration-200 animate-fade-in cursor-zoom-out"
          onClick={() => setZoomImage(null)}
        >
          <div className="relative max-w-full max-h-[85vh] flex flex-col items-center justify-center text-white">
            <button 
              type="button"
              className="absolute -top-12 right-0 p-2 text-white hover:text-red-500 bg-white/10 hover:bg-white/20 rounded-full transition-colors flex items-center justify-center z-50 cursor-pointer" 
              onClick={() => setZoomImage(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <img 
              src={zoomImage} 
              alt="Ampliação da Evidência" 
              className="max-w-full max-h-[75vh] object-contain rounded-md border border-white/10 shadow-2xl cursor-default" 
              onClick={(e) => e.stopPropagation()} 
            />
            <p className="text-[10px] font-mono text-slate-300 mt-4 text-center uppercase tracking-widest bg-black/60 px-3 py-1 rounded">
              Clique fora da foto, no X, ou aperte Esc para fechar
            </p>
          </div>
        </div>
      )}

      {/* --- CUSTOM ALERT DIALOG (IFrame Safe) --- */}
      {customAlert && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-900 shadow-2xl rounded-md max-w-md w-full overflow-hidden animate-fade-in">
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
              <h3 className="font-mono text-xs uppercase tracking-wider font-extrabold">{customAlert.title || 'Atenção'}</h3>
            </div>
            <div className="p-5">
              <p className="text-slate-700 text-xs font-semibold leading-relaxed whitespace-pre-line">{customAlert.message}</p>
            </div>
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setCustomAlert(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CUSTOM CONFIRM DIALOG (IFrame Safe) --- */}
      {customConfirm && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-900 shadow-2xl rounded-md max-w-md w-full overflow-hidden animate-fade-in">
            <div className="bg-rose-900 text-white px-4 py-3 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-rose-300 shrink-0" />
              <h3 className="font-mono text-xs uppercase tracking-wider font-extrabold">{customConfirm.title || 'Confirmação'}</h3>
            </div>
            <div className="p-5">
              <p className="text-slate-700 text-xs font-semibold leading-relaxed">{customConfirm.message}</p>
            </div>
            <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCustomConfirm(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  customConfirm.onConfirm();
                  setCustomConfirm(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
