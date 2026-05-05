'use client';
import { useEffect, useRef, useState } from 'react';

export default function GameCanvas() {
    const canvasRef = useRef(null);
    
    const [gameOver, setGameOver] = useState(false);
    const [showSolution, setShowSolution] = useState(false); 
    const [scoreData, setScoreData] = useState({ percent: 0, playerDist: 0, optimalDist: 0, optimalPath: [] });
    const [level, setLevel] = useState(1);
    const [pointCount, setPointCount] = useState(4); 

    const gameState = useRef({
        points: [], 
        path: [],
        isDrawing: false,
        currentX: 0,
        currentY: 0,
        isFinished: false
    });

    const getDistance = (p1, p2) => Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);

    const calculateOptimalSolution = (points) => {
        const n = points.length;
        let bestPath = [];
        let bestDist = Infinity;
        
        for (let start = 0; start < n; start++) {
            let path = [start];
            let unvisited = new Set(Array.from({length: n}, (_, i) => i));
            unvisited.delete(start);
            let curr = start;
            
            while(unvisited.size > 0) {
                let nearest = -1;
                let minDist = Infinity;
                for(let v of unvisited) {
                    let d = getDistance(points[curr], points[v]);
                    if(d < minDist) { minDist = d; nearest = v; }
                }
                path.push(nearest);
                unvisited.delete(nearest);
                curr = nearest;
            }
            
            let improved = true;
            while(improved) {
                improved = false;
                for (let i = 0; i < n - 2; i++) {
                    for (let j = i + 2; j < n; j++) {
                        let oldDist = getDistance(points[path[i]], points[path[i+1]]);
                        let newDist = getDistance(points[path[i]], points[path[j]]);
                        
                        if (j < n - 1) {
                            oldDist += getDistance(points[path[j]], points[path[j+1]]);
                            newDist += getDistance(points[path[i+1]], points[path[j+1]]);
                        }
                        
                        if (newDist < oldDist - 0.001) { 
                            let reversedSegment = path.slice(i+1, j+1).reverse();
                            path = [...path.slice(0, i+1), ...reversedSegment, ...path.slice(j+1)];
                            improved = true;
                        }
                    }
                }
            }
            
            let dist = 0;
            for(let i=0; i<n-1; i++) dist += getDistance(points[path[i]], points[path[i+1]]);
            
            if (dist < bestDist) {
                bestDist = dist;
                bestPath = path;
            }
        }
        return { distance: bestDist, path: bestPath };
    };

    const calculatePlayerDistance = (points, path) => {
        let dist = 0;
        for (let i = 0; i < path.length - 1; i++) {
            dist += getDistance(points[path[i]], points[path[i+1]]);
        }
        return dist;
    };

    const generateRandomPoints = (w, h, count) => {
        const padding = 100; 
        const newPoints = [];
        for (let i = 0; i < count; i++) {
            newPoints.push({
                x: Math.random() * (w - padding * 2) + padding,
                y: Math.random() * (h - padding * 2) + padding
            });
        }
        return newPoints;
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let animationFrameId;
        
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            if (gameState.current.points.length === 0) {
                gameState.current.points = generateRandomPoints(canvas.width, canvas.height, pointCount);
            }
        };
        
        window.addEventListener('resize', resize);
        resize();

        const render = () => {
            ctx.fillStyle = '#1e293b'; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const state = gameState.current;

            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (state.path.length > 0) {
                ctx.beginPath();
                ctx.moveTo(state.points[state.path[0]].x, state.points[state.path[0]].y);
                for (let i = 1; i < state.path.length; i++) {
                    ctx.lineTo(state.points[state.path[i]].x, state.points[state.path[i]].y);
                }
                ctx.strokeStyle = showSolution ? 'rgba(56, 189, 248, 0.3)' : (state.isFinished ? '#10b981' : '#38bdf8'); 
                ctx.stroke();

                if (state.isDrawing && !state.isFinished) {
                    const lastPoint = state.points[state.path[state.path.length - 1]];
                    ctx.beginPath();
                    ctx.moveTo(lastPoint.x, lastPoint.y);
                    ctx.lineTo(state.currentX, state.currentY);
                    ctx.strokeStyle = '#64748b'; 
                    ctx.stroke();
                }
            }

            if (showSolution && scoreData.optimalPath.length > 0) {
                ctx.beginPath();
                ctx.setLineDash([10, 15]); 
                ctx.moveTo(state.points[scoreData.optimalPath[0]].x, state.points[scoreData.optimalPath[0]].y);
                for (let i = 1; i < scoreData.optimalPath.length; i++) {
                    ctx.lineTo(state.points[scoreData.optimalPath[i]].x, state.points[scoreData.optimalPath[i]].y);
                }
                ctx.lineWidth = 6;
                ctx.strokeStyle = '#facc15'; 
                ctx.stroke();
                ctx.setLineDash([]); 
                ctx.lineWidth = 4;
            }

            state.points.forEach((p, index) => {
                const isVisited = state.path.includes(index);
                ctx.beginPath();
                ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); 
                ctx.fillStyle = isVisited ? (state.isFinished ? '#10b981' : '#38bdf8') : '#e2e8f0'; 
                
                if (showSolution) {
                    if (index === scoreData.optimalPath[0] || index === scoreData.optimalPath[scoreData.optimalPath.length - 1]) {
                        ctx.fillStyle = '#facc15';
                    }
                }
                
                ctx.fill();
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#1e293b';
                ctx.stroke();
            });

            ctx.fillStyle = '#94a3b8'; 
            ctx.font = 'bold 24px sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(`Seviye: ${level}`, 30, 50);
            ctx.font = '16px sans-serif';
            ctx.fillText(`Nokta Sayısı: ${pointCount}`, 30, 80);

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        const getPointerPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        };

        const handleStart = (e) => {
            e.preventDefault();
            const state = gameState.current;
            if (state.isFinished) return; 

            const pos = getPointerPos(e);
            const clickedPointIdx = state.points.findIndex(p => getDistance(p, pos) < 30);
            
            if (clickedPointIdx !== -1) {
                state.isDrawing = true;
                state.path = [clickedPointIdx]; 
                state.currentX = pos.x;
                state.currentY = pos.y;
            }
        };

        const handleMove = (e) => {
            e.preventDefault();
            const state = gameState.current;
            if (!state.isDrawing || state.isFinished) return;

            const pos = getPointerPos(e);
            state.currentX = pos.x;
            state.currentY = pos.y;

            const hoveredPointIdx = state.points.findIndex(p => getDistance(p, pos) < 30);
            
            if (hoveredPointIdx !== -1 && !state.path.includes(hoveredPointIdx)) {
                state.path.push(hoveredPointIdx);

                if (state.path.length === state.points.length) {
                    state.isFinished = true;
                    state.isDrawing = false;
                    
                    const optimal = calculateOptimalSolution(state.points);
                    const playerDist = calculatePlayerDistance(state.points, state.path);
                    
                    let percent = (optimal.distance / playerDist) * 100;
                    percent = Math.max(0, Math.min(100, percent)); 

                    setScoreData({
                        percent: parseFloat(percent.toFixed(1)), 
                        playerDist: Math.round(playerDist),
                        optimalDist: Math.round(optimal.distance),
                        optimalPath: optimal.path 
                    });
                    setGameOver(true); 
                }
            }
        };

        const handleEnd = (e) => {
            e.preventDefault();
            gameState.current.isDrawing = false;
        };

        canvas.addEventListener('mousedown', handleStart);
        canvas.addEventListener('mousemove', handleMove);
        canvas.addEventListener('mouseup', handleEnd);
        canvas.addEventListener('touchstart', handleStart, { passive: false });
        canvas.addEventListener('touchmove', handleMove, { passive: false });
        canvas.addEventListener('touchend', handleEnd);

        return () => {
            window.removeEventListener('resize', resize);
            canvas.removeEventListener('mousedown', handleStart);
            canvas.removeEventListener('mousemove', handleMove);
            canvas.removeEventListener('mouseup', handleEnd);
            canvas.removeEventListener('touchstart', handleStart);
            canvas.removeEventListener('touchmove', handleMove);
            canvas.removeEventListener('touchend', handleEnd);
            cancelAnimationFrame(animationFrameId);
        };

    }, [pointCount, level, showSolution]); 

    const retryLevel = () => {
        gameState.current.path = [];
        gameState.current.isFinished = false;
        setGameOver(false);
        setShowSolution(false); 
    };

    const nextLevel = () => {
        const nextPointCount = pointCount + 1;
        setPointCount(nextPointCount);
        setLevel(level + 1);
        
        gameState.current.points = generateRandomPoints(window.innerWidth, window.innerHeight, nextPointCount);
        gameState.current.path = [];
        gameState.current.isFinished = false;
        setGameOver(false);
        setShowSolution(false);
    };

    return (
        <div className="relative w-full h-screen">
            <canvas ref={canvasRef} className="block w-full h-screen touch-none" />
            
            {/* OYUN BİTTİ EKRANI */}
            {gameOver && !showSolution && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm">
                    <div className="bg-slate-800 p-8 rounded-2xl shadow-2xl text-center border border-slate-700 max-w-sm w-full mx-4">
                        
                        <h2 className={`text-3xl font-bold mb-2 ${scoreData.percent >= 95 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {scoreData.percent >= 95 ? 'Mükemmel Rota!' : 'Daha İyisi Olabilir...'}
                        </h2>
                        
                        <div className="text-6xl font-black text-white my-6">
                            %{scoreData.percent}
                        </div>
                        
                        <div className="space-y-2 text-slate-300 mb-8">
                            <p className="flex justify-between text-lg">
                                <span>Senin Rotan:</span> 
                                <span className="font-mono font-bold text-white">{scoreData.playerDist} px</span>
                            </p>
                            <p className="flex justify-between text-lg">
                                <span>Optimal Rota:</span> 
                                <span className="font-mono font-bold text-emerald-400">{scoreData.optimalDist} px</span>
                            </p>
                        </div>

                        {scoreData.percent >= 95 ? (
                            <button 
                                onClick={nextLevel}
                                className="w-full py-4 mb-3 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-bold text-xl transition-colors"
                            >
                                Sonraki Seviye ➔
                            </button>
                        ) : (
                            <button 
                                onClick={retryLevel}
                                className="w-full py-4 mb-3 bg-rose-500 hover:bg-rose-400 text-white rounded-xl font-bold text-xl transition-colors"
                            >
                                ↺ Yeniden Dene
                            </button>
                        )}

                        <button 
                            onClick={() => setShowSolution(true)}
                            className="w-full py-3 rounded-xl font-bold text-lg transition-colors border-2 bg-transparent text-yellow-400 border-yellow-400 hover:bg-yellow-400/10"
                        >
                            💡 Çözümü Göster
                        </button>
                    </div>
                </div>
            )}

            {/* İNCELEME (ÇÖZÜM) EKRANI MİNİ MENÜSÜ */}
            {gameOver && showSolution && (
                <div className="absolute inset-x-0 bottom-8 flex justify-center pointer-events-none z-50">
                    <div className="bg-slate-800/90 backdrop-blur-md p-5 rounded-2xl shadow-2xl border border-slate-700 w-full max-w-md mx-4 pointer-events-auto text-center">
                        <p className="text-yellow-400 font-bold mb-4 text-lg">💡 Sarı çizgiler optimal rotayı gösteriyor</p>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setShowSolution(false)}
                                className="flex-1 py-3 bg-slate-600 hover:bg-slate-500 text-white rounded-xl font-bold transition-colors"
                            >
                                🔙 Skora Dön
                            </button>

                            {scoreData.percent >= 95 ? (
                                <button 
                                    onClick={nextLevel}
                                    className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl font-bold transition-colors"
                                >
                                    Sonraki ➔
                                </button>
                            ) : (
                                <button 
                                    onClick={retryLevel}
                                    className="flex-1 py-3 bg-rose-500 hover:bg-rose-400 text-white rounded-xl font-bold transition-colors"
                                >
                                    ↺ Yeniden
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}