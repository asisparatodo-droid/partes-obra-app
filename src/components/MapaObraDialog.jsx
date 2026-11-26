import React, { useEffect, useId, useRef } from 'react';
import { MapPin, X } from 'lucide-react';

export const ZONAS_OBRA = [
  {
    group: 'Zonas principales (Planta ARUP verificada)',
    items: [
      { code: 'ZONA A (ACCESO · M1-M3)', label: 'Zona A · Acceso', desc: 'Arriba-izq · M1, M2, M3-C1A/C1B/C2, M3-2A' },
      { code: 'ZONA B (SOIL NAILING · M4)', label: 'Zona B · Contenciones', desc: 'Corona SN-T1/T2/T3/T4, zona Retirada y M4 (dcha)' },
      { code: 'VIVIENDA PRINCIPAL (+38m)', label: 'Vivienda Principal (+38m)', desc: 'Gran plataforma central (Fase 2) sobre Anexo 01' },
      { code: 'ZONA C (VIAL PROV · M5/M6)', label: 'Zona C · M5 / M6 / Rampa', desc: 'Abajo-izq · SN Vial Provisional, M5, M6, Mock-up' },
      { code: 'ZONA D · ANEXO 01 (+30m)', label: 'Zona D · Anexo 01 (+30m)', desc: 'Abajo-dcha (junto al mar) · Fase 3 · RB-T1' },
    ],
  },
  {
    group: 'Pantallas de Micropilotes (M1 a M6)',
    items: [
      { code: 'PANTALLA M1', label: 'P M1', desc: 'Arriba-izq · Borde calle' },
      { code: 'PANTALLA M2', label: 'P M2', desc: 'Arriba-izq · Giro entrada' },
      { code: 'PANTALLA M3-C1A', label: 'P M3-C1A', desc: 'Curva superior bajo Zona A' },
      { code: 'PANTALLA M3-C1B', label: 'P M3-C1B', desc: 'Diagonal arriba-dcha (70%)' },
      { code: 'PANTALLA M3-C2', label: 'P M3-C2', desc: 'Extremo arriba-dcha (70%)' },
      { code: 'PANTALLA M3-2', label: 'P M3-2', desc: 'Centro superior arco M3' },
      { code: 'PANTALLA M3-2A IZQ', label: 'P M3-2A IZQ', desc: 'Arco izquierdo (junto a SN-T5)' },
      { code: 'PANTALLA M3-2A DER', label: 'P M3-2A DER', desc: 'Arco derecho (conecta con SN-T2)' },
      { code: 'PANTALLA M4', label: 'P M4', desc: 'Borde DERECHO vertical (bajo casa vecina)' },
      { code: 'PANTALLA M5', label: 'P M5', desc: 'Borde derecho de Zona C (50% · rampa/Mock-up)' },
      { code: 'PANTALLA M6', label: 'P M6', desc: 'Entre M5 y Zona D / Anexo 01' },
    ],
  },
  {
    group: 'Taludes (Soil Nailing y Rock Bolting)',
    items: [
      { code: 'SN-T1', label: 'SN-T1', desc: 'Borde izquierdo (debajo de M3-2A IZQ)' },
      { code: 'SN-T2 (RETIRADA)', label: 'SN-T2', desc: 'Curva central y zona amarilla Retirada' },
      { code: 'SN-T3', label: 'SN-T3', desc: 'Tramo central detrás de Vivienda Principal' },
      { code: 'SN-T4', label: 'SN-T4', desc: 'Tramo derecho (T4-A arriba, N1/2.1, N2.2 bajo M4)' },
      { code: 'SN-T5', label: 'SN-T5', desc: 'Linde izquierdo exterior de M3-2A IZQ' },
      { code: 'SN-T6', label: 'SN-T6', desc: 'Borde exterior izquierdo de Zona C' },
      { code: 'SN VIAL PROVISIONAL', label: 'SN Vial Prov.', desc: 'Rampa provisional dentro de Zona C' },
      { code: 'RB-T1', label: 'RB-T1', desc: 'Rock Bolting entre Vivienda Principal y Anexo 01' },
    ],
  },
];

export function MapaObraDialog({ open, selectMode = false, onSelectZone, onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose?.();
    };
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  const handlePick = (code) => {
    if (selectMode && onSelectZone) {
      onSelectZone(code);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[min(96vw,680px)] max-h-[90vh] overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 p-0 text-slate-900 shadow-2xl"
    >
      <div className="flex max-h-[90vh] flex-col">
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <div>
            <h1 id={titleId} className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <MapPin className="h-5 w-5 text-amber-500" />
              Planta Real de Obra · 26011 Ibiza House
            </h1>
            <p className="text-[11px] text-slate-500">
              {selectMode
                ? 'Toca cualquier zona o pantalla del plano (verificado con planos ARUP)'
                : 'Verificado con Planta Estado Actual ARUP (Contenciones A y B)'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Cerrar mapa"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4">
          {/* PLANO FIEL A PLANTA ESTADO ACTUAL ARUP (163713.jpg + 163728.jpg) */}
          <div className="overflow-hidden rounded-2xl border border-slate-300 bg-[#0f172a] p-2 shadow-inner">
            <svg
              viewBox="0 0 680 620"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Planta real de 26011 Ibiza House basada en planos ARUP Contenciones A y B"
            >
              <rect width="680" height="620" rx="14" fill="#1e293b" />

              {/* TÍTULO SUPERIOR */}
              <rect x="16" y="10" width="648" height="28" rx="7" fill="#334155" />
              <text x="340" y="28" textAnchor="middle" fill="#f8fafc" fontSize="11.5" fontWeight="800" letterSpacing="0.8">
                ▲ ARRIBA: ACCESO CALLE VISTA ALEGRE (NORTE / COTA ALTA) ▲
              </text>

              {/* ================= ZONA A (ARRIBA IZQUIERDA + DIAGONAL DERECHA) ================= */}
              <g
                onClick={() => handlePick('ZONA A (ACCESO · M1-M3)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                {/* M1, M2, M3-C1A */}
                <path
                  d="M110,92 L185,54 L235,54 L260,82 L370,48 L405,64 L275,134 L165,134 L110,108 Z"
                  fill="#cbd5e1"
                  stroke="#0f172a"
                  strokeWidth="2.5"
                />
                <text x="206" y="88" textAnchor="middle" fill="#b91c1c" fontSize="16" fontWeight="900">
                  A
                </text>
                <text x="184" y="72" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">
                  P M1
                </text>
                <text x="128" y="103" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">
                  P M2
                </text>
                <text x="215" y="114" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800">
                  P M3-C1A
                </text>
                <text x="305" y="96" textAnchor="middle" fill="#0f172a" fontSize="9.5" fontWeight="800" transform="rotate(-24 305 96)">
                  P M3-C1B · P M3-C2
                </text>
              </g>

              {/* ZONA AMARILLA RETIRADA (ARRIBA-DERECHA DE M3-2A) */}
              <g
                onClick={() => handlePick('SN-T2 (RETIRADA)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M325,138 L445,98 L490,192 L382,216 Z"
                  fill="#fde047"
                  stroke="#a16207"
                  strokeWidth="2"
                  opacity="0.92"
                />
                <text x="415" y="148" textAnchor="middle" fill="#b91c1c" fontSize="13" fontWeight="900">
                  Retirada
                </text>
                <text x="415" y="165" textAnchor="middle" fill="#713f12" fontSize="9.5" fontWeight="700">
                  (SN-T2)
                </text>
              </g>

              {/* SOIL NAILING T4-A (AISLADO ARRIBA DERECHA) */}
              <g
                onClick={() => handlePick('SN-T4')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <rect x="520" y="145" width="95" height="22" rx="4" fill="#fdba74" stroke="#9a3412" strokeWidth="1.5" transform="rotate(14 567 156)" />
                <text x="567" y="159" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontWeight="800" transform="rotate(14 567 156)">
                  SN T4-A
                </text>
              </g>

              {/* SN-T5 (EXTERIOR IZQUIERDO DE M3-2A IZQ) */}
              <g
                onClick={() => handlePick('SN-T5')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path d="M58,215 Q92,162 150,145" fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="5 3" />
                <text x="86" y="165" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="800">
                  SN-T5
                </text>
              </g>

              {/* ARCO SEMICIRCULAR M3-2A (IZQ / M3-2 / DER) */}
              <g
                onClick={() => handlePick('PANTALLA M3-2A IZQ')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M126,258 L120,185 C120,140 250,126 286,162"
                  fill="none"
                  stroke="#93c5fd"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M126,258 L120,185 C120,140 250,126 286,162"
                  fill="none"
                  stroke="#1d4ed8"
                  strokeWidth="2"
                />
                {/* Rotonda interior de referencia */}
                <ellipse cx="204" cy="202" rx="64" ry="38" fill="#334155" stroke="#64748b" strokeWidth="1.5" />
                <text x="204" y="198" textAnchor="middle" fill="#e2e8f0" fontSize="10.5" fontWeight="800">
                  M3-2 / M3-2A
                </text>
                <text x="204" y="212" textAnchor="middle" fill="#93c5fd" fontSize="9.5" fontWeight="700">
                  IZQ (izq) · DER (dcha)
                </text>
              </g>

              {/* ================= ZONA B (CORONA NARANJA SN-T1, T2, T3, T4 + M4) ================= */}
              {/* SN-T1 (BORDE IZQUIERDO BAJANDO) */}
              <g
                onClick={() => handlePick('SN-T1')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M114,254 L86,274 L94,358 L112,358 L104,282 L124,268 Z"
                  fill="#fdba74"
                  stroke="#c2410c"
                  strokeWidth="2"
                />
                <text x="72" y="318" textAnchor="middle" fill="#fdba74" fontSize="10.5" fontWeight="900">
                  SN-T1
                </text>
                <text x="64" y="346" textAnchor="middle" fill="#ef4444" fontSize="14" fontWeight="900">
                  B
                </text>
              </g>

              {/* FRANJA NARANJA HORIZONTAL SN-T2 -> SN-T3 -> SN-T4 */}
              <g
                onClick={() => handlePick('ZONA B (SOIL NAILING · M4)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M288,160 Q355,162 385,212 L462,226 L474,212 L592,202 L608,272 L588,274 L578,220 L482,228 L468,244 L374,228 Q345,180 284,176 Z"
                  fill="#fdba74"
                  stroke="#c2410c"
                  strokeWidth="2"
                />
                <text x="348" y="192" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontWeight="800">
                  SN-T2
                </text>
                <text x="424" y="232" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontWeight="800">
                  SN-T3
                </text>
                <text x="530" y="216" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontWeight="800">
                  SN-T4 N1/2.1
                </text>
                <text x="358" y="218" textAnchor="middle" fill="#ef4444" fontSize="14" fontWeight="900">
                  B
                </text>
              </g>

              {/* PANTALLA M4 + SN-T4 N2.2 (BORDE DERECHO VERTICAL) */}
              <g
                onClick={() => handlePick('PANTALLA M4')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <rect x="588" y="224" width="22" height="86" rx="4" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
                <text x="636" y="264" textAnchor="middle" fill="#4ade80" fontSize="12" fontWeight="900">
                  P M4
                </text>
                <text x="636" y="279" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">
                  (linde)
                </text>
                <rect x="592" y="314" width="18" height="48" rx="4" fill="#fdba74" stroke="#c2410c" strokeWidth="1.5" />
                <text x="636" y="340" textAnchor="middle" fill="#fdba74" fontSize="9" fontWeight="800">
                  SN-T4 N2.2
                </text>
              </g>

              {/* ================= VIVIENDA PRINCIPAL (+38m, GRAN BLOQUE CENTRAL) ================= */}
              <g
                onClick={() => handlePick('VIVIENDA PRINCIPAL (+38m)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M126,268 L576,248 L586,368 L138,388 Z"
                  fill="#86efac"
                  stroke="#15803d"
                  strokeWidth="2.5"
                />
                <text x="356" y="308" textAnchor="middle" fill="#14532d" fontSize="17" fontWeight="900">
                  VIVIENDA PRINCIPAL
                </text>
                <text x="356" y="328" textAnchor="middle" fill="#166534" fontSize="11.5" fontWeight="800">
                  Fase 2 · Cota +38,00 msnm (por encima de Anexo 01)
                </text>
                <text x="356" y="348" textAnchor="middle" fill="#166534" fontSize="10.5" fontWeight="700">
                  Talud autoestable · Cimentación zapatas y losas
                </text>
              </g>

              {/* LÍNEA RB-T1 ENTRE VIVIENDA PRINCIPAL Y ZONA D (ANEXO 01) */}
              <g
                onClick={() => handlePick('RB-T1')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M275,410 L420,378 L580,374"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <text x="442" y="382" textAnchor="middle" fill="#451a03" fontSize="9.5" fontWeight="900">
                  RB-T1 (ROCK BOLTING)
                </text>
              </g>

              {/* ================= ZONA C (ABAJO-IZQUIERDA: VIAL PROVISIONAL + M5 + M6) ================= */}
              <g
                onClick={() => handlePick('ZONA C (VIAL PROV · M5/M6)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M98,370 L180,370 L198,425 L245,425 L292,516 L265,554 C205,568 135,556 112,518 Z"
                  fill="#e7d7c1"
                  stroke="#92400e"
                  strokeWidth="2.5"
                />
                <text x="186" y="484" textAnchor="middle" fill="#b91c1c" fontSize="17" fontWeight="900">
                  ZONA C
                </text>
                <text x="186" y="504" textAnchor="middle" fill="#7c2d12" fontSize="9.5" fontWeight="800">
                  SN Vial Provisional (Rampa)
                </text>
                <text x="186" y="520" textAnchor="middle" fill="#78350f" fontSize="9.5" fontWeight="700">
                  Borde izq: SN-T6
                </text>
              </g>

              {/* ================= ZONA D (ABAJO-DERECHA: ANEXO 01 · +30m · JUNTO AL MAR) ================= */}
              <g
                onClick={() => handlePick('ZONA D · ANEXO 01 (+30m)')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M276,422 L428,390 L578,386 L576,442 L416,468 L342,512 L292,474 Z"
                  fill="#93c5fd"
                  stroke="#1d4ed8"
                  strokeWidth="2.5"
                />
                <text x="432" y="424" textAnchor="middle" fill="#1e3a8a" fontSize="15.5" fontWeight="900">
                  ZONA D · ANEXO 01
                </text>
                <text x="432" y="443" textAnchor="middle" fill="#1e40af" fontSize="10" fontWeight="800">
                  Fase 3 · Cota +30,00 m (MÁS CERCANO AL MAR)
                </text>
              </g>

              {/* PANTALLAS M5 y M6 (SEPARANDO ZONA C DE ZONA D / MOCK-UP) */}
              <g
                onClick={() => handlePick('PANTALLA M5')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M180,372 L196,426 L244,426 L290,516"
                  fill="none"
                  stroke="#f97316"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="234" y="418" textAnchor="middle" fill="#ffedd5" fontSize="10.5" fontWeight="900">
                  P M5
                </text>
              </g>
              <g
                onClick={() => handlePick('PANTALLA M6')}
                className={selectMode ? 'cursor-pointer hover:opacity-90' : ''}
              >
                <path
                  d="M262,438 L314,492"
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <rect x="274" y="476" width="38" height="16" rx="4" fill="#0f172a" opacity="0.85" />
                <text x="293" y="488" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="900">
                  P M6
                </text>
              </g>

              {/* MAR MEDITERRÁNEO (ABAJO) */}
              <rect x="16" y="572" width="648" height="36" rx="8" fill="#0284c7" />
              <text x="340" y="595" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="800" letterSpacing="1.2">
                ▼ ABAJO: MAR MEDITERRÁNEO (SUR / COTA 0,00) ▼
              </text>
            </svg>
          </div>

          {/* BOTONES RÁPIDOS DE SELECCIÓN POR CATEGORÍA */}
          <div className="space-y-3">
            {ZONAS_OBRA.map((section) => (
              <div key={section.group} className="space-y-1.5">
                <p className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                  {section.group}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {section.items.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => handlePick(item.code)}
                      disabled={!selectMode}
                      title={item.desc}
                      className={`inline-flex min-h-[40px] flex-col items-start rounded-xl border px-3 py-1.5 text-left transition ${
                        selectMode
                          ? 'border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50 active:scale-[0.98]'
                          : 'border-slate-200 bg-white cursor-default'
                      }`}
                    >
                      <span className="text-xs font-extrabold text-slate-900">{item.label}</span>
                      <span className="text-[10px] text-slate-500 leading-tight">{item.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
