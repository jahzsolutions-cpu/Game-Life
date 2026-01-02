import React, { useState, useEffect, useRef } from 'react';
import { Player, Rank, Mission, AttributeName } from './types';
import { INITIAL_PLAYER, RANK_THRESHOLDS, REWARDS } from './constants';
import { TheAltar } from './pages/TheAltar';
import { TheGuild } from './pages/TheGuild';
import { TheThrone } from './pages/TheThrone';
import { TheDaily } from './pages/TheDaily';
import { Layout, Users, Target, Shield, CheckSquare, Mic, MicOff, Activity } from 'lucide-react';
import { VoiceSystem } from './services/geminiLive';

export default function App() {
  const [player, setPlayer] = useState<Player>(() => {
    const saved = localStorage.getItem('SOLO_LEVELING_PLAYER');
    return saved ? JSON.parse(saved) : INITIAL_PLAYER;
  });

  const [currentPage, setCurrentPage] = useState<'THRONE' | 'GUILD' | 'ALTAR' | 'DAILY'>('DAILY');
  
  // Voice System State
  const voiceSystem = useRef<VoiceSystem>(new VoiceSystem());
  const [voiceStatus, setVoiceStatus] = useState('OFFLINE');
  const [audioLevel, setAudioLevel] = useState(0);
  const [isVoiceActive, setIsVoiceActive] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem('SOLO_LEVELING_PLAYER', JSON.stringify(player));
  }, [player]);

  // --- Core Logic Helpers (Available to Voice) ---

  const addLog = (message: string, type: any, xpChange?: number) => {
    const newLog = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      message,
      type,
      xpChange
    };
    setPlayer(prev => ({ ...prev, logs: [...prev.logs, newLog] }));
  };

  const handleCreateMission = async (title: string, type: string, attribute: string) => {
    const newMission: Mission = {
        id: Date.now().toString(),
        title: title,
        type: type as any,
        attributeBonus: attribute as any,
        frequency: 'DAILY',
        completed: false,
        streak: 0
    };
    
    setPlayer(prev => ({
        ...prev,
        missions: [...prev.missions, newMission]
    }));
    addLog(`Missão Criada pelo Sistema: ${title}`, 'INFO');
    return { result: 'Mission Created' };
  };

  const handleUpdateStatus = async (xpAmount: number, hpAmount: number, reason: string) => {
    setPlayer(prev => {
        let newXp = prev.xp + xpAmount;
        let newHp = Math.min(prev.maxHp, Math.max(0, prev.hp + hpAmount));
        
        // Level logic
        let currentLevel = prev.level;
        if (newXp >= currentLevel * 1000) { // Simplified level calc for example
             currentLevel++;
        }
        
        return {
            ...prev,
            xp: Math.max(0, newXp),
            hp: newHp,
            level: currentLevel
        };
    });
    addLog(`Ajuste do Sistema: ${reason}`, xpAmount > 0 ? 'SUCCESS' : 'WARNING', xpAmount);
    return { result: 'Status Updated' };
  };

  // --- Voice System Integration ---

  const toggleVoice = async () => {
    if (isVoiceActive) {
      await voiceSystem.current.disconnect();
      setIsVoiceActive(false);
    } else {
      // Build context string
      const context = `
      NOME: ${player.name}
      TITULO: ${player.title}
      RANK: ${player.rank}
      LEVEL: ${player.level}
      HP: ${player.hp}/${player.maxHp}
      XP: ${player.xp}
      ATRIBUTOS: FOR:${player.attributes.FOR} INT:${player.attributes.INT} DIS:${player.attributes.DIS} CAR:${player.attributes.CAR} RES:${player.attributes.RES}
      MISSÃO PRINCIPAL: ${player.mainQuest}
      MISSÕES DIÁRIAS: ${player.missions.map(m => `${m.title} [${m.completed ? 'FEITO' : 'PENDENTE'}]`).join(', ')}
      `;

      voiceSystem.current.onStatusChange = (s) => setVoiceStatus(s);
      voiceSystem.current.onAudioData = (l) => setAudioLevel(l);
      
      // Wire up tools
      voiceSystem.current.onToolCall = async (name, args) => {
        if (name === 'create_mission') {
            return await handleCreateMission(args.title, args.type, args.attribute);
        }
        if (name === 'update_player_status') {
            return await handleUpdateStatus(args.xpAmount, args.hpAmount, args.reason);
        }
        return { result: 'Unknown tool' };
      };

      await voiceSystem.current.connect(context);
      setIsVoiceActive(true);
    }
  };


  // --- Game Logic Handlers ---

  const handleMissionComplete = (mission: Mission) => {
    if (mission.completed) return; 

    const reward = REWARDS[mission.type];
    const isDebuff = mission.type === 'DEBUFF';

    let newXp = player.xp;
    let newHp = player.hp;
    let newAttrs = { ...player.attributes };
    let xpChange = 0;

    if (isDebuff) {
        xpChange = reward.xp; // Negative XP
        newXp += reward.xp; 
        newHp -= reward.hpLoss;
        if(mission.attributeBonus) newAttrs[mission.attributeBonus] = Math.max(0, newAttrs[mission.attributeBonus] - 1);
        addLog(`PENALIDADE: ${mission.title}. ${reward.xp} XP, -${reward.hpLoss} HP.`, 'FAILURE', xpChange);
    } else {
        xpChange = reward.xp;
        newXp += reward.xp;
        if(mission.attributeBonus) newAttrs[mission.attributeBonus] += 0.1; 
        addLog(`Missão Cumprida: ${mission.title}. +${reward.xp} XP.`, 'SUCCESS', xpChange);
    }

    // Check Level Up
    const currentLevel = Math.floor(newXp / 1000) + 1;
    if (currentLevel > player.level) {
        addLog(`LEVEL UP! Nível ${currentLevel} alcançado! +2 Pontos de Atributo.`, 'SYSTEM');
    }

    // Cap HP/XP
    if (newXp < 0) newXp = 0;
    newHp = Math.max(0, newHp);

    const updatedMissions = player.missions.map(m => 
        m.id === mission.id ? { ...m, completed: !isDebuff, streak: !isDebuff ? m.streak + 1 : 0 } : m
    );

    updatePlayer({
        ...player,
        xp: newXp,
        hp: newHp,
        level: currentLevel,
        attributePoints: currentLevel > player.level ? player.attributePoints + 2 : player.attributePoints,
        attributes: newAttrs,
        missions: updatedMissions
    });
  };

  const handleMissionFail = (mission: Mission) => {
    if (mission.type === 'DEBUFF') return; 

    const reward = REWARDS[mission.type];
    const xpLoss = (reward as any).xpLoss || 0;
    const newXp = Math.max(0, player.xp - xpLoss);
    const newHp = Math.max(0, player.hp - (reward as any).hpLoss || 0);
    
    addLog(`Falha na Missão: ${mission.title}. -${xpLoss} XP.`, 'FAILURE', -xpLoss);

    updatePlayer({
        ...player,
        xp: newXp,
        hp: newHp
    });
  };

  const updatePlayer = (newPlayer: Player) => {
    let newRank: Rank = 'F';
    const level = newPlayer.level;
    
    if (level >= 100) newRank = 'S';
    else if (level >= 91) newRank = 'A';
    else if (level >= 71) newRank = 'B';
    else if (level >= 46) newRank = 'C';
    else if (level >= 26) newRank = 'D';
    else if (level >= 11) newRank = 'E';

    setPlayer({ ...newPlayer, rank: newRank });
  };

  // Reminder System
  const lastCheckedMinute = useRef<string>('');
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const currentTime = `${hours}:${minutes}`;

      if (currentTime === lastCheckedMinute.current) return;
      lastCheckedMinute.current = currentTime;

      player.missions.forEach(mission => {
        if (mission.reminderTime === currentTime && !mission.completed) {
          if (Notification.permission === 'granted') {
            try {
              new Notification("SISTEMA: Missão Pendente", {
                body: `Hora de cumprir: ${mission.title}`,
                icon: '/favicon.ico', 
                tag: mission.id 
              });
            } catch (e) { console.error(e); }
          }
        }
      });
    };
    const interval = setInterval(checkReminders, 5000);
    return () => clearInterval(interval);
  }, [player.missions]);

  if (!player.name) {
    return <TheAltar player={player} onSave={updatePlayer} isInitialSetup={true} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans relative overflow-hidden">
      
      {/* Content Area */}
      <main className="pt-6 pb-28">
        {currentPage === 'THRONE' && <TheThrone player={player} />}
        {currentPage === 'DAILY' && <TheDaily player={player} onComplete={handleMissionComplete} />}
        {currentPage === 'GUILD' && <TheGuild player={player} updatePlayer={updatePlayer} addLog={addLog} onComplete={handleMissionComplete} onFail={handleMissionFail} />}
        {currentPage === 'ALTAR' && <TheAltar player={player} onSave={updatePlayer} isInitialSetup={false} />}
      </main>

      {/* Voice Assistant Floating UI */}
      <div className="fixed bottom-24 right-4 z-50 flex flex-col items-end gap-2">
         {isVoiceActive && (
             <div className="bg-slate-900/90 border border-blue-500/30 p-3 rounded-xl backdrop-blur-md shadow-2xl animate-in slide-in-from-right max-w-[200px]">
                 <div className="flex items-center gap-2 mb-1">
                     <Activity size={14} className="text-blue-400" />
                     <span className="text-[10px] font-mono text-blue-300 uppercase">{voiceStatus}</span>
                 </div>
                 {/* Visualizer Bar */}
                 <div className="h-1 bg-slate-800 rounded overflow-hidden w-full">
                     <div 
                        className="h-full bg-blue-500 transition-all duration-75"
                        style={{ width: `${Math.min(100, audioLevel * 200)}%` }} 
                     />
                 </div>
             </div>
         )}
         
         <button
            onClick={toggleVoice}
            className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 border-2 ${
                isVoiceActive 
                ? 'bg-blue-600 border-blue-400 shadow-[0_0_20px_rgba(37,99,235,0.6)] animate-pulse' 
                : 'bg-slate-800 border-slate-600 text-slate-400 hover:bg-slate-700'
            }`}
         >
             {isVoiceActive ? <Mic className="text-white" /> : <MicOff />}
         </button>
      </div>

      {/* Navigation Dock */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900/90 backdrop-blur border border-slate-700 rounded-full px-6 py-3 flex gap-6 shadow-2xl z-40">
        <button 
            onClick={() => setCurrentPage('THRONE')}
            className={`flex flex-col items-center gap-1 transition-colors ${currentPage === 'THRONE' ? 'text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
        >
            <Shield size={22} />
            <span className="text-[9px] font-bold uppercase">Status</span>
        </button>
        <button 
             onClick={() => setCurrentPage('DAILY')}
             className={`flex flex-col items-center gap-1 transition-colors ${currentPage === 'DAILY' ? 'text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
        >
            <CheckSquare size={22} />
            <span className="text-[9px] font-bold uppercase">Diário</span>
        </button>
        <button 
             onClick={() => setCurrentPage('GUILD')}
             className={`flex flex-col items-center gap-1 transition-colors ${currentPage === 'GUILD' ? 'text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
        >
            <Target size={22} />
            <span className="text-[9px] font-bold uppercase">Guilda</span>
        </button>
        <button 
             onClick={() => setCurrentPage('ALTAR')}
             className={`flex flex-col items-center gap-1 transition-colors ${currentPage === 'ALTAR' ? 'text-blue-400' : 'text-slate-600 hover:text-slate-400'}`}
        >
            <Users size={22} />
            <span className="text-[9px] font-bold uppercase">Perfil</span>
        </button>
      </nav>

    </div>
  );
}