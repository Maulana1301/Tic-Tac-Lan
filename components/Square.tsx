import React from 'react';
import { Player } from '../types';

interface SquareProps {
  value: Player;
  onClick: () => void;
  isWinningSquare: boolean;
  disabled: boolean;
  isResetting: boolean;
}

const Square: React.FC<SquareProps> = ({ value, onClick, isWinningSquare, disabled, isResetting }) => {
  return (
    <button
      className={`
        h-20 w-20 sm:h-24 sm:w-24 md:h-28 md:w-28 
        border-2 border-slate-700 rounded-xl
        flex items-center justify-center text-4xl sm:text-5xl font-bold
        transition-all duration-300 ease-in-out transform
        ${!value && !disabled ? 'hover:bg-slate-800 hover:border-slate-500 cursor-pointer hover:scale-105' : ''}
        ${isWinningSquare ? 'bg-indigo-900/50 border-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.5)] scale-110 z-10' : 'bg-slate-900/50'}
        ${disabled && !isWinningSquare ? 'cursor-default' : ''}
        ${isResetting ? 'scale-50 opacity-0 rotate-180' : ''} 
      `}
      onClick={onClick}
      disabled={disabled || isResetting}
    >
      <span className={`
        transform transition-all duration-300 
        ${value && !isResetting ? 'scale-100 opacity-100' : 'scale-0 opacity-0 rotate-[-180deg]'}
        ${value === 'X' ? 'text-blue-400 neon-text-blue' : 'text-pink-400 neon-text-pink'}
      `}>
        {value}
      </span>
    </button>
  );
};

export default Square;