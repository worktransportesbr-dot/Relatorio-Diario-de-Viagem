import React, { useState, useEffect } from 'react';
import { Settings, X, Upload, Trash2, Plus, Edit2, Check, RefreshCw, Image, Mail, Cloud } from 'lucide-react';
import { EmailContact, SettingsConfig } from '../types';
import { initAuth, googleSignIn, logout } from '../lib/firebase';
import { listDriveFolders } from '../lib/googleDrive';
import { User } from 'firebase/auth';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SettingsConfig;
  onSaveSettings: (newSettings: SettingsConfig) => void;
}

export default function SettingsModal({ isOpen, onClose, settings, onSaveSettings }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'logo' | 'emails' | 'drive'>('logo');
  const [logoPreview, setLogoPreview] = useState<string | null>(settings.companyLogo);
  
  // Email template list state
  const [contacts, setContacts] = useState<EmailContact[]>(settings.emailContacts);
  const [newContactName, setNewContactName] = useState('');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Google Drive state
  const [driveConnected, setDriveConnected] = useState(settings.driveConnected);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [folderName, setFolderName] = useState(settings.driveFolderName || 'Relatórios de Viagem');
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // Init auth observer
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setDriveConnected(true);
        setGoogleToken(token);
        
        // Propagate connection
        onSaveSettings({
          ...settings,
          driveConnected: true,
        });
      },
      () => {
        setGoogleUser(null);
        setDriveConnected(false);
        setGoogleToken(null);
        
        onSaveSettings({
          ...settings,
          driveConnected: false,
        });
      }
    );
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  // Handle logo upload
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setLogoPreview(result);
      onSaveSettings({
        ...settings,
        companyLogo: result,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    onSaveSettings({
      ...settings,
      companyLogo: null,
    });
  };

  // Email contact crud
  const handleAddContact = () => {
    if (!newContactName.trim() || !newContactEmail.trim()) return;
    
    // Simple email validation
    if (!newContactEmail.includes('@')) {
      alert('Por favor, insira um e-mail válido.');
      return;
    }

    const newContact: EmailContact = {
      id: Date.now().toString(),
      name: newContactName.trim(),
      email: newContactEmail.trim().toLowerCase(),
    };

    const updated = [...contacts, newContact];
    setContacts(updated);
    onSaveSettings({
      ...settings,
      emailContacts: updated,
    });

    setNewContactName('');
    setNewContactEmail('');
  };

  const handleStartEdit = (contact: EmailContact) => {
    setEditingId(contact.id);
    setNewContactName(contact.name);
    setNewContactEmail(contact.email);
  };

  const handleSaveEdit = () => {
    if (!newContactName.trim() || !newContactEmail.trim()) return;

    if (!newContactEmail.includes('@')) {
      alert('Por favor, insira um e-mail válido.');
      return;
    }

    const updated = contacts.map((c) =>
      c.id === editingId
        ? { ...c, name: newContactName.trim(), email: newContactEmail.trim().toLowerCase() }
        : c
    );

    setContacts(updated);
    onSaveSettings({
      ...settings,
      emailContacts: updated,
    });

    setEditingId(null);
    setNewContactName('');
    setNewContactEmail('');
  };

  const handleDeleteContact = (id: string) => {
    const updated = contacts.filter((c) => c.id !== id);
    setContacts(updated);
    onSaveSettings({
      ...settings,
      emailContacts: updated,
    });
  };

  // Google OAuth logic
  const handleConnectDrive = async () => {
    setIsLoadingAuth(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setDriveConnected(true);
        setGoogleToken(result.accessToken);
        onSaveSettings({
          ...settings,
          driveConnected: true,
        });
      }
    } catch (e) {
      console.error('Failed Workspace connecting', e);
      alert('Ocorreu um erro ao conectar a conta Google. Tente novamente.');
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const handleDisconnectDrive = async () => {
    if (window.confirm('Deseja realmente desconectar a conta Google?')) {
      setIsLoadingAuth(true);
      try {
        await logout();
        setGoogleUser(null);
        setDriveConnected(false);
        setGoogleToken(null);
        onSaveSettings({
          ...settings,
          driveConnected: false,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoadingAuth(false);
      }
    }
  };

  const handleSaveFolderName = () => {
    onSaveSettings({
      ...settings,
      driveFolderName: folderName,
    });
    alert('Pasta padrão salva com sucesso!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-2xl bg-white rounded-lg shadow-xl border border-slate-900 overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-500 animate-spin-slow" />
            <h2 className="font-bold tracking-tight text-md">Configurações do Sistema</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded transition-colors text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex bg-slate-100 border-b border-border">
          <button
            type="button"
            onClick={() => setActiveTab('logo')}
            className={`flex-1 py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-center border-r border-border transition-colors flex flex-row items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'logo'
                ? 'bg-white text-slate-900 border-b-2 border-b-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Image className={`w-3.5 h-3.5 ${activeTab === 'logo' ? 'text-emerald-600' : 'text-slate-400'}`} />
            <span>Logo<span className="hidden sm:inline">marca</span></span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('emails')}
            className={`flex-1 py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-center border-r border-border transition-colors flex flex-row items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'emails'
                ? 'bg-white text-slate-900 border-b-2 border-b-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Mail className={`w-3.5 h-3.5 ${activeTab === 'emails' ? 'text-indigo-600' : 'text-slate-400'}`} />
            <span>E-mails</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('drive')}
            className={`flex-1 py-3 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-center transition-colors flex flex-row items-center justify-center gap-1.5 cursor-pointer ${
              activeTab === 'drive'
                ? 'bg-white text-slate-900 border-b-2 border-b-slate-900'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Cloud className={`w-3.5 h-3.5 ${activeTab === 'drive' ? 'text-cyan-600' : 'text-slate-400'}`} />
            <span>Drive</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 min-h-[300px]">
          
          {/* TAB 1: LOGOMARCA */}
          {activeTab === 'logo' && (
            <div className="flex flex-col gap-5">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm mb-1">Upload da Logomarca</h3>
                <p className="text-xs text-slate-500">
                  Esta imagem será exibida no canto superior esquerdo do cabeçalho do PDF oficial do checklist. Formatos suportados: PNG, JPG, SVG.
                </p>
              </div>

              <div className="flex flex-col sm:grid sm:grid-cols-[1fr_180px] gap-4 sm:gap-6 items-center bg-slate-50 p-4 rounded-md border border-dashed border-slate-300">
                <div className="flex flex-col gap-3 w-full">
                  <label className="flex items-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer font-bold uppercase text-[10px] tracking-wider justify-center transition-colors">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    Selecionar Imagem
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {logoPreview && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="flex items-center gap-2 px-4 py-2 border border-rose-500 text-rose-500 hover:bg-rose-50 rounded justify-center font-bold uppercase text-[10px] tracking-wider transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remover Logo
                    </button>
                  )}
                </div>

                <div className="flex flex-col items-center justify-center border border-slate-200 bg-white rounded w-32 h-32 sm:w-full sm:h-auto sm:aspect-square p-2.5 overflow-hidden shadow-xs mx-auto">
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo da Empresa" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="text-center p-3 text-slate-300 select-none">
                      <div className="text-3xl mb-1">🏢</div>
                      <p className="text-[10px] font-bold uppercase tracking-wider">Sem Logo</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EMAIL MANAGEMENT */}
          {activeTab === 'emails' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm mb-1">Contatos de Distribuição</h3>
                <p className="text-xs text-slate-500">
                  Cadastre os gestores, analistas de monitoramento ou frotistas que deverão receber o relatório após a conclusão de cada viagem.
                </p>
              </div>

              {/* Form Contact ADD/EDIT */}
              <div className="bg-slate-50 p-4 rounded border border-border flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 flex flex-col gap-1.5 w-full">
                  <label className="text-[10px] font-bold text-slate-800 uppercase">Nome do Destinatário</label>
                  <input
                    type="text"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    placeholder="Ex: Gestor de Frota SP"
                    className="w-full bg-white border border-border rounded px-3 py-2 text-xs font-semibold focus:outline-none focus:border-slate-800"
                  />
                </div>
                <div className="flex-1 flex flex-col gap-1.5 w-full">
                  <label className="text-[10px] font-bold text-slate-800 uppercase">Endereço de E-mail</label>
                  <input
                    type="email"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    placeholder="Ex: frotas@empresa.com.br"
                    className="w-full bg-white border border-border rounded px-3 py-2 text-xs font-semibold focus:outline-none focus:border-slate-800"
                  />
                </div>
                <button
                  type="button"
                  onClick={editingId ? handleSaveEdit : handleAddContact}
                  className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-900 rounded font-bold uppercase text-[10px] tracking-wider shrink-0 shadow-xs flex items-center gap-1.5 w-full sm:w-auto justify-center"
                >
                  {editingId ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Salvar
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" /> Adicionar
                    </>
                  )}
                </button>
              </div>

              {/* Emails List */}
              <div className="flex flex-col border border-border rounded overflow-hidden">
                <div className="bg-slate-100 p-2 text-[10px] font-bold uppercase text-slate-800 tracking-wider border-b border-border pl-4">
                  Lista de Contatos Cadastrados
                </div>

                {contacts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-semibold italic">
                    Nenhum e-mail de contato cadastrado ainda. Use o formulário acima para adicionar.
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {contacts.map((contact) => (
                      <div key={contact.id} className="flex items-center justify-between p-3.5 hover:bg-slate-50 transition-colors pl-4">
                        <div>
                          <p className="text-xs font-bold text-slate-800">{contact.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono">{contact.email}</p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleStartEdit(contact)}
                            className="p-1.5 hover:bg-slate-100 rounded text-slate-600 transition-colors"
                            title="Editar destino"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteContact(contact.id)}
                            className="p-1.5 hover:bg-rose-50 rounded text-rose-500 transition-colors"
                            title="Deletar destino"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: GOOGLE DRIVE CONNECTION */}
          {activeTab === 'drive' && (
            <div className="flex flex-col gap-6">
              <div>
                <h3 className="font-semibold text-slate-800 text-sm mb-1">Distribuição via Google Drive</h3>
                <p className="text-xs text-slate-500">
                  Após assinar digitalmente e gerar o PDF, armazene seus relatórios numa pasta unificada na sua nuvem corporativa do Google Drive.
                </p>
              </div>

              {/* Status Box */}
              <div className="border border-slate-200 rounded p-4 bg-slate-50 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-500">Status de Conexão</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`inline-block w-2.5 h-2.5 rounded-full ${driveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                    <span className="text-xs font-bold text-slate-800">
                      {driveConnected ? `Conectado como: ${googleUser?.email || 'Usuário Google'}` : 'Desconectado'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLoadingAuth}
                  onClick={driveConnected ? handleDisconnectDrive : handleConnectDrive}
                  className={`px-4 py-2.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer text-center w-full sm:w-auto ${
                    driveConnected
                      ? 'border border-rose-500 text-rose-500 hover:bg-rose-50'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {isLoadingAuth ? 'Aguarde...' : driveConnected ? 'Desconectar' : 'Conectar Conta Google'}
                </button>
              </div>

              {/* Folder Configuration */}
              {driveConnected && (
                <div className="border border-slate-200 rounded p-4 bg-white flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-800 uppercase">Nome da Pasta no Drive</label>
                    <p className="text-[11px] text-slate-500">
                      O sistema criará automaticamente uma pasta com este nome na raiz do seu Drive para arquivar os PDF's de viagem gerados.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2 mt-2">
                      <input
                        type="text"
                        value={folderName}
                        onChange={(e) => setFolderName(e.target.value)}
                        placeholder="Ex: Relatórios Diários de Viagem"
                        className="flex-1 bg-white border border-slate-200 rounded px-3 py-2 text-xs font-semibold focus:outline-none focus:border-slate-800"
                      />
                      <button
                        type="button"
                        onClick={handleSaveFolderName}
                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold uppercase text-[10px] tracking-wider transition-colors cursor-pointer text-center"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 p-4 border-t border-border flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold text-xs uppercase tracking-wider transition-colors shadow-xs cursor-pointer"
          >
            Confirmar e Fechar
          </button>
        </div>

      </div>
    </div>
  );
}
