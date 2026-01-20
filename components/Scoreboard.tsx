import React from 'react';
import { ScoreState, Player } from '../types';

interface ScoreboardProps {
  scores: ScoreState;
  playerNames: { X: string; O: string };
  currentPlayer: Player;
  isOnline: boolean;
}

const Scoreboard: React.FC<ScoreboardProps> = ({ scores, playerNames, currentPlayer, isOnline }) => {
  return (
    <div className="flex w-full justify-between items-center bg-slate-900/80 backdrop-blur rounded-xl p-3 border border-slate-700 shadow-lg">
      <div className={`flex flex-col items-center flex-1 transition-all ${currentPlayer === 'X' ? 'scale-110 opacity-100' : 'opacity-60 scale-100'}`}>
        <span className="text-xs text-blue-300 font-display mb-1 truncate max-w-[80px] sm:max-w-none">{playerNames.X}</span>
        <div className="text-2xl font-bold text-blue-400 neon-text-blue">{scores.X}</div>
      </div>
      
      <div className="flex flex-col items-center px-4 border-x border-slate-800">
        <span className="text-[10px] text-slate-500 font-display uppercase">Draws</span>
        <div className="text-xl font-bold text-slate-400">{scores.Draws}</div>
      </div>
      
      <div className={`flex flex-col items-center flex-1 transition-all ${currentPlayer === 'O' ? 'scale-110 opacity-100' : 'opacity-60 scale-100'}`}>
        <span className="text-xs text-pink-300 font-display mb-1 truncate max-w-[80px] sm:max-w-none">{playerNames.O}</span>
        <div className="text-2xl font-bold text-pink-400 neon-text-pink">{scores.O}</div>
      </div>
    </div>
  );
};

export default Scoreboard;