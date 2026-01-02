export type AttributeName = 'FOR' | 'INT' | 'DIS' | 'CAR' | 'RES';

export interface Attributes {
  FOR: number; // Força/Saúde
  INT: number; // Inteligência
  DIS: number; // Disciplina
  CAR: number; // Carisma
  RES: number; // Resiliência
}

export type Rank = 'F' | 'E' | 'D' | 'C' | 'B' | 'A' | 'S';

export type MissionType = 'PRIMARY' | 'SECONDARY' | 'PASSIVE' | 'DEBUFF';

export interface Mission {
  id: string;
  title: string;
  type: MissionType;
  attributeBonus?: AttributeName;
  frequency: 'DAILY' | 'WEEKLY' | 'ONCE';
  completed: boolean;
  streak: number;
  reminderTime?: string; // Format "HH:mm"
}

export interface Player {
  name: string;
  title: string;
  mainQuest: string; // Objetivo de 3 meses
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  attributes: Attributes;
  attributePoints: number; // Pontos livres para distribuir
  missions: Mission[];
  logs: LogEntry[];
  rank: Rank;
  lastLogin: string; // ISO Date
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'FAILURE' | 'WARNING' | 'SYSTEM';
  xpChange?: number;
}

export interface ChartData {
  subject: string;
  A: number;
  fullMark: number;
}