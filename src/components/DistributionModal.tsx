import React, { useState, useEffect } from 'react';
import { X, Mail, Cloud, Download, Check, AlertTriangle, Plus, Trash2, Send, Loader2 } from 'lucide-react';
import { EmailContact, SettingsConfig, ResponseType, FarolStatus } from '../types';
import { getAccessToken, googleSignIn } from '../lib/firebase';
import { sendEmailWithPdf } from '../lib/gmailService';
import { findOrCreateFolder, uploadPdfToDrive } from '../lib/googleDrive';
import { jsPDF } from 'jspdf';

interface DistributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdfDoc: jsPDF;
  reportInfo: {
    driverName: string;
    plate: string;
    date: string;
    farol: FarolStatus;
    notes: string;
  };
  settings: SettingsConfig;
}

export default function DistributionModal({
  isOpen,
  onClose,
  pdfDoc,
  reportInfo,
  settings,
}: DistributionModalProps) {
  // Option checkboxes
  const [optionEmail, setOptionEmail] = useState(false);
  const [optionDrive, setOptionDrive] = useState(false);
  const [optionDownload, setOptionDownload] = useState(true);

  // Email state
  const [selectedEmails, setSelectedEmails] = useState<string[]>(
    settings.emailContacts.map((c) => c.email)
  );
  const [adHocEmail, setAdHocEmail] = useState('');
  const [adHocEmails, setAdHocEmails] = useState<string[]>([]);

  // Drive state
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successLogs, setSuccessLogs] = useState<string[]>([]);

  // Filename generator
  const getOutputFilename = () => {
    const cleanPlate = (reportInfo.plate || 'veiculo').replace(/[^a-zA-Z0-9]/g, '');
    const cleanDate = (reportInfo.date || 'data').replace(/[^a-zA-Z0-9-]/g, '_');
    return `Relatorio_Viagem_${cleanPlate}_${cleanDate}.pdf`;
  };

  useEffect(() => {
    // Refresh access token if available
    setAccessToken(getAccessToken());
  }, [isOpen]);

  if (!isOpen) return null;

  // Toggle checklist email
  const handleToggleEmail = (email: string) => {
    if (selectedEmails.includes(email)) {
      setSelectedEmails(selectedEmails.filter((e) => e !== email));
    } else {
      setSelectedEmails([...selectedEmails, email]);
    }
  };

  const handleAddAdHocEmail = () => {
    const email = adHocEmail.trim().toLowerCase();
    if (!email) return;
    if (!email.includes('@')) {
      alert('Endereço de e-mail inválido');
      return;
    }
    if (selectedEmails.includes(email) || adHocEmails.includes(email)) {
      alert('E-mail já adicionado');
      return;
    }
    setAdHocEmails([...adHocEmails, email]);
    setSelectedEmails([...selectedEmails, email]);
    setAdHocEmail('');
  };

  const handleRemoveAdHocEmail = (email: string) => {
    setAdHocEmails(adHocEmails.filter((e) => e !== email));
    setSelectedEmails(selectedEmails.filter((e) => e !== email));
  };

  // Connect Google account flow inside Modal if needed
  const handleConnectGoogle = async () => {
    setIsConnectingDrive(true);
    setErrorMessage(null);
    try {
      const authObj = await googleSignIn();
      if (authObj) {
        setAccessToken(authObj.accessToken);
        setSuccessLogs((prev) => [...prev, 'Conta Google conectada com sucesso!']);
      }
    } catch (e) {
      console.error(e);
      setErrorMessage('Ocorreu uma falha ao conectar sua conta do Google Workspace.');
    } finally {
      setIsConnectingDrive(false);
    }
  };

  // Perform distribution execution
  const handleConfirmDistribution = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    setSuccessLogs([]);
    
    const filename = getOutputFilename();
    const pdfBlob: Blob = pdfDoc.output('blob');

    try {
      // 1. Save to Google Drive
      if (optionDrive) {
        let currentToken = accessToken || getAccessToken();
        if (!currentToken) {
          throw new Error('Você precisa conectar a sua conta do Google Drive primeiro.');
        }

        setSuccessLogs((prev) => [...prev, 'Buscando ou criando pasta no Google Drive...']);
        const folder = await findOrCreateFolder(currentToken, settings.driveFolderName || 'Relatórios de Viagem');
        
        setSuccessLogs((prev) => [...prev, `Salvando arquivo "${filename}" no Drive...`]);
        const uploadResult = await uploadPdfToDrive(currentToken, pdfBlob, filename, folder.id);
        
        setSuccessLogs((prev) => [...prev, `✓ Relatório salvo com sucesso na pasta "${folder.name}"!`]);
      }

      // 2. Send via GMail
      if (optionEmail) {
        const recipients = selectedEmails;
        if (recipients.length === 0) {
          throw new Error('Nenhum e-mail de destino selecionado para o envio.');
        }

        let currentToken = accessToken || getAccessToken();
        if (!currentToken) {
          throw new Error('Para enviar e-mails diretamente pela sua conta, seu login do Google precisa estar ativo.');
        }

        setSuccessLogs((prev) => [...prev, `Preparando e-mail para ${recipients.length} destinatário(s)...`]);
        
        const mailSubject = `SGI: Relatório Diário de Viagem - Condutor: ${reportInfo.driverName || 'N/A'} - Placa: ${reportInfo.plate || 'N/A'}`;
        const mailBody = `Olá,

Segue anexo o Relatório Diário de Viagem (Checklist de Monitoramento) devidamente preenchido e assinado digitalmente.

Dados Resumidos:
- Condutor: ${reportInfo.driverName || 'Não Informado'}
- Placa: ${reportInfo.plate || 'Não Informada'}
- Data registrada: ${reportInfo.date || 'Não Informada'}
- Farol de Segurança: ${reportInfo.farol}

Anotações Adicionais:
"${reportInfo.notes || 'Sem anotações adicionais.'}"

Este e-mail foi gerado automaticamente pelo aplicativo "Relatório Diário de Viagem".
Acesse em anexo o arquivo PDF com o checklist detalhado e evidências fotográficas.`;

        await sendEmailWithPdf(currentToken, recipients, mailSubject, mailBody, pdfBlob, filename);
        setSuccessLogs((prev) => [...prev, '✓ E-mail enviado com sucesso com o PDF em anexo!']);
      }

      // 3. Local Download
      if (optionDownload) {
        setSuccessLogs((prev) => [...prev, 'Iniciando download do PDF...']);
        pdfDoc.save(filename);
        setSuccessLogs((prev) => [...prev, '✓ Download do PDF concluído!']);
      }

      // Show success popup and close modal or auto transition
      alert('Ações de distribuição executadas com sucesso!');
      onClose();
    } catch (error: any) {
      console.error(error);
      setErrorMessage(error?.message || 'Ocorreu um erro no processamento das ações de distribuição.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-lg bg-white rounded-lg shadow-xl border border-slate-900 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-emerald-500" />
            <h2 className="font-bold tracking-tight text-md">Distribuição do Relatório</h2>
          </div>
          <button onClick={onClose} disabled={isProcessing} className="p-1 hover:bg-white/10 rounded text-white disabled:opacity-30">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          <div className="p-3 bg-slate-50 rounded border border-border text-center">
            <p className="text-[10px] font-bold uppercase text-slate-500">Relatório Pronto</p>
            <p className="text-xs font-bold text-slate-800 break-all mt-0.5">{getOutputFilename()}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-slate-800 tracking-wider mb-3">O que deseja fazer com o relatório?</h3>
            
            <div className="flex flex-col gap-2.5">
              {/* Option 1: Download */}
              <label className="flex items-center justify-between p-3 border border-border rounded cursor-pointer hover:bg-slate-50 select-none">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={optionDownload}
                    onChange={(e) => setOptionDownload(e.target.checked)}
                    className="w-4 h-4 text-emerald-500 focus:ring-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-slate-900" />
                      Apenas baixar / imprimir PDF
                    </p>
                    <p className="text-[10px] text-slate-500">Salva o arquivo localmente no seu smartphone.</p>
                  </div>
                </div>
              </label>

              {/* Option 2: Upload to GDrive */}
              <label className="flex items-center justify-between p-3 border border-border rounded cursor-pointer hover:bg-slate-50 select-none">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={optionDrive}
                    onChange={(e) => setOptionDrive(e.target.checked)}
                    className="w-4 h-4 text-emerald-500 focus:ring-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Cloud className="w-4 h-4 text-slate-900" />
                      Salvar no Google Drive
                    </p>
                    <p className="text-[10px] text-slate-500">Arquiva o PDF na sua pasta padrão do Google Drive.</p>
                  </div>
                </div>
              </label>

              {/* Option 3: Send via GMail */}
              <label className="flex items-center justify-between p-3 border border-border rounded cursor-pointer hover:bg-slate-50 select-none">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={optionEmail}
                    onChange={(e) => setOptionEmail(e.target.checked)}
                    className="w-4 h-4 text-emerald-500 focus:ring-0"
                  />
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Mail className="w-4 h-4 text-slate-900" />
                      Enviar por E-mail
                    </p>
                    <p className="text-[10px] text-slate-500">Distribui o arquivo com e-mails corporativos em anexo.</p>
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* EXTRA SECTIONS BASED ON CHECKS */}
          
          {/* Email Setup list */}
          {optionEmail && (
            <div className="p-4 border border-border rounded bg-slate-50 flex flex-col gap-3">
              <h4 className="text-[10px] font-bold text-slate-800 uppercase tracking-wider">Destinatários Selecionados</h4>
              
              {settings.emailContacts.length === 0 && adHocEmails.length === 0 ? (
                <p className="text-xs italic text-slate-500">Nenhum e-mail cadastrado ou adicionado. Adicione abaixo:</p>
              ) : (
                <div className="flex flex-col gap-1.5 max-h-[120px] overflow-y-auto border border-border bg-white rounded p-1">
                  {settings.emailContacts.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 px-2 py-1 text-xs font-semibold cursor-pointer select-none hover:bg-slate-50 rounded">
                      <input
                        type="checkbox"
                        checked={selectedEmails.includes(c.email)}
                        onChange={() => handleToggleEmail(c.email)}
                        className="w-3.5 h-3.5 text-emerald-500 rounded"
                      />
                      <span>{c.name} ({c.email})</span>
                    </label>
                  ))}
                  
                  {adHocEmails.map((email) => {
                    const isChecked = selectedEmails.includes(email);
                    return (
                      <label key={email} className="flex items-center justify-between px-2 py-1 bg-emerald-50 rounded text-xs select-none hover:bg-emerald-100/80 cursor-pointer">
                        <div className="flex items-center gap-2 font-semibold text-slate-800">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleEmail(email)}
                            className="w-3.5 h-3.5 text-emerald-500 rounded focus:ring-0"
                          />
                          <span>{email}</span>
                        </div>
                        <button type="button" onClick={(e) => { e.stopPropagation(); handleRemoveAdHocEmail(email); }} className="text-rose-500 hover:text-rose-700 p-0.5">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* Add temporary ad-hoc email */}
              <div className="flex gap-2">
                <input
                  type="email"
                  value={adHocEmail}
                  onChange={(e) => setAdHocEmail(e.target.value)}
                  placeholder="frotista-extra@empresa.com"
                  className="flex-1 bg-white border border-border rounded px-2.5 py-1.5 text-xs font-semibold focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddAdHocEmail}
                  className="px-3 py-1.5 bg-slate-900 text-white font-bold rounded text-[10px] uppercase flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </button>
              </div>
            </div>
          )}

          {/* Drive/Email auth prompt inside modal if checked but not set */}
          {(optionDrive || optionEmail) && !accessToken && (
            <div className="p-4 border border-rose-200 bg-rose-50 rounded flex flex-col gap-2.5">
              <div className="flex gap-2 items-start text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold">Google Workspace Desconectado</p>
                  <p className="text-[11px] leading-relaxed">Sua conta do Google precisa estar conectada para podermos enviar e-mails ou salvar arquivos em seu nome de forma segura.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleConnectGoogle}
                disabled={isConnectingDrive}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white rounded py-2 text-[10px] font-bold uppercase tracking-wider disabled:opacity-50 hover:cursor-pointer transition-colors"
              >
                {isConnectingDrive ? 'Conectando...' : 'Autorizar Acesso Google'}
              </button>
            </div>
          )}

          {/* Operational logs */}
          {isProcessing && (
            <div className="border border-border rounded p-4 bg-slate-900 text-slate-300 font-mono text-[10px] flex flex-col gap-1 max-h-[120px] overflow-y-auto shadow-inner">
              <div className="flex items-center gap-2 mb-1.5 text-emerald-400 font-bold">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Processando canais de distribuição...</span>
              </div>
              {successLogs.map((log, idx) => (
                <p key={idx}>{log}</p>
              ))}
            </div>
          )}

          {errorMessage && (
            <div className="border border-rose-200 bg-rose-50 text-rose-800 p-3 rounded text-xs flex gap-2 items-start font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="bg-slate-50 p-4 border-t border-border flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 hover:bg-slate-200 rounded text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors"
          >
            Voltar
          </button>
          
          <button
            type="button"
            onClick={handleConfirmDistribution}
            disabled={isProcessing || ((optionDrive || optionEmail) && !accessToken) || (!optionEmail && !optionDrive && !optionDownload)}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-300 text-slate-900 disabled:text-slate-500 rounded font-extrabold text-xs uppercase tracking-wider transition-colors shadow-xs"
          >
            {isProcessing ? 'Sincronizando...' : 'Confirmar e Enviar'}
          </button>
        </div>

      </div>
    </div>
  );
}
