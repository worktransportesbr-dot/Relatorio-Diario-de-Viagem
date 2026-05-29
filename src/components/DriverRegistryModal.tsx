import React, { useState } from 'react';
import { X, Trash2, Plus, UserCheck, Search, Car } from 'lucide-react';
import { Driver } from '../types';

interface DriverRegistryModalProps {
  isOpen: boolean;
  onClose: () => void;
  drivers: Driver[];
  onAddDriver: (driver: Omit<Driver, 'id'>) => void;
  onDeleteDriver: (id: string) => void;
  onSelectDriver: (driver: Driver) => void;
  showAlert: (message: string, title?: string) => void;
}

export default function DriverRegistryModal({
  isOpen,
  onClose,
  drivers,
  onAddDriver,
  onDeleteDriver,
  onSelectDriver,
  showAlert,
}: DriverRegistryModalProps) {
  const [name, setName] = useState('');
  const [plateCavalo, setPlateCavalo] = useState('');
  const [plateReboque1, setPlateReboque1] = useState('');
  const [plateReboque2, setPlateReboque2] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  if (!isOpen) return null;

  // Plate formatter helper
  const formatPlate = (val: string) => {
    let raw = val.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (raw.length > 3) {
      raw = raw.slice(0, 3) + '-' + raw.slice(3, 7);
    }
    return raw.slice(0, 8);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showAlert('Por favor, informe o Nome Geral do Condutor!');
      return;
    }
    if (!plateCavalo.trim() || plateCavalo.length < 8) {
      showAlert('Por favor, informe uma placa de Cavalo válida no formato AAA-0000 ou AAA-0A00!');
      return;
    }

    onAddDriver({
      name: name.trim(),
      plateCavalo: plateCavalo.trim(),
      plateReboque1: plateReboque1.trim() || undefined,
      plateReboque2: plateReboque2.trim() || undefined,
    });

    // Reset inputs
    setName('');
    setPlateCavalo('');
    setPlateReboque1('');
    setPlateReboque2('');
  };

  // Filter based on search query
  const filteredDrivers = drivers.filter(d => 
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.plateCavalo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-text">
      <div className="bg-white border-2 border-slate-900 shadow-2xl rounded-none max-w-2xl w-full flex flex-col max-h-[90vh] overflow-hidden animate-fade-in">
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-900 shrink-0">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-emerald-400 shrink-0" />
            <h3 className="font-mono text-xs uppercase tracking-widest font-extrabold">Cadastro e Vínculo de Motoristas</h3>
          </div>
          <button 
            type="button" 
            onClick={onClose}
            className="p-1 hover:bg-slate-800 rounded text-slate-450 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Panel */}
        <div className="p-6 overflow-y-auto flex flex-col gap-6">
          
          {/* Section 1: Register New Driver Form */}
          <form onSubmit={handleAdd} className="border border-slate-900 bg-slate-50 p-4 rounded-sm flex flex-col gap-4">
            <h4 className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-550 border-b border-slate-200 pb-1.5 flex items-center gap-1.5 mb-1">
              <Plus className="w-4.5 h-4.5 text-emerald-600" /> Cadastrar Novo Motorista
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome do motorista"
                  className="bg-white border border-slate-350 rounded px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-slate-850"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Placa do Cavalo *</label>
                <input
                  type="text"
                  required
                  value={plateCavalo}
                  onChange={(e) => setPlateCavalo(formatPlate(e.target.value))}
                  placeholder="Ex: AAA-0000"
                  className="bg-white border border-slate-350 rounded px-3 py-2 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-slate-850"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Placa do Reboque 1 (Opcional)</label>
                <input
                  type="text"
                  value={plateReboque1}
                  onChange={(e) => setPlateReboque1(formatPlate(e.target.value))}
                  placeholder="Ex: BBB-1111"
                  className="bg-white border border-slate-350 rounded px-3 py-2 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-slate-850"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-bold text-slate-800 uppercase tracking-tight">Placa do Reboque 2 (Opcional)</label>
                <input
                  type="text"
                  value={plateReboque2}
                  onChange={(e) => setPlateReboque2(formatPlate(e.target.value))}
                  placeholder="Ex: CCC-2222"
                  className="bg-white border border-slate-350 rounded px-3 py-2 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:border-slate-850"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-slate-900 hover:bg-slate-850 text-emerald-400 font-bold text-[10px] uppercase tracking-wider py-2.5 rounded transition-colors cursor-pointer"
            >
              Confirmar Cadastro e Adicionar à Lista
            </button>
          </form>

          {/* Section 2: Registered Drivers List & Selection */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <h4 className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-550 flex items-center gap-1.5">
                <UserCheck className="w-4.5 h-4.5 text-slate-800" /> Motoristas Disponíveis ({drivers.length})
              </h4>
              
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </span>
                <input
                  type="text"
                  placeholder="Buscar motorista ou placa..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1 bg-slate-50 border border-slate-300 rounded text-xs focus:outline-none focus:border-slate-800"
                />
              </div>
            </div>

            {filteredDrivers.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs italic border border-dashed border-slate-300 bg-slate-25/40">
                Nenhum motorista cadastrado na lista para os filtros atuais.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                {filteredDrivers.map((driver) => (
                  <div 
                    key={driver.id} 
                    className="border border-slate-250 hover:border-slate-900 bg-white p-3.5 rounded-sm flex flex-col justify-between gap-3 group transition-all"
                  >
                    <div>
                      <h5 className="font-extrabold text-xs text-slate-900 italic transform transition-transform group-hover:translate-x-1">{driver.name}</h5>
                      <div className="flex flex-col gap-1 mt-2 text-[10px] font-mono font-bold text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block px-1.5 py-0.5 bg-slate-100 text-slate-800 rounded text-[9px] uppercase tracking-wide">Cavalo:</span>
                          <strong className="text-slate-850 text-xs">{driver.plateCavalo}</strong>
                        </span>
                        {driver.plateReboque1 && (
                          <span className="flex items-center gap-1.5 text-slate-400 shrink-0">
                            <span className="inline-block px-1.5 py-0.5 bg-slate-50 text-slate-600 rounded text-[9px]">Reboque 1:</span>
                            <strong className="text-slate-700 text-[11px]">{driver.plateReboque1}</strong>
                          </span>
                        )}
                        {driver.plateReboque2 && (
                          <span className="flex items-center gap-1.5 text-slate-400 shrink-0">
                            <span className="inline-block px-1.5 py-0.5 bg-slate-50 text-slate-600 rounded text-[9px]">Reboque 2:</span>
                            <strong className="text-slate-700 text-[11px]">{driver.plateReboque2}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 shrink-0 border-t border-slate-100 pt-2 bg-slate-25/20 justify-end">
                      <button
                        type="button"
                        onClick={() => onDeleteDriver(driver.id)}
                        className="p-1 px-2.5 hover:p-1 hover:px-2.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded text-[9px] uppercase font-bold tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
                        title="Deletar Motorista"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" /> Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectDriver(driver)}
                        className="py-1 px-3 bg-emerald-500 hover:bg-emerald-600 text-slate-900 text-[9px] font-extrabold uppercase tracking-widest rounded flex items-center gap-1 transition-transform group-active:scale-95 cursor-pointer shadow-xs"
                      >
                        Vincular
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Footer info banner */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 shrink-0 text-[10px] text-slate-500 italic">
          * Os motoristas cadastrados ficam gravados no seu navegador de forma segura para uso imediato em relatórios futuros.
        </div>

      </div>
    </div>
  );
}
