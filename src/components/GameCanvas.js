'use client';
import { useEffect, useRef } from 'react';

export default function GameCanvas() {
    const canvasRef = useRef(null);

    const gameState = useRef({
        points: [
            { x: 100, y: 200 }, { x: 300, y: 150 }, { x: 200, y: 400 },
            { x: 150, y: 600 }, { x: 350, y: 550 }, { x: 250, y: 700 }
        ],
        path: [],
        isDrawing: false,
        currentX: 0,
        currentY: 0
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let animationFrameId; // Döngüyü kontrol edeceğimiz kimlik
        
        // Ekran boyutunu ayarlama
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', resize);
        resize();

        // GERÇEK OYUN DÖNGÜSÜ (Saniyede 60 kez çalışır)
        const render = () => {
            // Arka planı temizle
            ctx.fillStyle = '#1e293b'; 
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const state = gameState.current;

            // Çizgilerin stili
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Eğer bir yol çizilmeye başlandıysa
            if (state.path.length > 0) {
                ctx.beginPath();
                ctx.moveTo(state.points[state.path[0]].x, state.points[state.path[0]].y);
                
                for (let i = 1; i < state.path.length; i++) {
                    ctx.lineTo(state.points[state.path[i]].x, state.points[state.path[i]].y);
                }
                ctx.strokeStyle = '#38bdf8'; 
                ctx.stroke();

                if (state.isDrawing) {
                    const lastPoint = state.points[state.path[state.path.length - 1]];
                    ctx.beginPath();
                    ctx.moveTo(lastPoint.x, lastPoint.y);
                    ctx.lineTo(state.currentX, state.currentY);
                    ctx.strokeStyle = '#64748b'; 
                    ctx.stroke();
                }
            }

            // Noktaları Çizelim
            state.points.forEach((p, index) => {
                const isVisited = state.path.includes(index);
                ctx.beginPath();
                ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); 
                ctx.fillStyle = isVisited ? '#38bdf8' : '#e2e8f0'; 
                ctx.fill();
                
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#1e293b';
                ctx.stroke();
            });

            // Döngüyü sonsuza kadar devam ettir
            animationFrameId = requestAnimationFrame(render);
        };

        // Döngüyü başlat
        render();

        const getDistance = (x1, y1, x2, y2) => Math.sqrt((x2-x1)**2 + (y2-y1)**2);

        const getPointerPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        };

        const handleStart = (e) => {
            e.preventDefault();
            const pos = getPointerPos(e);
            const state = gameState.current;
            
            const clickedPointIdx = state.points.findIndex(p => getDistance(p.x, p.y, pos.x, pos.y) < 30);
            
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
            if (!state.isDrawing) return;

            const pos = getPointerPos(e);
            state.currentX = pos.x;
            state.currentY = pos.y;

            const hoveredPointIdx = state.points.findIndex(p => getDistance(p.x, p.y, pos.x, pos.y) < 30);
            
            if (hoveredPointIdx !== -1 && !state.path.includes(hoveredPointIdx)) {
                state.path.push(hoveredPointIdx);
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

        // React bileşeni kapattığında döngüyü ve hafızayı temizle
        return () => {
            window.removeEventListener('resize', resize);
            canvas.removeEventListener('mousedown', handleStart);
            canvas.removeEventListener('mousemove', handleMove);
            canvas.removeEventListener('mouseup', handleEnd);
            canvas.removeEventListener('touchstart', handleStart);
            canvas.removeEventListener('touchmove', handleMove);
            canvas.removeEventListener('touchend', handleEnd);
            cancelAnimationFrame(animationFrameId); // Döngüyü durdur
        };

    }, []);

    return (
        <canvas ref={canvasRef} className="block w-full h-screen touch-none" />
    );
}