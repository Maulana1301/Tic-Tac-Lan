import { Player, BoardState } from '../types';

export const calculateWinner = (squares: BoardState): { winner: Player | 'Draw' | null; line: number[] | null } => {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], line: lines[i] };
    }
  }

  if (!squares.includes(null)) {
    return { winner: 'Draw', line: null };
  }

  return { winner: null, line: null };
};

export const encodeGameState = (board: BoardState, isXNext: boolean): string => {
  // Simple RLE-like or direct mapping encoding for URL
  // X=1, O=2, null=0. End with Turn (1 or 2)
  const boardStr = board.map(c => c === 'X' ? '1' : c === 'O' ? '2' : '0').join('');
  const turnStr = isXNext ? 'X' : 'O';
  return btoa(`${boardStr}-${turnStr}`);
};

export const decodeGameState = (hash: string): { board: BoardState, isXNext: boolean } | null => {
  try {
    const decoded = atob(hash);
    const [boardStr, turnStr] = decoded.split('-');
    
    if (boardStr.length !== 9) return null;
    
    const board: BoardState = boardStr.split('').map(c => {
      if (c === '1') return 'X';
      if (c === '2') return 'O';
      return null;
    });
    
    return {
      board,
      isXNext: turnStr === 'X'
    };
  } catch (e) {
    return null;
  }
};