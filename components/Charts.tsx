import React from 'react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell, ReferenceLine } from 'recharts';
import { Attributes } from '../types';

interface AttrRadarProps {
  attributes: Attributes;
}

export const AttrRadar: React.FC<AttrRadarProps> = ({ attributes }) => {
  const data = [
    { subject: 'FOR', A: attributes.FOR, fullMark: 100 },
    { subject: 'INT', A: attributes.INT, fullMark: 100 },
    { subject: 'DIS', A: attributes.DIS, fullMark: 100 },
    { subject: 'CAR', A: attributes.CAR, fullMark: 100 },
    { subject: 'RES', A: attributes.RES, fullMark: 100 },
  ];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="#1e293b" />
          <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 'bold' }} />
          <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
          <Radar
            name="Atributos"
            dataKey="A"
            stroke="#3b82f6"
            strokeWidth={2}
            fill="#3b82f6"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};

interface DailyXpBarProps {
  data: { date: string; xp: number }[];
}

export const DailyXpBar: React.FC<DailyXpBarProps> = ({ data }) => {
  return (
    <div className="w-full h-40">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis 
            dataKey="date" 
            stroke="#64748b" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="#64748b" 
            fontSize={10} 
            tickLine={false}
            axisLine={false}
          />
          <Tooltip 
            cursor={{ fill: '#1e293b', opacity: 0.4 }}
            contentStyle={{ backgroundColor: '#020617', borderColor: '#334155', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)' }}
            itemStyle={{ color: '#e2e8f0', fontSize: '12px', fontFamily: 'monospace' }}
            formatter={(value: number) => [`${value > 0 ? '+' : ''}${value} XP`, 'Variação']}
            labelStyle={{ color: '#94a3b8', marginBottom: '0.25rem' }}
          />
          <ReferenceLine y={0} stroke="#475569" strokeDasharray="3 3" />
          <Bar dataKey="xp" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.xp >= 0 ? '#a855f7' : '#ef4444'} 
                stroke={entry.xp >= 0 ? '#9333ea' : '#b91c1c'}
                strokeWidth={1}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

interface XpLineProps {
  history: { date: string; xp: number }[];
}

export const XpLine: React.FC<XpLineProps> = ({ history }) => {
    const data = history.length > 0 ? history : [
        { date: 'D-5', xp: 0 },
        { date: 'D-4', xp: 100 },
        { date: 'D-3', xp: 250 },
        { date: 'D-2', xp: 280 },
        { date: 'D-1', xp: 400 },
        { date: 'Hoje', xp: 450 },
    ];

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
          <XAxis dataKey="date" stroke="#475569" fontSize={10} />
          <YAxis stroke="#475569" fontSize={10} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#3b82f6' }}
            itemStyle={{ color: '#e2e8f0' }}
          />
          <Line type="monotone" dataKey="xp" stroke="#a855f7" strokeWidth={2} dot={{fill: '#a855f7'}} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};