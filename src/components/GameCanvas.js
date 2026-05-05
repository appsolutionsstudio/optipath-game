'use client';
import { useEffect, useRef } from 'react';

export default function GameCanvas() {
    const canvasRef = useRef(null);

    // Oyunun anlık durumunu (state) burada tutuyoruz ki React gereksiz yere ekranı yenileyip kasmaya sebep olmasın.
    const gameState = useRef({
        points: [
            { x: 100, y: 200 }, { x: 300, y: 150 }, { x: 200, y: 400 },
            { x: 150, y: 600 }, { x: 350, y: 550 }, { x: 250, y: 700 }
        ],
        path: [], // Ziyaret edilen noktaların sırası
        isDrawing: false,
        currentX: 0,
        currentY: 0
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        // Ekran boyutunu ayarlama
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            draw();
        };
        window.addEventListener('resize', resize);
        // Next.js'in ekranı tam çizdiğinden emin olmak için 50 milisaniye bekliyoruz
        setTimeout(resize, 50);
        // Ekrana her şeyi çizen ana fonksiyonumuz
        function draw() {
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

                // Ziyaret edilen noktalar arası sabit mavi çizgiler
                for (let i = 1; i < state.path.length; i++) {
                    ctx.lineTo(state.points[state.path[i]].x, state.points[state.path[i]].y);
                }
                ctx.strokeStyle = '#38bdf8'; // Tailwind sky-400 (Ferah bir mavi)
                ctx.stroke();

                // Parmağın ucunu takip eden anlık çizgi
                if (state.isDrawing) {
                    const lastPoint = state.points[state.path[state.path.length - 1]];
                    ctx.beginPath();
                    ctx.moveTo(lastPoint.x, lastPoint.y);
                    ctx.lineTo(state.currentX, state.currentY);
                    ctx.strokeStyle = '#64748b'; // Tailwind slate-500 (Soluk gri)
                    ctx.stroke();
                }
            }

            // Noktaları Çizelim
            state.points.forEach((p, index) => {
                const isVisited = state.path.includes(index);
                ctx.beginPath();
                ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); // Noktaları parmakla basması kolay olsun diye biraz büyüttük
                ctx.fillStyle = isVisited ? '#38bdf8' : '#e2e8f0'; // Ziyaret edilenler maviye döner
                ctx.fill();

                // Noktaların etrafına arka plan renginde ince bir halka ekleyip derinlik katalım
                ctx.lineWidth = 4;
                ctx.strokeStyle = '#1e293b';
                ctx.stroke();
            });
        }

        // İki nokta (koordinat) arası mesafeyi ölçen matematik formülü
        const getDistance = (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);

        // Farenin veya parmağın ekrandaki yerini tespit eden yardımcı fonksiyon
        const getPointerPos = (e) => {
            const rect = canvas.getBoundingClientRect();
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            return { x: clientX - rect.left, y: clientY - rect.top };
        };

        // Ekrana dokunulduğunda
        const handleStart = (e) => {
            e.preventDefault();
            const pos = getPointerPos(e);
            const state = gameState.current;

            // Eğer dokunulan yer bir noktanın 30 piksel yakınındaysa çizime başla
            const clickedPointIdx = state.points.findIndex(p => getDistance(p.x, p.y, pos.x, pos.y) < 30);

            if (clickedPointIdx !== -1) {
                state.isDrawing = true;
                state.path = [clickedPointIdx]; // Yeni bir rota başlat
                state.currentX = pos.x;
                state.currentY = pos.y;
                draw();
            }
        };

        // Parmağı kaydırırken
        const handleMove = (e) => {
            e.preventDefault();
            const state = gameState.current;
            if (!state.isDrawing) return;

            const pos = getPointerPos(e);
            state.currentX = pos.x;
            state.currentY = pos.y;

            // Eğer sürüklerken parmak yeni bir noktaya değdiyse, rotaya ekle
            const hoveredPointIdx = state.points.findIndex(p => getDistance(p.x, p.y, pos.x, pos.y) < 30);

            // Eğer nokta bulunduysa VE daha önce ziyaret edilmediyse listeye ekle
            if (hoveredPointIdx !== -1 && !state.path.includes(hoveredPointIdx)) {
                state.path.push(hoveredPointIdx);
            }

            // Çizimi ekranın yenilenme hızına (60fps) uygun olarak pürüzsüz yap
            requestAnimationFrame(draw);
        };

        // Dokunma bittiğinde
        const handleEnd = (e) => {
            e.preventDefault();
            gameState.current.isDrawing = false;
            draw();
        };

        // Fare (Mouse) Eventleri
        canvas.addEventListener('mousedown', handleStart);
        canvas.addEventListener('mousemove', handleMove);
        canvas.addEventListener('mouseup', handleEnd);
        // Dokunmatik (Touch) Eventleri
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
        };

    }, []);

    return (
        <canvas ref={canvasRef} className="block w-full h-screen touch-none" />
    );
}