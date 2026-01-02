import React, { useState } from 'react';
import { Player, Mission, MissionType, AttributeName } from '../types';
import { Plus, Check, X, Trash2, Repeat, AlertTriangle, Clock, Bell } from 'lucide-react';

interface TheGuildProps {
  player: Player;
  updatePlayer: (p: Player) => void;
  addLog: (msg: string, type: any) => void;
  onComplete: (mission: Mission) => void;
  onFail: (mission: Mission) => void;
}

export const TheGuild: React.FC<TheGuildProps> = ({ player, updatePlayer, addLog, onComplete, onFail }) => {
  const [activeTab, setActiveTab] = useState<MissionType>('PRIMARY');
  const [showAddForm, setShowAddForm] = useState(false);
  
  // New Mission Form State
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionAttr, setNewMissionAttr] = useState<AttributeName>('DIS');
  const [newMissionTime, setNewMissionTime] = useState('');

  const handleAddMission = async () => {
    if (!newMissionTitle) return;
    
    // Request notification permission if a time is set
    if (newMissionTime) {
      if (Notification.permission !== 'granted') {
        const permission = await Notification.requestPermission();
        if (permission !== 'granted') {
          // alert('Permissão de notificação negada. O lembrete não funcionará.');
        }
      }
    }

    const newMission: Mission = {
      id: Date.now().toString(),
      title: newMissionTitle,
      type: activeTab,
      attributeBonus: newMissionAttr,
      frequency: 'DAILY',
      completed: false,
      streak: 0,
      reminderTime: newMissionTime || undefined
    };

    const updatedMissions = [...player.missions, newMission];
    updatePlayer({ ...player, missions: updatedMissions });
    addLog(`Nova missão adicionada: ${newMissionTitle}`, 'INFO');
    
    // Reset Form
    setNewMissionTitle('');
    setNewMissionTime('');
    setShowAddForm(false);
  };

  const deleteMission = (id: string) => {
      updatePlayer({...player, missions: player.missions.filter(m => m.id !== id)});
  };

  const filteredMissions = player.missions.filter(m => m.type === activeTab);

  return (
    <div className="max-w-4xl mx-auto p-4 pb-24">
      <header className="mb-6 flex justify-between items-end">
        <div>
            <h2 className="text-2xl font-bold text-slate-100">Guilda de Missões</h2>
            <p className="text-slate-500 text-sm">Gerencie suas tarefas diárias.</p>
        </div>
        <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-full shadow-lg shadow-blue-900/50"
        >
            <Plus />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {(['PRIMARY', 'SECONDARY', 'PASSIVE', 'DEBUFF'] as MissionType[]).map((tab) => (
            <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded font-bold text-sm transition-all whitespace-nowrap ${
                    activeTab === tab 
                    ? 'bg-blue-900/40 text-blue-400 border border-blue-500/50' 
                    : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}
            >
                {tab === 'DEBUFF' ? 'PENALIDADES' : tab === 'PRIMARY' ? 'MISSÕES DE OURO' : tab === 'SECONDARY' ? 'PRATA' : 'HÁBITOS'}
            </button>
        ))}
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="mb-6 bg-slate-900 p-4 rounded border border-slate-700 animate-in slide-in-from-top-4">
            <h3 className="text-sm font-bold text-slate-300 mb-2">Nova {activeTab}</h3>
            <div className="flex flex-col gap-3">
                <input 
                    className="bg-slate-950 border border-slate-700 p-2 rounded text-white focus:border-blue-500 focus:outline-none"
                    placeholder="Título da Missão"
                    value={newMissionTitle}
                    onChange={(e) => setNewMissionTitle(e.target.value)}
                />
                <div className="flex gap-2">
                    <select 
                        className="bg-slate-950 border border-slate-700 p-2 rounded text-slate-300 flex-1 focus:border-blue-500 focus:outline-none"
                        value={newMissionAttr}
                        onChange={(e) => setNewMissionAttr(e.target.value as AttributeName)}
                    >
                        <option value="FOR">Força / Saúde</option>
                        <option value="INT">Inteligência</option>
                        <option value="DIS">Disciplina</option>
                        <option value="CAR">Carisma</option>
                        <option value="RES">Resiliência</option>
                    </select>
                    <div className="relative">
                        <input 
                            type="time"
                            className="bg-slate-950 border border-slate-700 p-2 rounded text-slate-300 focus:border-blue-500 focus:outline-none"
                            value={newMissionTime}
                            onChange={(e) => setNewMissionTime(e.target.value)}
                        />
                         <div className="absolute right-2 top-2 pointer-events-none text-slate-500">
                             <Clock size={16} />
                         </div>
                    </div>
                </div>
                <button 
                  onClick={handleAddMission} 
                  className="bg-green-600 hover:bg-green-500 transition-colors text-white py-2 rounded font-bold flex justify-center items-center gap-2"
                >
                  <Plus size={18} />
                  CONFIRMAR MISSÃO
                </button>
            </div>
        </div>
      )}

      {/* List */}
      <div className="space-y-3">
        {filteredMissions.length === 0 && (
            <div className="text-center py-10 text-slate-600">Nenhuma missão encontrada.</div>
        )}
        {filteredMissions.map(mission => (
            <div key={mission.id} className={`relative group p-4 rounded-lg border ${
                mission.completed 
                ? 'bg-slate-900/30 border-slate-800 opacity-50' 
                : 'bg-slate-900 border-slate-700 hover:border-blue-500/50'
            } transition-all flex justify-between items-center`}>
                
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-1.5 py-0.5 rounded border ${
                            mission.type === 'DEBUFF' ? 'border-red-900 text-red-500 bg-red-900/10' :
                            mission.type === 'PRIMARY' ? 'border-yellow-900 text-yellow-500 bg-yellow-900/10' :
                            'border-slate-700 text-slate-500'
                        }`}>
                            {mission.attributeBonus}
                        </span>
                        <h4 className={`font-bold ${mission.type === 'DEBUFF' ? 'text-red-400' : 'text-slate-200'}`}>
                            {mission.title}
                        </h4>
                    </div>
                    <div className="text-xs text-slate-500 flex gap-4 items-center">
                        <span>Streak: {mission.streak} dias</span>
                        {mission.type === 'PRIMARY' && <span className="text-yellow-600/80">Recompensa: 100 XP</span>}
                        {mission.reminderTime && (
                          <span className="flex items-center gap-1 text-blue-400 bg-blue-900/20 px-1.5 py-0.5 rounded border border-blue-900/30">
                            <Bell size={10} /> {mission.reminderTime}
                          </span>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {mission.type === 'DEBUFF' ? (
                        <button 
                            onClick={() => onComplete(mission)}
                            className="bg-red-900/20 hover:bg-red-900/40 text-red-500 border border-red-900 p-2 rounded"
                            title="Registrar Ocorrência"
                        >
                            <AlertTriangle size={18} />
                        </button>
                    ) : (
                        <>
                            {!mission.completed && (
                                <button 
                                    onClick={() => onFail(mission)}
                                    className="p-2 text-slate-600 hover:text-red-500 transition-colors"
                                    title="Falhar (Penalidade)"
                                >
                                    <X size={18} />
                                </button>
                            )}
                            <button 
                                onClick={() => onComplete(mission)}
                                disabled={mission.completed}
                                className={`p-2 rounded border ${
                                    mission.completed 
                                    ? 'bg-green-900/20 text-green-700 border-green-900' 
                                    : 'bg-blue-600 text-white border-blue-500 hover:bg-blue-500 shadow-[0_0_10px_rgba(37,99,235,0.4)]'
                                }`}
                            >
                                <Check size={18} />
                            </button>
                        </>
                    )}
                    <button onClick={() => deleteMission(mission.id)} className="ml-2 text-slate-700 hover:text-red-900">
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>
        ))}
      </div>
    </div>
  );
};