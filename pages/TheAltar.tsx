import React, { useState } from 'react';
import { Player, AttributeName } from '../types';
import { User, Shield, Book, Activity, Users, Zap, Save } from 'lucide-react';

interface TheAltarProps {
  player: Player;
  onSave: (player: Player) => void;
  isInitialSetup: boolean;
}

export const TheAltar: React.FC<TheAltarProps> = ({ player, onSave, isInitialSetup }) => {
  const [formData, setFormData] = useState<Player>(player);
  const [tempPoints, setTempPoints] = useState(player.attributePoints);

  const handleAttrChange = (attr: AttributeName, delta: number) => {
    const currentVal = formData.attributes[attr];
    
    // Cannot reduce below initial 10 during gameplay unless specific penalty (simplified here)
    if (delta < 0 && currentVal <= 10 && isInitialSetup) return; 
    
    // Spending points
    if (delta > 0) {
      if (tempPoints > 0) {
        setFormData({
          ...formData,
          attributes: { ...formData.attributes, [attr]: currentVal + 1 }
        });
        setTempPoints(p => p - 1);
      }
    } else {
        // Refunding points (only if we added them in this session or setup)
       if (currentVal > 10 || !isInitialSetup) {
           // Logic simplification: In edit mode, assuming we are distributing `attributePoints`.
           // Real RPGs might be stricter.
            setFormData({
                ...formData,
                attributes: { ...formData.attributes, [attr]: currentVal - 1 }
            });
            setTempPoints(p => p + 1);
       }
    }
  };

  const AttrRow = ({ label, attr, icon: Icon, desc }: { label: string, attr: AttributeName, icon: any, desc: string }) => (
    <div className="flex items-center justify-between p-3 bg-slate-900/50 border border-slate-800 rounded-lg mb-2">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-slate-800 rounded text-blue-400"><Icon size={18} /></div>
        <div>
          <div className="font-bold text-slate-200">{label} <span className="text-blue-500 font-mono ml-2">{formData.attributes[attr]}</span></div>
          <div className="text-xs text-slate-500">{desc}</div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button 
            onClick={() => handleAttrChange(attr, -1)}
            className="w-8 h-8 flex items-center justify-center rounded bg-slate-800 hover:bg-slate-700 text-red-400 font-bold"
        >-</button>
        <button 
            onClick={() => handleAttrChange(attr, 1)}
            disabled={tempPoints === 0}
            className={`w-8 h-8 flex items-center justify-center rounded font-bold ${tempPoints > 0 ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-800 text-slate-600'}`}
        >+</button>
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6 pb-20">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tighter text-blue-500 uppercase glow-text">
          {isInitialSetup ? 'Despertar' : 'Status do Jogador'}
        </h1>
        <p className="text-slate-400">Configure sua existência no Sistema.</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-mono text-blue-400 uppercase">Nome do Jogador</label>
          <input 
            type="text" 
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="w-full bg-slate-900 border border-slate-700 p-3 rounded text-white focus:border-blue-500 focus:outline-none"
            placeholder="Seu Nome"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-mono text-blue-400 uppercase">Classe / Título Atual</label>
          <input 
            type="text" 
            value={formData.title}
            onChange={(e) => setFormData({...formData, title: e.target.value})}
            className="w-full bg-slate-900 border border-slate-700 p-3 rounded text-white focus:border-blue-500 focus:outline-none"
            placeholder="Ex: Dev Fullstack, Atleta, Estudante..."
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-mono text-yellow-500 uppercase">A Grande Quest (Objetivo Trimestral)</label>
          <textarea 
            value={formData.mainQuest}
            onChange={(e) => setFormData({...formData, mainQuest: e.target.value})}
            className="w-full bg-slate-900 border border-yellow-900/30 p-3 rounded text-yellow-100 focus:border-yellow-500 focus:outline-none"
            placeholder="Qual é seu objetivo principal para os próximos 3 meses?"
            rows={3}
          />
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-mono text-blue-400 uppercase">Atributos</h3>
          <span className="text-xs bg-blue-900/30 text-blue-300 px-2 py-1 rounded border border-blue-900">
            Pontos Disponíveis: {tempPoints}
          </span>
        </div>

        <AttrRow label="FOR" attr="FOR" icon={Activity} desc="Saúde, Exercício, Nutrição" />
        <AttrRow label="INT" attr="INT" icon={Book} desc="Estudos, Leitura, Conhecimento" />
        <AttrRow label="DIS" attr="DIS" icon={Shield} desc="Foco, Disciplina, Rotina" />
        <AttrRow label="CAR" attr="CAR" icon={Users} desc="Social, Família, Networking" />
        <AttrRow label="RES" attr="RES" icon={Zap} desc="Estresse, Controle de Vícios" />
      </div>

      <button 
        onClick={() => onSave({...formData, attributePoints: tempPoints})}
        className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded shadow-[0_0_20px_rgba(37,99,235,0.3)] transition-all flex items-center justify-center gap-2 uppercase tracking-widest"
      >
        <Save size={20} />
        {isInitialSetup ? 'Iniciar Sistema' : 'Salvar Alterações'}
      </button>
    </div>
  );
};