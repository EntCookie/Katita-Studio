import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Portal } from "./comun.jsx";

const PREMIOS = [
    { label: "5%", color: "#f7e3e7" },
    { label: "10%", color: "#f1e9d9" },
    { label: "15%", color: "#fcf0f2" },
    { label: "20%", color: "#e9dcc0" },
    { label: "30%", color: "#f3d3dc" },
    { label: "50%", color: "#d6b56b" },
    { label: "Sorpresa", color: "#e8d5b7" },
];

const SORPRESA = [
    { label: "Diseño uñas", color: "#d6b56b" },
    { label: "Hidratación mano", corto: "Hidratación", color: "#f7e3e7" },
    { label: "Perfilado de cejas", corto: "Cejas", color: "#f1e9d9" },
    { label: "Mini aceite cutícula", corto: "Aceite cutícula", color: "#fcf0f2" },
    { label: "Mini crema manos", corto: "Crema manos", color: "#e9dcc0" },
    { label: "Llavero personalizado", corto: "Llavero", color: "#f3d3dc" },
    { label: "Exfoliación", color: "#e8d5b7" },
];

const etiqueta = (item) =>
    typeof item === "string" ? item : (item?.corto ?? item?.label ?? "");

const punto = (grados, r) => {
    const rad = (grados * Math.PI) / 180;
    return `${100 + r * Math.sin(rad)} ${100 - r * Math.cos(rad)}`;
};

function calcularRotacionObjetivo(rotActual, idx, total, vueltas = 6) {
    const ang = 360 / total;
    const centro = idx * ang + ang / 2;
    const objetivoMod = (((360 - centro) % 360) + 360) % 360;
    const actualMod = ((rotActual % 360) + 360) % 360;
    const delta = (objetivoMod - actualMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * (ang * 0.44);
    return rotActual + 360 * vueltas + delta + jitter;
}

function RuedaSVG({
    items,
    rot,
    girando,
    reposo = false,
    labelSize = 13,
    formatLabel = etiqueta,
    onFinGiro,
}) {
    const ang = 360 / items.length;

    return (
        <div className="ruleta">
            <div className="flecha">▼</div>
            <div className={`ruleta-reposo ${reposo ? "" : "pausada"}`.trim()}>
                <svg
                    viewBox="0 0 200 200"
                    onTransitionEnd={(e) => {
                        if (e.propertyName === "transform" && girando) {
                            onFinGiro?.();
                        }
                    }}
                    style={{
                        transform: `rotate(${rot}deg)`,
                        transition: girando ? "transform 5s cubic-bezier(.12,.6,.1,1)" : "none",
                    }}
                >
                    {items.map((item, i) => {
                        const raw = formatLabel(item);
                        const texto = String(raw ?? "");
                        const color = typeof item === "string" ? "#e8d5b7" : (item.color ?? "#e8d5b7");
                        const partes = texto.split(" ");
                        const esDosLineas = partes.length === 2 && texto.length > 8;
                        const centro = i * ang + ang / 2;

                        return (
                            <g key={`${i}-${texto}`}>
                                <path
                                    d={`M100 100 L${punto(i * ang, 96)} A96 96 0 0 1 ${punto((i + 1) * ang, 96)} Z`}
                                    fill={color}
                                    stroke="#fff"
                                    strokeWidth="1.5"
                                />
                                <text
                                    transform={`rotate(${centro} 100 100)`}
                                    x="100"
                                    y="40"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize={labelSize}
                                    fontWeight="600"
                                    fill="#1d1b1a"
                                >
                                    {esDosLineas ? (
                                        <>
                                            <tspan x="100" dy="0">{partes[0]}</tspan>
                                            <tspan x="100" dy={labelSize + 2}>{partes[1]}</tspan>
                                        </>
                                    ) : (
                                        texto
                                    )}
                                </text>
                            </g>
                        );
                    })}
                    <circle cx="100" cy="100" r="8" fill="#fff" stroke="#d6b56b" />
                </svg>
            </div>
        </div>
    );
}

function Confeti() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        };
        resize();
        window.addEventListener("resize", resize);

        const colores = ["#a9822f", "#d6b56b", "#6b7044", "#f3dde1", "#a83b3b", "#fff"];
        const crearPieza = (yInicial) => ({
            x: Math.random() * canvas.width,
            y: yInicial,
            w: 6 + Math.random() * 6,
            h: 8 + Math.random() * 8,
            c: colores[Math.floor(Math.random() * colores.length)],
            vy: 2.5 + Math.random() * 3.5,
            vx: -1.5 + Math.random() * 3,
            rot: Math.random() * 360,
            vrot: -4 + Math.random() * 8,
        });

        const piezas = Array.from({ length: 120 }, () => crearPieza(Math.random() * canvas.height));

        let raf;
        const animar = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (let i = 0; i < piezas.length; i++) {
                const p = piezas[i];
                p.x += p.vx;
                p.y += p.vy;
                p.rot += p.vrot;

                if (p.y > canvas.height + 20) {
                    piezas[i] = crearPieza(-20);
                    continue;
                }
                if (p.x < -20) p.x = canvas.width + 20;
                if (p.x > canvas.width + 20) p.x = -20;

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rot * Math.PI) / 180);
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                ctx.restore();
            }
            raf = requestAnimationFrame(animar);
        };
        animar();

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", resize);
        };
    }, []);

    return <canvas ref={canvasRef} className="confetti" />;
}

export default function Ruleta({ codigo, alTerminar }) {
    const timersRef = useRef([]);
    const pendienteRef = useRef(null);
    const resueltoRef = useRef(false);

    const [rot, setRot] = useState(0);
    const [girando, setGirando] = useState(false);
    const [premio, setPremio] = useState(null);
    const [error, setError] = useState("");

    const [pendienteSorpresa, setPendienteSorpresa] = useState(null);
    const [mostrarSorpresa, setMostrarSorpresa] = useState(false);
    const [rotSorpresa, setRotSorpresa] = useState(0);
    const [girandoSorpresa, setGirandoSorpresa] = useState(false);
    const sorpresaResueltaRef = useRef(false);

    const limpiarTimers = () => {
        timersRef.current.forEach(clearTimeout);
        timersRef.current = [];
    };

    useEffect(() => () => limpiarTimers(), []);

    const finalizarGiroPrincipal = () => {
        if (resueltoRef.current) return;
        resueltoRef.current = true;
        limpiarTimers();
        setGirando(false);

        const d = pendienteRef.current;
        if (!d) return;
        const idx = typeof d.indice === "number" ? d.indice : PREMIOS.length - 1;
        const elegido = d.premio ?? PREMIOS[idx]?.label ?? "Premio";
        if (elegido === "Sorpresa") {
            setPendienteSorpresa({
                indice: typeof d.sorpresa_indice === "number" ? d.sorpresa_indice : 0,
                premio: d.sorpresa_premio ?? SORPRESA[0].label,
            });
            setMostrarSorpresa(true);
        } else {
            setPremio(elegido);
        }
    };

    async function girar() {
        if (girando) return;
        setError("");
        setGirando(true);
        resueltoRef.current = false;
        pendienteRef.current = null;
        limpiarTimers();

        try {
            const d = await api(`ver/${codigo}/ruleta/`, "POST");
            pendienteRef.current = d;
            const idx = typeof d.indice === "number" ? d.indice : PREMIOS.length - 1;
            const siguienteRot = calcularRotacionObjetivo(rot, idx, PREMIOS.length, 6);

            requestAnimationFrame(() => {
                setRot(siguienteRot);
            });

            const respaldo = setTimeout(finalizarGiroPrincipal, 5600);
            timersRef.current.push(respaldo);
        } catch (e) {
            setError(e.message);
            setGirando(false);
        }
    }

    const finalizarGiroSorpresa = () => {
        if (sorpresaResueltaRef.current || !pendienteSorpresa) return;
        sorpresaResueltaRef.current = true;
        limpiarTimers();
        setMostrarSorpresa(false);
        setGirandoSorpresa(false);
        setPremio(pendienteSorpresa.premio);
    };

    function girarSorpresa() {
        if (girandoSorpresa || !pendienteSorpresa) return;
        setGirandoSorpresa(true);
        sorpresaResueltaRef.current = false;
        limpiarTimers();

        const siguienteRot = calcularRotacionObjetivo(
            rotSorpresa,
            pendienteSorpresa.indice,
            SORPRESA.length,
            6
        );

        requestAnimationFrame(() => {
            setRotSorpresa(siguienteRot);
        });

        const respaldo = setTimeout(finalizarGiroSorpresa, 5600);
        timersRef.current.push(respaldo);
    }

    const cerrarPremio = () => {
        setPremio(null);
        alTerminar?.();
    };

    const textoPremio = premio
        ? `${premio}${String(premio).includes("%") && !/descuento/i.test(premio) ? " de descuento" : ""}`
        : "";

    return (
        <>
            <h2>¡Gira la ruleta!</h2>
            <small>Completaste tu tarjeta de lealtad. Tienes un giro.</small>

            <RuedaSVG
                items={PREMIOS}
                rot={rot}
                girando={girando}
                reposo={!girando && !premio && !mostrarSorpresa}
                labelSize={11}
                formatLabel={item => item.label}
                onFinGiro={finalizarGiroPrincipal}
            />

            <button className="btn ancho" disabled={girando} onClick={girar}>
                {girando ? "Girando…" : "Girar"}
            </button>
            <p role="alert">{error}</p>

            {mostrarSorpresa && (
                <Portal>
                    <div className="velo">
                        <div className="modal modal-premio modal-sorpresa" onClick={e => e.stopPropagation()}>
                            <p className="modal-etiqueta">¡Casilla especial!</p>
                            <h3>Premio sorpresa</h3>
                            <RuedaSVG
                                items={SORPRESA}
                                rot={rotSorpresa}
                                girando={girandoSorpresa}
                                reposo={!girandoSorpresa}
                                labelSize={7.5}
                                formatLabel={etiqueta}
                                onFinGiro={finalizarGiroSorpresa}
                            />
                            <div className="acciones">
                                <button className="btn ancho" disabled={girandoSorpresa} onClick={girarSorpresa}>
                                    {girandoSorpresa ? "Sorteando…" : "Girar ruleta sorpresa"}
                                </button>
                            </div>
                        </div>
                    </div>
                </Portal>
            )}

            {premio && (
                <Portal>
                    <div className="velo" onClick={cerrarPremio}>
                        <Confeti />
                        <div className="modal modal-premio" onClick={e => e.stopPropagation()}>
                            <p className="modal-etiqueta">¡Felicidades!</p>
                            <h3>Ganaste:</h3>
                            <p className="premio-texto">{textoPremio}</p>
                            <div className="acciones">
                                <button className="btn ancho" onClick={cerrarPremio}>¡Genial!</button>
                            </div>
                        </div>
                    </div>
                </Portal>
            )}
        </>
    );
}