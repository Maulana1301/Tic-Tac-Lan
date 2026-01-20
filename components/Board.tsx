import React from 'react';
import Square from './Square';
import { BoardState } from '../types';

interface BoardProps {
  squares: BoardState;
  onClick: (i: number) => void;
  winningLine: number[] | null;
  disabled: boolean;
  isResetting: boolean;
}

const Board: React.FC<BoardProps> = ({ squares, onClick, winningLine, disabled, isResetting }) => {
  return (
    <div className="grid grid-cols-3 gap-3 p-4 bg-slate-800/30 rounded-2xl neon-box backdrop-blur-sm transition-all duration-500">
      {squares.map((square, i) => (
        <Square
          key={i}
          value={square}
          onClick={() => onClick(i)}
          isWinningSquare={winningLine?.includes(i) ?? false}
          disabled={disabled}
          isResetting={isResetting}
        />
      ))}
    </div>
  );
};

export default Board;