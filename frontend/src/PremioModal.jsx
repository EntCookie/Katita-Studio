import { useEffect, useRef } from "react";

export default function PremioModal({ premio, cerrar }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colores = ["#a9822f", "#d6b56b", "#6b7044", "#f3dde1", "#a83b3b", "#fff"];
    const piezas = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.5,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      c: colores[Math.floor(Math.random() * colores.length)],
      vy: 2.5 + Math.random() * 3.5,
      vx: -1.5 + Math.random() * 3,
      rot: Math.random() * 360,
      vrot: -4 + Math.random() * 8,
    }));

    let raf;
    const animar = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let activos = false;
      for (const p of piezas) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < canvas.height + 20) activos = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (activos) raf = requestAnimationFrame(animar);
    };
    animar();

    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="velo" onClick={cerrar}>
      <canvas ref={canvasRef} className="confetti" />
      <div className="modal modal-premio" onClick={e => e.stopPropagation()}>
        <p className="modal-etiqueta">¡Felicidades!</p>
        <h3>Ganaste:</h3>
        <p className="premio-texto">{premio}</p>
        <div className="acciones">
          <button className="btn ancho" onClick={cerrar}>¡Genial!</button>
        </div>
      </div>
    </div>
  );
}