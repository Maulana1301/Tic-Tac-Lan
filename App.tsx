import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameMode, BoardState, Player, Difficulty, ScoreState, ChatMessage } from './types';
import { calculateWinner, encodeGameState, decodeGameState } from './utils/gameLogic';
import { getGeminiMove } from './services/geminiService';
import { playClickSound, playWinSound, playDrawSound, playNotificationSound, playConnectSound } from './services/audioService';
import { triggerWinConfetti } from './services/confettiService';
import Board from './components/Board';
import Scoreboard from './components/Scoreboard';
import Chat from './components/Chat';
import { Peer, DataConnection } from 'peerjs';

// Icons
const RefreshIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" /><path d="M3 21v-5h5" /></svg>
);

const ShareIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
);

const RobotIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>
);

const UsersIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
);

const WifiIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
);

const SoundIcon = ({ muted }: { muted: boolean }) => (
    muted ? 
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg> :
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
);

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);

const App: React.FC = () => {
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState<boolean>(true);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.AI);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.HARD);
  const [aiThinking, setAiThinking] = useState<boolean>(false);
  const [commentary, setCommentary] = useState<string>("Selamat datang! Pilih kotak untuk memulai.");
  const [winnerInfo, setWinnerInfo] = useState<{ winner: Player | 'Draw' | null; line: number[] | null }>({ winner: null, line: null });
  const [copyFeedback, setCopyFeedback] = useState<string>("");
  const [isResetting, setIsResetting] = useState<boolean>(false);
  
  // New Features States
  const [scores, setScores] = useState<ScoreState>({ X: 0, O: 0, Draws: 0 });
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [playerNames, setPlayerNames] = useState<{ X: string; O: string }>({ X: 'Player X', O: 'Player O' });
  const [editingName, setEditingName] = useState<'X' | 'O' | null>(null);

  // Online Mode States
  const [myPeerId, setMyPeerId] = useState<string>("");
  const [remotePeerIdInput, setRemotePeerIdInput] = useState<string>("");
  const [connectionStatus, setConnectionStatus] = useState<'IDLE' | 'WAITING_FOR_ID' | 'CONNECTING' | 'CONNECTED'>('IDLE');
  const [onlineRole, setOnlineRole] = useState<'HOST' | 'JOINER' | null>(null);
  
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);

  // Load scores from local storage
  useEffect(() => {
    const savedScores = localStorage.getItem('tictactoe_scores');
    if (savedScores) {
        setScores(JSON.parse(savedScores));
    }
  }, []);

  // Save scores to local storage
  useEffect(() => {
    localStorage.setItem('tictactoe_scores', JSON.stringify(scores));
  }, [scores]);

  // Handle names for AI mode
  useEffect(() => {
    if (gameMode === GameMode.AI) {
        setPlayerNames(prev => ({ ...prev, O: 'Gemini AI' }));
    } else if (gameMode === GameMode.LOCAL) {
        // Keep or reset, maybe user wants to name P2
    }
  }, [gameMode]);

  // Check for hash on load for async multiplayer
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      const decoded = decodeGameState(hash);
      if (decoded) {
        setBoard(decoded.board);
        setIsXNext(decoded.isXNext);
        setGameMode(GameMode.REMOTE_ASYNC);
        setCommentary("Game dimuat dari tautan. Giliran " + (decoded.isXNext ? 'X' : 'O'));
        const winInfo = calculateWinner(decoded.board);
        setWinnerInfo(winInfo);
      }
    }
  }, []);

  // Cleanup Peer on mode change
  useEffect(() => {
    if (gameMode !== GameMode.ONLINE) {
      if (peerRef.current) {
        peerRef.current.destroy();
        peerRef.current = null;
      }
      setConnectionStatus('IDLE');
      setOnlineRole(null);
      setMyPeerId("");
      setChatMessages([]);
    }
  }, [gameMode]);

  const addChatMessage = (sender: string, text: string, isSystem = false) => {
      setChatMessages(prev => [...prev, {
          id: Date.now().toString() + Math.random(),
          sender,
          text,
          isSystem,
          timestamp: Date.now()
      }]);
      if (!isSystem && sender !== 'Me' && !isMuted) {
          playNotificationSound();
      }
  };

  const handleSendMessage = (text: string) => {
      if (connRef.current && connectionStatus === 'CONNECTED') {
          connRef.current.send({ type: 'CHAT', text, sender: playerNames[onlineRole === 'HOST' ? 'X' : 'O'] });
          addChatMessage('Me', text);
      }
  };

  const initializePeer = (role: 'HOST' | 'JOINER') => {
    setConnectionStatus('WAITING_FOR_ID');
    setOnlineRole(role);
    
    const peer = new Peer();
    peerRef.current = peer;

    peer.on('open', (id) => {
      setMyPeerId(id);
      if (role === 'HOST') {
         setConnectionStatus('IDLE');
         setCommentary("Bagikan ID Room ini ke teman Anda.");
         // Host plays X
         setPlayerNames(prev => ({ ...prev, X: 'Anda (Host)', O: 'Menunggu...' }));
      } else {
         setConnectionStatus('IDLE');
         setCommentary("Masukkan ID Room teman Anda.");
         // Joiner plays O
         setPlayerNames(prev => ({ ...prev, X: 'Menunggu...', O: 'Anda (Join)' }));
      }
    });

    peer.on('connection', (conn) => {
      connRef.current = conn;
      setupConnection(conn);
    });

    peer.on('error', (err) => {
      console.error(err);
      setCommentary("Koneksi Error: " + err.type);
      setConnectionStatus('IDLE');
    });
  };

  const connectToPeer = () => {
    if (!peerRef.current || !remotePeerIdInput) return;
    setConnectionStatus('CONNECTING');
    setCommentary("Menghubungkan ke lawan...");
    
    const conn = peerRef.current.connect(remotePeerIdInput);
    connRef.current = conn;
    setupConnection(conn);
  };

  const setupConnection = (conn: DataConnection) => {
    conn.on('open', () => {
      setConnectionStatus('CONNECTED');
      setCommentary("Terhubung! Permainan dimulai.");
      if (!isMuted) playConnectSound();

      // Reset game
      performReset();

      // Exchange Names
      const myName = onlineRole === 'HOST' ? playerNames.X : playerNames.O;
      conn.send({ type: 'NAME_SYNC', name: myName });
      
      addChatMessage('System', 'Terhubung ke Ruang Game', true);
    });

    conn.on('data', (data: any) => {
      if (data.type === 'MOVE') {
        const { index, player } = data;
        handleRemoteMove(index, player);
      } else if (data.type === 'RESET') {
        performReset();
        setCommentary("Lawan mereset permainan.");
        if (!isMuted) playNotificationSound();
        addChatMessage('System', 'Lawan mereset papan', true);
      } else if (data.type === 'CHAT') {
          addChatMessage(data.sender, data.text);
      } else if (data.type === 'NAME_SYNC') {
          // If I am Host (X), remote is O. If I am Joiner (O), remote is X.
          setPlayerNames(prev => ({
              ...prev,
              [onlineRole === 'HOST' ? 'O' : 'X']: data.name
          }));
      }
    });

    conn.on('close', () => {
        setConnectionStatus('IDLE');
        setCommentary("Lawan terputus.");
        setOnlineRole(null);
        connRef.current = null;
        if (!isMuted) playDrawSound(); // sad sound
    });
  };

  const handleRemoteMove = (index: number, player: Player) => {
     if (!isMuted) playClickSound();
     setBoard(prev => {
         const newBoard = [...prev];
         newBoard[index] = player;
         
         const newWinnerInfo = calculateWinner(newBoard);
         setWinnerInfo(newWinnerInfo);
         
         if (newWinnerInfo.winner) {
             handleWin(newWinnerInfo.winner);
         } else {
             setCommentary("Giliran Anda!");
         }
         
         return newBoard;
     });
     setIsXNext(prev => !prev);
  };

  const handleWin = (winner: Player | 'Draw') => {
      if (winner === 'Draw') {
          setCommentary("Permainan berakhir Seri!");
          if (!isMuted) playDrawSound();
          setScores(prev => ({ ...prev, Draws: prev.Draws + 1 }));
      } else {
          setCommentary(`Pemenang: ${playerNames[winner as 'X' | 'O']}!`);
          if (!isMuted) playWinSound();
          triggerWinConfetti();
          setScores(prev => ({ ...prev, [winner as string]: prev[winner as keyof ScoreState] + 1 }));
      }
  };

  const performReset = () => {
    setIsResetting(true);
    // Wait for animation to finish before clearing data
    setTimeout(() => {
        setBoard(Array(9).fill(null));
        setIsXNext(true);
        setWinnerInfo({ winner: null, line: null });
        setAiThinking(false);
        setIsResetting(false);
    }, 300); // 300ms matches the CSS transition duration
  };

  const resetGame = () => {
    performReset();
    
    if (gameMode === GameMode.ONLINE) {
        setCommentary("Permainan direset. Giliran X.");
        if (connRef.current && connectionStatus === 'CONNECTED') {
            connRef.current.send({ type: 'RESET' });
            addChatMessage('System', 'Anda mereset papan', true);
        }
    } else {
        setCommentary("Permainan baru dimulai! Giliran X.");
    }
    window.history.pushState("", document.title, window.location.pathname + window.location.search);
  };

  const handleSquareClick = useCallback(async (i: number) => {
    if (board[i] || winnerInfo.winner || aiThinking || isResetting) return;

    // Online check
    if (gameMode === GameMode.ONLINE) {
        if (connectionStatus !== 'CONNECTED') return;
        if (onlineRole === 'HOST' && !isXNext) {
            setCommentary("Tunggu giliran lawan.");
            return;
        }
        if (onlineRole === 'JOINER' && isXNext) {
            setCommentary("Tunggu giliran lawan.");
            return;
        }
    }
    
    if (!isMuted) playClickSound();

    const newBoard = [...board];
    newBoard[i] = isXNext ? 'X' : 'O';
    setBoard(newBoard);
    
    const newWinnerInfo = calculateWinner(newBoard);
    setWinnerInfo(newWinnerInfo);

    if (newWinnerInfo.winner) {
        handleWin(newWinnerInfo.winner);
        setIsXNext(!isXNext); 
        
        if (gameMode === GameMode.ONLINE && connRef.current) {
             connRef.current.send({ type: 'MOVE', index: i, player: isXNext ? 'X' : 'O' });
        }
        return;
    }

    const nextIsX = !isXNext;
    setIsXNext(nextIsX);

    if (gameMode === GameMode.ONLINE && connRef.current) {
        connRef.current.send({ type: 'MOVE', index: i, player: isXNext ? 'X' : 'O' });
        setCommentary("Menunggu lawan melangkah...");
    }

    if (gameMode === GameMode.AI && !newWinnerInfo.winner) {
      setAiThinking(true);
      setCommentary("Gemini sedang berpikir...");
      
      try {
        const aiResponse = await getGeminiMove(newBoard, difficulty, nextIsX ? 'X' : 'O');
        
        if (aiResponse.index !== -1) {
            setTimeout(() => { // Small delay for realism
                if (!isMuted) playClickSound();
                const aiBoard = [...newBoard];
                aiBoard[aiResponse.index] = nextIsX ? 'X' : 'O';
                setBoard(aiBoard);
                setCommentary(`Gemini: "${aiResponse.commentary}"`);
                
                const aiWinInfo = calculateWinner(aiBoard);
                setWinnerInfo(aiWinInfo);
                if (aiWinInfo.winner) {
                     handleWin(aiWinInfo.winner);
                }
                setIsXNext(!nextIsX);
                setAiThinking(false);
            }, 500);
        } else {
             setAiThinking(false);
        }
      } catch (err) {
        setCommentary("Gemini mengalami gangguan sinyal.");
        setAiThinking(false);
      } 
    } else if (gameMode === GameMode.REMOTE_ASYNC) {
       setCommentary(`Giliran ${nextIsX ? 'X' : 'O'}. Salin tautan.`);
    } else if (gameMode === GameMode.LOCAL) {
       setCommentary(`Giliran ${nextIsX ? 'X' : 'O'}`);
    }

  }, [board, isXNext, winnerInfo, aiThinking, gameMode, difficulty, connectionStatus, onlineRole, isMuted, playerNames, isResetting]);

  const generateShareLink = () => {
    const hash = encodeGameState(board, isXNext);
    const url = `${window.location.origin}${window.location.pathname}#${hash}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopyFeedback("Tautan disalin!");
      setTimeout(() => setCopyFeedback(""), 2000);
    });
  };

  const copyPeerId = () => {
    navigator.clipboard.writeText(myPeerId).then(() => {
        setCopyFeedback("ID Disalin!");
        setTimeout(() => setCopyFeedback(""), 2000);
    });
  };

  const updateName = (player: 'X' | 'O', newName: string) => {
      setPlayerNames(prev => ({ ...prev, [player]: newName }));
  };

  const currentPlayer = isXNext ? 'X' : 'O';
  const statusColor = currentPlayer === 'X' ? 'text-blue-400' : 'text-pink-400';
  const statusText = winnerInfo.winner 
      ? (winnerInfo.winner === 'Draw' ? "SERI!" : `${playerNames[winnerInfo.winner as 'X' | 'O']} MENANG!`)
      : (aiThinking ? "GEMINI BERPIKIR..." : `GILIRAN: ${playerNames[currentPlayer]}`);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-slate-950 relative overflow-hidden font-sans">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-pink-600/10 rounded-full blur-[100px]"></div>
        </div>

      <div className="z-10 w-full max-w-md flex flex-col gap-5">
        
        {/* Header & Settings */}
        <div className="flex justify-between items-start">
            <div className="space-y-1">
                <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-pink-600 font-display tracking-wider">
                    TIC-TAC-TOE
                </h1>
                <p className="text-slate-400 text-[10px] tracking-[0.3em] font-display">GALAXY ULTIMATE</p>
            </div>
            <button onClick={() => setIsMuted(!isMuted)} className="p-2 bg-slate-800/50 rounded-full text-slate-400 hover:text-white transition-colors">
                <SoundIcon muted={isMuted} />
            </button>
        </div>

        {/* Scoreboard */}
        <Scoreboard 
            scores={scores} 
            playerNames={playerNames} 
            currentPlayer={winnerInfo.winner ? null : currentPlayer}
            isOnline={gameMode === GameMode.ONLINE}
        />

        {/* Name Editing (Simple) */}
        {gameMode === GameMode.LOCAL && (
            <div className="flex gap-2 text-xs">
                 <div className="flex-1 flex gap-1 items-center bg-slate-900/40 p-1.5 rounded border border-slate-800">
                    <span className="text-blue-500 font-bold">X:</span>
                    <input 
                        className="bg-transparent border-none text-slate-300 w-full focus:outline-none"
                        value={playerNames.X}
                        onChange={(e) => updateName('X', e.target.value)}
                    />
                    <EditIcon />
                 </div>
                 <div className="flex-1 flex gap-1 items-center bg-slate-900/40 p-1.5 rounded border border-slate-800">
                    <span className="text-pink-500 font-bold">O:</span>
                    <input 
                        className="bg-transparent border-none text-slate-300 w-full focus:outline-none"
                        value={playerNames.O}
                        onChange={(e) => updateName('O', e.target.value)}
                    />
                    <EditIcon />
                 </div>
            </div>
        )}

        {/* Game Mode Controls */}
        <div className="bg-slate-900/50 backdrop-blur-md p-3 rounded-xl border border-slate-800 flex flex-col gap-3">
            <div className="flex justify-between items-center bg-slate-800/50 p-1 rounded-lg">
                <button 
                    onClick={() => { setGameMode(GameMode.AI); resetGame(); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${gameMode === GameMode.AI ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                    <RobotIcon /> VS AI
                </button>
                <button 
                    onClick={() => { setGameMode(GameMode.LOCAL); resetGame(); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${gameMode === GameMode.LOCAL ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                    <UsersIcon /> Lokal
                </button>
                <button 
                    onClick={() => { setGameMode(GameMode.ONLINE); resetGame(); }}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-all ${gameMode === GameMode.ONLINE ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                >
                    <WifiIcon /> Online
                </button>
            </div>

            {gameMode === GameMode.AI && (
                <div className="flex gap-2">
                    {Object.values(Difficulty).map((diff) => (
                        <button
                            key={diff}
                            onClick={() => setDifficulty(diff)}
                            className={`flex-1 text-[10px] py-1 rounded border transition-colors ${difficulty === diff ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300' : 'border-slate-700 text-slate-500 hover:border-slate-600'}`}
                        >
                            {diff}
                        </button>
                    ))}
                </div>
            )}

            {gameMode === GameMode.ONLINE && connectionStatus !== 'CONNECTED' && (
                <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-top-2">
                    {!onlineRole ? (
                        <div className="flex gap-2">
                             <button onClick={() => initializePeer('HOST')} className="flex-1 bg-blue-600/20 border border-blue-500/50 hover:bg-blue-600/40 text-blue-200 py-2 rounded-lg text-xs font-bold transition-all">Host Game</button>
                             <button onClick={() => initializePeer('JOINER')} className="flex-1 bg-pink-600/20 border border-pink-500/50 hover:bg-pink-600/40 text-pink-200 py-2 rounded-lg text-xs font-bold transition-all">Join Game</button>
                        </div>
                    ) : (
                        <div className="bg-slate-800/80 p-3 rounded-lg border border-slate-700">
                             {onlineRole === 'HOST' ? (
                                 <div className="text-center space-y-2">
                                     <p className="text-[10px] uppercase tracking-wider text-slate-400">Room ID</p>
                                     <div className="flex gap-2 items-center">
                                         <code className="bg-slate-950 p-2 rounded text-indigo-300 font-mono text-sm flex-1 truncate">
                                             {myPeerId || "Generating..."}
                                         </code>
                                         <button onClick={copyPeerId} className="bg-slate-700 p-2 rounded hover:bg-slate-600 text-white">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                                         </button>
                                     </div>
                                     <p className="text-[10px] text-yellow-500 animate-pulse">Menunggu lawan bergabung...</p>
                                 </div>
                             ) : (
                                 <div className="space-y-2">
                                     <p className="text-[10px] uppercase tracking-wider text-slate-400">Masukkan ID Host</p>
                                     <div className="flex gap-2">
                                         <input 
                                             type="text" 
                                             value={remotePeerIdInput}
                                             onChange={(e) => setRemotePeerIdInput(e.target.value)}
                                             placeholder="ID Host..."
                                             className="flex-1 bg-slate-950 border border-slate-700 rounded p-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                                         />
                                         <button onClick={connectToPeer} className="bg-indigo-600 px-3 py-2 rounded text-xs font-bold hover:bg-indigo-500 text-white">CONNECT</button>
                                     </div>
                                 </div>
                             )}
                             <button onClick={() => { setOnlineRole(null); setConnectionStatus('IDLE'); }} className="w-full mt-2 text-[10px] text-slate-500 hover:text-slate-300 underline">Batalkan</button>
                        </div>
                    )}
                </div>
            )}
        </div>

        {/* Status Text */}
        <div className="min-h-[3rem] flex flex-col items-center justify-center text-center">
             <div key={statusText} className={`text-xl font-bold font-display animate-slide-up ${winnerInfo.winner ? 'text-emerald-400' : statusColor}`}>
                 {statusText}
             </div>
             <div key={commentary} className="animate-pop-in mt-1">
                <p className="text-slate-400 text-xs italic max-w-[90%] leading-tight mx-auto">"{commentary}"</p>
             </div>
        </div>

        {/* Board */}
        <Board 
            squares={board} 
            onClick={handleSquareClick} 
            winningLine={winnerInfo.line}
            disabled={
                !!winnerInfo.winner || 
                aiThinking || 
                (gameMode === GameMode.ONLINE && connectionStatus !== 'CONNECTED')
            }
            isResetting={isResetting}
        />

        {/* Action Buttons */}
        <div className="flex gap-3">
            <button 
                onClick={resetGame}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 active:scale-95"
            >
                <RefreshIcon /> Reset Board
            </button>
            
            <button
                onClick={() => setScores({X:0, O:0, Draws:0})}
                className="px-4 bg-slate-800/50 hover:bg-slate-800 hover:text-red-400 border border-slate-700 text-slate-400 py-2.5 rounded-xl text-xs font-medium transition-all"
                title="Reset Score"
            >
                Reset Skor
            </button>

            {gameMode === GameMode.REMOTE_ASYNC && (
                <button 
                    onClick={generateShareLink}
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(79,70,229,0.4)] active:scale-95"
                >
                    <ShareIcon /> {copyFeedback || "Share"}
                </button>
            )}
        </div>
        
        {/* Chat Component (Only Visible in Online Mode) */}
        {gameMode === GameMode.ONLINE && connectionStatus === 'CONNECTED' && (
            <Chat 
                messages={chatMessages} 
                onSendMessage={handleSendMessage} 
                myPeerId={myPeerId}
            />
        )}
      </div>
    </div>
  );
};

export default App;