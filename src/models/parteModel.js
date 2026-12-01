export const newId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

export const getTodayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatDateParts = (isoDate) => {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return { dayMonth: '--/--', year: '----', full: isoDate || '', short: '' };
  }
  const [y, m, d] = isoDate.split('-');
  return {
    dayMonth: `${d}/${m}`,
    year: y,
    full: `${d}/${m}/${y}`,
    short: `${d}/${m}/${y.slice(2)}`,
    fileSlug: `${d}-${m}-${y}`,
  };
};

export const TIPOS_PARTE = [
  {
    id: 'diario',
    label: 'Parte Diario',
    tituloPdf: 'PARTE DIARIO DE OBRA',
    descripcion: 'Subcontratas, personal/maquinaria, albaranes e incidencias',
    bloquesDefault: {
      subcontratas: true,
      albaranes: false,
      incidencias: true,
      horas: false,
      materiales: false,
      fotos: false,
      firma: false,
    },
  },
  {
    id: 'trabajo',
    label: 'Trabajo / Horas',
    tituloPdf: 'PARTE DE TRABAJO Y HORAS',
    descripcion: 'Personal propio, horas, materiales y firma',
    bloquesDefault: {
      subcontratas: false,
      albaranes: false,
      incidencias: true,
      horas: true,
      materiales: true,
      fotos: false,
      firma: true,
    },
  },
  {
    id: 'incidencia',
    label: 'Incidencia / Visita',
    tituloPdf: 'PARTE DE INCIDENCIA / VISITA',
    descripcion: 'Anotaciones, fotografías y firma rápida',
    bloquesDefault: {
      subcontratas: false,
      albaranes: false,
      incidencias: true,
      horas: false,
      materiales: false,
      fotos: true,
      firma: false,
    },
  },
  {
    id: 'entrega',
    label: 'Entrega / Albarán',
    tituloPdf: 'PARTE DE ENTREGA Y SUMINISTROS',
    descripcion: 'Albaranes recibidos, materiales y fotos',
    bloquesDefault: {
      subcontratas: false,
      albaranes: true,
      incidencias: true,
      horas: false,
      materiales: true,
      fotos: true,
      firma: false,
    },
  },
];

export const DEFAULT_SETTINGS = {
  empresaDefault: '',
  encargadoDefault: '',
  obraDefault: '',
  logoDataUrl: '',
  defaultEmail: '',
};

export const createSubcontrata = (nombre = '') => ({
  id: newId(),
  nombre,
  filas: [createFilaSubcontrata()],
});

export const createFilaSubcontrata = (nombre = '', categoria = '', descripcion = '') => ({
  id: newId(),
  nombre,
  categoria,
  descripcion,
});

export const createAlbaran = (fechaShort = '') => ({
  id: newId(),
  numero: '',
  fecha: fechaShort || formatDateParts(getTodayISO()).short,
  descripcion: '',
});

export const createHoraRow = () => ({
  id: newId(),
  persona: '',
  oficio: '',
  horas: '8',
  notas: '',
});

export const createMaterialRow = () => ({
  id: newId(),
  concepto: '',
  cantidad: '',
  unidad: 'ud',
});

export const createNewParte = (tipoId = 'diario', settings = DEFAULT_SETTINGS) => {
  const tipo = TIPOS_PARTE.find((t) => t.id === tipoId) || TIPOS_PARTE[0];
  const today = getTodayISO();
  const shortDate = formatDateParts(today).short;

  return {
    id: newId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    tipo: tipo.id,
    tituloPdf: tipo.tituloPdf,
    obra: settings.obraDefault || '',
    fecha: today,
    empresa: settings.empresaDefault || '',
    encargado: settings.encargadoDefault || '',
    bloques: { ...tipo.bloquesDefault },
    subcontratas: tipo.bloquesDefault.subcontratas ? [createSubcontrata()] : [],
    albaranes: tipo.bloquesDefault.albaranes ? [createAlbaran(shortDate)] : [],
    incidencias: tipo.id === 'diario' ? 'SIN INCIDENCIAS' : '',
    horas: tipo.bloquesDefault.horas ? [createHoraRow()] : [],
    materiales: tipo.bloquesDefault.materiales ? [createMaterialRow()] : [],
    fotos: [],
    firma: {
      dataUrl: '',
      firmante: settings.encargadoDefault || '',
    },
  };
};

export const duplicateParteForToday = (source) => {
  const today = getTodayISO();
  const shortDate = formatDateParts(today).short;

  return {
    ...source,
    id: newId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    fecha: today,
    subcontratas: (source.subcontratas || []).map((s) => ({
      ...s,
      id: newId(),
      filas: (s.filas || []).map((f) => ({
        ...f,
        id: newId(),
      })),
    })),
    // En un día nuevo los albaranes suelen cambiar, dejamos 1 fila vacía con la fecha de hoy
    albaranes: source.bloques?.albaranes ? [createAlbaran(shortDate)] : [],
    horas: (source.horas || []).map((h) => ({ ...h, id: newId() })),
    materiales: [],
    fotos: [],
    firma: {
      dataUrl: '',
      firmante: source.firma?.firmante || source.encargado || '',
    },
    incidencias: source.tipo === 'diario' ? 'SIN INCIDENCIAS' : '',
  };
};

export const createSampleParte = () => {
  const today = getTodayISO();
  const shortDate = formatDateParts(today).short;

  return {
    id: newId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    tipo: 'diario',
    tituloPdf: 'PARTE DIARIO DE OBRA',
    obra: 'Reforma Integral Villa Cala Tarida (Ejemplo)',
    fecha: today,
    empresa: 'Construcciones M-IA Demo S.L.',
    encargado: 'Michel Soler',
    bloques: {
      subcontratas: true,
      albaranes: true,
      incidencias: true,
      horas: true,
      materiales: false,
      fotos: false,
      firma: false,
    },
    subcontratas: [
      {
        id: newId(),
        nombre: 'Estructuras y Albañilería Mediterráneo',
        filas: [
          createFilaSubcontrata('Carlos Ruiz', 'Oficial 1ª', 'Replanteo y levantamiento de tabiquería en planta baja (Zona B)'),
          createFilaSubcontrata('David Torres', 'Peón especialista', 'Amasado, acopio de ladrillo hueco doble y limpieza de tajos'),
        ],
      },
      {
        id: newId(),
        nombre: 'Instalaciones Eléctricas Pitiusas',
        filas: [
          createFilaSubcontrata('Laura Marí', 'Electricista', 'Tendido de corrugado y cajas de registro en salón y cocina'),
        ],
      },
    ],
    albaranes: [
      {
        id: newId(),
        numero: 'ALB-2026-0418',
        fecha: shortDate,
        descripcion: '4 palets de ladrillo hueco doble + 25 sacos de mortero M-7,5',
      },
    ],
    incidencias: 'Jornada sin incidencias. Se coordina entrada de hormigonera para mañana a las 08:30h.',
    horas: [
      { id: newId(), persona: 'Carlos Ruiz', oficio: 'Oficial 1ª', horas: '8', notas: 'Tabiquería salón' },
      { id: newId(), persona: 'David Torres', oficio: 'Peón', horas: '8', notas: 'Acopio y apoyo' },
    ],
    materiales: [],
    fotos: [],
    firma: {
      dataUrl: '',
      firmante: 'Michel Soler',
    },
  };
};

export const extractSuggestions = (partes = []) => {
  const obras = new Set();
  const empresas = new Set();
  const encargados = new Set();
  const subcontratas = new Set();
  const personas = new Set();

  for (const p of partes) {
    if (p.obra?.trim()) obras.add(p.obra.trim());
    if (p.empresa?.trim()) empresas.add(p.empresa.trim());
    if (p.encargado?.trim()) encargados.add(p.encargado.trim());
    for (const s of p.subcontratas || []) {
      if (s.nombre?.trim()) subcontratas.add(s.nombre.trim());
      for (const f of s.filas || []) {
        if (f.nombre?.trim()) personas.add(f.nombre.trim());
      }
    }
    for (const h of p.horas || []) {
      if (h.persona?.trim()) personas.add(h.persona.trim());
    }
  }

  return {
    obras: Array.from(obras).sort(),
    empresas: Array.from(empresas).sort(),
    encargados: Array.from(encargados).sort(),
    subcontratas: Array.from(subcontratas).sort(),
    personas: Array.from(personas).sort(),
  };
};
