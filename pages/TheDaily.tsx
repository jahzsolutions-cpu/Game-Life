import React from 'react';
import { Player, Mission, MissionType } from '../types';
import { CheckCircle2, Circle, Trophy, Flame } from 'lucide-react';

interface TheDailyProps {
  player: Player;
  onComplete: (mission: Mission) => void;
}

export const TheDaily: React.FC<TheDailyProps> = ({ player, onComplete }) => {
  // Filter only daily tasks that are positive (exclude Debuffs)
  const dailyMissions = player.missions.filter(m => m.type !== 'DEBUFF');
  
  const total = dailyMissions.length;
  const completed = dailyMissions.filter(m => m.completed).length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

  const renderSection = (title: string, type: MissionType, colorClass: string) => {
    const missions = dailyMissions.filter(m => m.type === type);
    if (missions.length === 0) return null;

    return (
      <div className="mb-6 animate-in fade-in slide-in-from-bottom-4">
        <h3 className={`text-xs font-bold font-mono uppercase tracking-widest mb-3 ${colorClass}`}>
          {title}
        </h3>
        <div className="space-y-2">
          {missions.map(mission => (
            <button
              key={mission.id}
              onClick={() => onComplete(mission)}
              disabled={mission.completed}
              className={`w-full text-left p-4 rounded-xl border transition-all duration-300 group ${
                mission.completed
                  ? 'bg-slate-900/40 border-slate-800 opacity-60'
                  : 'bg-slate-900 border-slate-700 hover:border-blue-500 hover:bg-slate-800 hover:shadow-[0_0_15px_rgba(59,130,246,0.15)]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`transition-colors duration-300 ${
                  mission.completed ? 'text-green-500' : 'text-slate-600 group-hover:text-blue-400'
                }`}>
                  {mission.completed ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                </div>
                
                <div className="flex-1">
                  <div className={`font-bold text-lg ${mission.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>
                    {mission.title}
                  </div>
                  <div className="flex gap-3 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1">
                      <Flame size={12} className={mission.completed ? 'text-slate-600' : 'text-orange-500'} /> 
                      Streak: {mission.streak}
                    </span>
                    {mission.attributeBonus && (
                      <span className="uppercase border border-slate-800 px-1 rounded text-[10px]">
                        {mission.attributeBonus}
                      </span>
                    )}
                  </div>
                </div>

                {mission.reminderTime && (
                    <div className="text-xs font-mono text-slate-500 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                        {mission.reminderTime}
                    </div>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto p-4 pb-28">
      {/* Header & Progress */}
      <div className="mb-8 text-center space-y-4">
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center justify-center gap-2">
           O Grind Diário
        </h1>
        
        <div className="relative h-4 bg-slate-900 rounded-full overflow-hidden border border-slate-800 max-w-md mx-auto">
          <div 
            className="absolute top-0 left-0 h-full bg-blue-600 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(37,99,235,0.6)]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-xs font-mono text-blue-400">
            PROGRESSO DIÁRIO: {progress}%
        </p>
      </div>

      {total === 0 && (
          <div className="text-center text-slate-500 py-10 border border-dashed border-slate-800 rounded-xl">
              <p>Nenhuma missão ativa para hoje.</p>
              <p className="text-xs mt-2">Vá até a Guilda para aceitar novas missões.</p>
          </div>
      )}

      {renderSection('Missões Primárias (Gold)', 'PRIMARY', 'text-yellow-500')}
      {renderSection('Missões Secundárias (Silver)', 'SECONDARY', 'text-slate-400')}
      {renderSection('Hábitos (Passive)', 'PASSIVE', 'text-emerald-500')}

    </div>
  );
};