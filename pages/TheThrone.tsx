import React from 'react';
import { Player, Rank } from '../types';
import { AttrRadar, DailyXpBar } from '../components/Charts';
import { Trophy, Cpu, TrendingUp } from 'lucide-react';

interface TheThroneProps {
  player: Player;
}

export const TheThrone: React.FC<TheThroneProps> = ({ player }) => {
  const getRankColor = (r: Rank) => {
    switch (r) {
        case 'S': return 'text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]';
        case 'A': return 'text-purple-400';
        case 'B': return 'text-blue-400';
        default: return 'text-slate-400';
    }
  };

  const hpPercent = (player.hp / player.maxHp) * 100;
  const xpPercent = ((player.xp % 1000) / 1000) * 100;

  // Process Logs for Chart Data (Last 7 Days)
  const getDailyXpData = () => {
      const days = [];
      for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          days.push({
              date: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
              obj: d,
              xp: 0
          });
      }

      player.logs.forEach(log => {
          const logDate = new Date(log.timestamp);
          const dayEntry = days.find(d => 
              d.obj.getDate() === logDate.getDate() && 
              d.obj.getMonth() === logDate.getMonth()
          );

          if (dayEntry) {
              // Use explicit xpChange if available, otherwise try to parse (fallback)
              if (log.xpChange !== undefined) {
                  dayEntry.xp += log.xpChange;
              } else if (log.message) {
                  const match = log.message.match(/([+-]?\d+)\s*XP/);
                  if (match) {
                      dayEntry.xp += parseInt(match[1]);
                  }
              }
          }
      });
      return days;
  };

  const chartData = getDailyXpData();

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6 pb-24">
      
      {/* Header Card */}
      <div className="bg-slate-900/80 border border-slate-700 p-6 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
            <Cpu size={200} />
        </div>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
            <div>
                <div className="flex items-baseline gap-3">
                    <h1 className="text-4xl font-black text-white tracking-tighter uppercase">{player.name || 'JOGADOR'}</h1>
                    <span className="text-blue-500 font-mono text-sm border border-blue-900 bg-blue-900/20 px-2 py-1 rounded">
                        {player.title}
                    </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                    <span className={`text-5xl font-black ${getRankColor(player.rank)}`}>
                        RANK {player.rank}
                    </span>
                    <div className="flex flex-col ml-4">
                        <span className="text-slate-400 text-xs uppercase tracking-widest">Nível Atual</span>
                        <span className="text-2xl font-mono text-white leading-none">{player.level}</span>
                    </div>
                </div>
            </div>

            <div className="w-full md:w-1/2 space-y-4">
                {/* HP Bar */}
                <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-400">
                        <span>HP</span>
                        <span className={player.hp < 30 ? 'text-red-500 animate-pulse' : 'text-slate-300'}>{player.hp}/{player.maxHp}</span>
                    </div>
                    <div className="h-4 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div 
                            className={`h-full transition-all duration-500 ${player.hp < 30 ? 'bg-red-600 danger-glow' : 'bg-green-600'}`} 
                            style={{ width: `${hpPercent}%` }}
                        />
                    </div>
                </div>

                 {/* XP Bar */}
                 <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-400">
                        <span>XP</span>
                        <span className="text-purple-400">{Math.floor(player.xp % 1000)} / 1000</span>
                    </div>
                    <div className="h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div 
                            className="h-full bg-purple-600 transition-all duration-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" 
                            style={{ width: `${xpPercent}%` }}
                        />
                    </div>
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column: Charts */}
        <div className="space-y-6">
            {/* Daily XP Bar Chart */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <div className="flex items-center gap-2 mb-4">
                    <TrendingUp size={16} className="text-purple-500" />
                    <h3 className="text-slate-400 text-xs font-mono uppercase">Histórico de XP (7 Dias)</h3>
                </div>
                <DailyXpBar data={chartData} />
            </div>

            {/* Radar Chart */}
            <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                <h3 className="text-slate-400 text-xs font-mono uppercase mb-4">Pentágono de Status</h3>
                <AttrRadar attributes={player.attributes} />
            </div>
        </div>

        {/* Logs */}
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl min-h-[400px] flex flex-col">
            <h3 className="text-slate-400 text-xs font-mono uppercase mb-4 flex justify-between items-center">
                <span>Log do Sistema</span>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"/>
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 font-mono text-xs pr-2">
                {player.logs.slice().reverse().map(log => (
                    <div key={log.id} className="mb-2 border-l-2 border-slate-800 pl-2 py-1">
                        <span className="text-slate-600 block text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        <span className={`${
                            log.type === 'SUCCESS' ? 'text-green-400' : 
                            log.type === 'FAILURE' ? 'text-red-400' : 
                            log.type === 'SYSTEM' ? 'text-blue-400' : 'text-slate-300'
                        }`}>
                            {log.message}
                        </span>
                    </div>
                ))}
            </div>
        </div>
      </div>

      {/* Main Quest */}
      <div className="bg-gradient-to-r from-yellow-900/20 to-slate-900 border border-yellow-900/30 p-6 rounded-xl flex items-center gap-4">
        <div className="p-3 bg-yellow-900/20 rounded-full text-yellow-500 border border-yellow-900/50">
            <Trophy size={24} />
        </div>
        <div>
            <h4 className="text-yellow-500 font-bold uppercase text-sm tracking-widest">A Grande Quest</h4>
            <p className="text-yellow-100/80 font-serif italic text-lg">"{player.mainQuest || 'Defina seu objetivo no Altar...'}"</p>
        </div>
      </div>

    </div>
  );
};