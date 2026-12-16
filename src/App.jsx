import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import {
  Home,
  ListOrdered,
  CalendarCheck,
  PieChart,
  Plus,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  Copy,
  Trash2,
  Edit3,
  Download,
  Upload,
  LogOut,
  LogIn,
  ShieldCheck,
  Sparkles,
  Wallet,
  TrendingDown,
  Calendar,
  X,
  Check,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  Repeat,
  Bot,
  Send,
  Zap,
  CalendarClock,
  Lightbulb,
  CreditCard,
  Calculator,
  HardDrive,
  Cloud,
  Flame,
  HandCoins,
  PlayCircle
} from 'lucide-react';

// ============================================================================
// DETECCIÓN DE ENTORNO Y CONFIGURACIÓN DE FIREBASE HÍBRIDO
// ============================================================================
function isPreviewOrSandboxedDomain() {
  if (typeof window === 'undefined') return true;
  const proto = window.location.protocol || '';
  const host = window.location.hostname || '';
  return (
    proto === 'blob:' ||
    proto === 'file:' ||
    host === '' ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('googleusercontent.com') ||
    host.includes('webcontainer')
  );
}

const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
        apiKey: 'AIzaSyAYdyKXIJekc5GvJbY61GeRFiN7YAHjyzc',
        authDomain: 'control-quincenal-167bb.firebaseapp.com',
        projectId: 'control-quincenal-167bb'
      };

const hasRealFirebaseConfig =
  firebaseConfig &&
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'AIzaSyAYdyKXIJekc5GvJbY61GeRFiN7YAHjyzc' &&
  !isPreviewOrSandboxedDomain();

let app = null;
let auth = null;
let db = null;

try {
  if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'demo-key') {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (e) {
  // Silencioso: si falla inicialización, opera 100% en almacenamiento local
}

const appId = typeof __app_id !== 'undefined' ? __app_id : 'control-quincenal-mx';

// ============================================================================
// CLAVES DE ALMACENAMIENTO LOCAL (FUNCIONA AL INSTANTE EN VISTA PREVIA)
// ============================================================================
const LS_KEYS = {
  movimientos: 'cq_movimientos_v2',
  categorias: 'cq_categorias_v2',
  suscripciones: 'cq_suscripciones_v2',
  pagosFijos: 'cq_plan_v2',
  deudas: 'cq_deudas_v2'
};

function readLS(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeLS(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignorar si la cuota de almacenamiento está llena
  }
}

// ============================================================================
// CONSTANTES Y DATOS INICIALES (SIN MOVIMIENTOS INVENTADOS)
// ============================================================================
const DEFAULT_CATEGORIES = [
  { id: 'cat_comida', nombre: 'Comida', limiteCentavos: 0, color: '#f97316', orden: 0 },
  { id: 'cat_transporte', nombre: 'Transporte', limiteCentavos: 0, color: '#3b82f6', orden: 1 },
  { id: 'cat_familia', nombre: 'Familia y pareja', limiteCentavos: 0, color: '#ec4899', orden: 2 },
  { id: 'cat_suscripciones', nombre: 'Suscripciones', limiteCentavos: 0, color: '#8b5cf6', orden: 3 },
  { id: 'cat_salud', nombre: 'Salud y gym', limiteCentavos: 0, color: '#10b981', orden: 4 },
  { id: 'cat_celular', nombre: 'Celular', limiteCentavos: 0, color: '#06b6d4', orden: 5 },
  { id: 'cat_deudas', nombre: 'Deudas', limiteCentavos: 0, color: '#ef4444', orden: 6 },
  { id: 'cat_regalos', nombre: 'Regalos', limiteCentavos: 0, color: '#eab308', orden: 7 },
  { id: 'cat_personal', nombre: 'Personal', limiteCentavos: 0, color: '#6366f1', orden: 8 },
  { id: 'cat_otros', nombre: 'Otros', limiteCentavos: 0, color: '#64748b', orden: 9 }
];

function buildInitialSubscriptions() {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const d = today.getDate();

  let targetYear = y;
  let targetMonth = m;
  if (d > 15) {
    targetMonth += 1;
    if (targetMonth > 11) {
      targetMonth = 0;
      targetYear += 1;
    }
  }
  const proximo15 = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-15`;

  return [
    {
      id: 'sub_gym_smartfit',
      nombre: 'Gym (Smart Fit)',
      montoCentavos: 42900,
      tipoServicio: 'suscripcion',
      tipoCiclo: 'dia_mes',
      diaCobro: 15,
      cadaDias: 30,
      proximoCobro: proximo15,
      categoria: 'Salud y gym',
      metodoPago: 'Débito',
      activa: true,
      orden: 1
    },
    {
      id: 'sub_apple',
      nombre: 'Apple',
      montoCentavos: 32800,
      tipoServicio: 'suscripcion',
      tipoCiclo: 'dia_mes',
      diaCobro: 15,
      cadaDias: 30,
      proximoCobro: proximo15,
      categoria: 'Suscripciones',
      metodoPago: 'Débito',
      activa: true,
      orden: 2
    },
    {
      id: 'sub_google_one',
      nombre: 'Google One',
      montoCentavos: 9900,
      tipoServicio: 'suscripcion',
      tipoCiclo: 'dia_mes',
      diaCobro: 15,
      cadaDias: 30,
      proximoCobro: proximo15,
      categoria: 'Suscripciones',
      metodoPago: 'Débito',
      activa: true,
      orden: 3
    }
  ];
}

const PAYMENT_METHODS = [
  'Débito',
  'Efectivo',
  'Transferencia',
  'Préstamo conocido'
];

const MESES_CORTOS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

// ============================================================================
// UTILIDADES DE DINERO (ARITMÉTICA ENTERA EN CENTAVOS) Y FECHAS QUINCENALES
// ============================================================================
function pesosToCentavos(valorStr) {
  if (typeof valorStr === 'number') {
    return Math.round(valorStr * 100);
  }
  const limpio = String(valorStr || '')
    .replace(/[^0-9.-]/g, '')
    .trim();
  const num = parseFloat(limpio);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

function formatMXN(centavos, showPlus = false) {
  const safe = Number.isFinite(centavos) ? Math.round(centavos) : 0;
  const isNeg = safe < 0;
  const absPesos = Math.round(Math.abs(safe)) / 100;
  const formatted = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absPesos);

  if (isNeg) return `-${formatted}`;
  if (showPlus && safe > 0) return `+${formatted}`;
  return formatted;
}

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getLastDayOfMonth(year, monthIndex0) {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function getQuincenaFromDate(dateStr) {
  const base =
    dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? new Date(`${dateStr}T12:00:00`)
      : new Date();
  const year = base.getFullYear();
  const month = base.getMonth();
  const day = base.getDate();
  const half = day <= 15 ? 1 : 2;
  return { year, month, half };
}

function getQuincenaKey({ year, month, half }) {
  return `${year}-${String(month + 1).padStart(2, '0')}-Q${half}`;
}

function getQuincenaBounds({ year, month, half }) {
  const mm = String(month + 1).padStart(2, '0');
  if (half === 1) {
    return {
      startStr: `${year}-${mm}-01`,
      endStr: `${year}-${mm}-15`,
      startDay: 1,
      endDay: 15,
      label: `1 - 15 ${MESES_CORTOS[month]} ${year}`,
      corteLabel: `15 ${MESES_CORTOS[month]}`
    };
  } else {
    const lastDay = getLastDayOfMonth(year, month);
    return {
      startStr: `${year}-${mm}-16`,
      endStr: `${year}-${mm}-${String(lastDay).padStart(2, '0')}`,
      startDay: 16,
      endDay: lastDay,
      label: `16 - ${lastDay} ${MESES_CORTOS[month]} ${year}`,
      corteLabel: `${lastDay} ${MESES_CORTOS[month]}`
    };
  }
}

function stepQuincena(q, delta) {
  let { year, month, half } = q;
  if (delta > 0) {
    if (half === 1) {
      half = 2;
    } else {
      half = 1;
      month += 1;
      if (month > 11) {
        month = 0;
        year += 1;
      }
    }
  } else if (delta < 0) {
    if (half === 2) {
      half = 1;
    } else {
      half = 2;
      month -= 1;
      if (month < 0) {
        month = 11;
        year -= 1;
      }
    }
  }
  return { year, month, half };
}

function formatFechaCorta(fechaStr) {
  if (!fechaStr) return 'Sin fecha';
  const match = fechaStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return fechaStr;
  const [, y, m, d] = match;
  const mesIdx = parseInt(m, 10) - 1;
  return `${parseInt(d, 10)} ${MESES_CORTOS[mesIdx] || m} ${y}`;
}

function daysBetween(dateStrA, dateStrB) {
  const a = new Date(`${dateStrA}T12:00:00`);
  const b = new Date(`${dateStrB}T12:00:00`);
  const diffMs = Math.abs(a.getTime() - b.getTime());
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function signedDaysUntil(fromStr, targetStr) {
  if (!fromStr || !targetStr) return 999;
  const a = new Date(`${fromStr}T12:00:00`);
  const b = new Date(`${targetStr}T12:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

function computeNextBillingDate(sub) {
  const baseStr =
    sub.proximoCobro && /^\d{4}-\d{2}-\d{2}$/.test(sub.proximoCobro)
      ? sub.proximoCobro
      : getTodayStr();
  const baseDate = new Date(`${baseStr}T12:00:00`);

  if (sub.tipoCiclo === 'cada_n_dias') {
    const stepDays = Math.max(1, parseInt(sub.cadaDias, 10) || 30);
    baseDate.setDate(baseDate.getDate() + stepDays);
    const y = baseDate.getFullYear();
    const m = String(baseDate.getMonth() + 1).padStart(2, '0');
    const d = String(baseDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } else {
    let nextYear = baseDate.getFullYear();
    let nextMonth = baseDate.getMonth() + 1;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    const desiredDay = Math.min(31, Math.max(1, parseInt(sub.diaCobro, 10) || 15));
    const maxDayInNextMonth = getLastDayOfMonth(nextYear, nextMonth);
    const actualDay = Math.min(desiredDay, maxDayInNextMonth);
    return `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(actualDay).padStart(2, '0')}`;
  }
}

function addMonthsLabel(monthsCount) {
  const d = new Date();
  d.setMonth(d.getMonth() + Math.max(0, Math.ceil(monthsCount)));
  return `${MESES_CORTOS[d.getMonth()]} ${d.getFullYear()}`;
}

function generateLocalId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================
export default function App() {
  // --- Estado de Autenticación y Modo Híbrido ---
  const [user, setUser] = useState(null);
  const [cloudActive, setCloudActive] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // --- Navegación y Quincena Activa ---
  const [activeTab, setActiveTab] = useState('inicio'); // 'inicio' | 'movimientos' | 'suscripciones' | 'deudas' | 'plan' | 'presupuestos'
  const [selectedQuincena, setSelectedQuincena] = useState(() =>
    getQuincenaFromDate(getTodayStr())
  );

  // --- Estado de Datos (Inicializado desde localStorage para carga instantánea sin errores) ---
  const [movimientos, setMovimientos] = useState(() => readLS(LS_KEYS.movimientos, []));
  const [suscripciones, setSuscripciones] = useState(() => {
    const saved = readLS(LS_KEYS.suscripciones, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    const iniciales = buildInitialSubscriptions();
    writeLS(LS_KEYS.suscripciones, iniciales);
    return iniciales;
  });
  const [pagosFijos, setPagosFijos] = useState(() => readLS(LS_KEYS.pagosFijos, []));
  const [deudas, setDeudas] = useState(() => readLS(LS_KEYS.deudas, []));
  const [categorias, setCategorias] = useState(() => {
    const saved = readLS(LS_KEYS.categorias, null);
    if (Array.isArray(saved) && saved.length > 0) return saved;
    writeLS(LS_KEYS.categorias, DEFAULT_CATEGORIES);
    return DEFAULT_CATEGORIES;
  });

  // --- Modales y Notificaciones ---
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [editingMovimiento, setEditingMovimiento] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  // Persistir automáticamente en localStorage cada vez que cambie el estado local
  useEffect(() => {
    writeLS(LS_KEYS.movimientos, movimientos);
  }, [movimientos]);

  useEffect(() => {
    writeLS(LS_KEYS.suscripciones, suscripciones);
  }, [suscripciones]);

  useEffect(() => {
    writeLS(LS_KEYS.pagosFijos, pagosFijos);
  }, [pagosFijos]);

  useEffect(() => {
    writeLS(LS_KEYS.deudas, deudas);
  }, [deudas]);

  useEffect(() => {
    writeLS(LS_KEYS.categorias, categorias);
  }, [categorias]);

  // ==========================================================================
  // 1. INICIALIZACIÓN DE AUTH (SOLO SI EL DOMINIO Y CONFIG SON REALES)
  // ==========================================================================
  useEffect(() => {
    if (!hasRealFirebaseConfig || !auth) {
      setCloudActive(false);
      setAuthReady(true);
      return;
    }

    let mounted = true;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch {
        // Silencioso: si el entorno bloquea Auth, seguimos en Modo Local sin errores
        if (mounted) setCloudActive(false);
      } finally {
        if (mounted) setAuthReady(true);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!mounted) return;
      setUser(currentUser);
      setCloudActive(Boolean(currentUser && !currentUser.isAnonymous));
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // ==========================================================================
  // 2. SINCRONIZACIÓN CON FIRESTORE (CUANDO ESTÁ DESPLEGADO EN DOMINIO AUTORIZADO)
  // ==========================================================================
  useEffect(() => {
    if (!cloudActive || !user || !db) return;

    const uid = user.uid;
    const movRef = collection(db, 'artifacts', appId, 'users', uid, 'movimientos');
    const subsRef = collection(db, 'artifacts', appId, 'users', uid, 'suscripciones');
    const fijosRef = collection(db, 'artifacts', appId, 'users', uid, 'pagos_fijos');
    const deudasRef = collection(db, 'artifacts', appId, 'users', uid, 'deudas');
    const catsRef = collection(db, 'artifacts', appId, 'users', uid, 'categorias');

    const handleFirestoreError = () => {
      // Si Firestore rechaza por permisos en algún entorno, degradar limpiamente a Modo Local
      setCloudActive(false);
    };

    const unsubMov = onSnapshot(
      movRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setMovimientos(list);
      },
      handleFirestoreError
    );

    const unsubSubs = onSnapshot(
      subsRef,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) =>
              (a.proximoCobro || '9999-99-99').localeCompare(b.proximoCobro || '9999-99-99')
            );
          setSuscripciones(list);
        }
      },
      handleFirestoreError
    );

    const unsubFijos = onSnapshot(
      fijosRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPagosFijos(list);
      },
      handleFirestoreError
    );

    const unsubDeudas = onSnapshot(
      deudasRef,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setDeudas(list);
      },
      handleFirestoreError
    );

    const unsubCats = onSnapshot(
      catsRef,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99));
          setCategorias(list);
        }
      },
      handleFirestoreError
    );

    return () => {
      unsubMov();
      unsubSubs();
      unsubFijos();
      unsubDeudas();
      unsubCats();
    };
  }, [cloudActive, user]);

  // ==========================================================================
  // ACCIONES DE SINCRONIZACIÓN CON GOOGLE (PARA VERCEL / DOMINIOS AUTORIZADOS)
  // ==========================================================================
  const handleGoogleSync = async () => {
    if (!hasRealFirebaseConfig || !auth) {
      showToast(
        'Estás en Modo Local de vista previa. Tus datos se guardan aquí y puedes exportarlos en CSV.',
        'info'
      );
      return;
    }

    setAuthLoading(true);
    try {
      const localMovsSnapshot = [...movimientos];
      const localSubsSnapshot = [...suscripciones];
      const localFijosSnapshot = [...pagosFijos];
      const localDeudasSnapshot = [...deudas];
      const localCatsSnapshot = [...categorias];

      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const signedUser = cred.user;

      if (signedUser && db) {
        // Migrar datos locales a la nube sin duplicar usando IDs deterministas
        const batch = writeBatch(db);
        const uid = signedUser.uid;

        localMovsSnapshot.forEach((m) => {
          const ref = doc(db, 'artifacts', appId, 'users', uid, 'movimientos', m.id);
          batch.set(ref, m, { merge: true });
        });
        localSubsSnapshot.forEach((s) => {
          const ref = doc(db, 'artifacts', appId, 'users', uid, 'suscripciones', s.id);
          batch.set(ref, s, { merge: true });
        });
        localFijosSnapshot.forEach((f) => {
          const ref = doc(db, 'artifacts', appId, 'users', uid, 'pagos_fijos', f.id);
          batch.set(ref, f, { merge: true });
        });
        localDeudasSnapshot.forEach((d) => {
          const ref = doc(db, 'artifacts', appId, 'users', uid, 'deudas', d.id);
          batch.set(ref, d, { merge: true });
        });
        localCatsSnapshot.forEach((c) => {
          const ref = doc(db, 'artifacts', appId, 'users', uid, 'categorias', c.id);
          batch.set(ref, c, { merge: true });
        });

        await batch.commit();
        setCloudActive(true);
        showToast('Cuenta conectada y datos locales sincronizados en la nube');
      }
    } catch {
      setCloudActive(false);
      showToast(
        'Este dominio temporal no permite ventanas de Google; seguimos guardando en Modo Local.',
        'info'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (auth) await signOut(auth);
      setCloudActive(false);
      showToast('Cambiado a Modo Local');
    } catch {
      setCloudActive(false);
    }
  };

  // ==========================================================================
  // CÁLCULOS EXACTOS AL CENTAVO DE LA QUINCENA ACTIVA
  // ==========================================================================
  const todayStr = getTodayStr();
  const currentActualQuincena = useMemo(() => getQuincenaFromDate(todayStr), [todayStr]);
  const isCurrentQuincena =
    getQuincenaKey(selectedQuincena) === getQuincenaKey(currentActualQuincena);
  const bounds = useMemo(() => getQuincenaBounds(selectedQuincena), [selectedQuincena]);
  const quincenaKey = useMemo(() => getQuincenaKey(selectedQuincena), [selectedQuincena]);

  const movimientosQuincena = useMemo(() => {
    return movimientos
      .filter((m) => {
        if (!m.fecha || m.fecha.trim() === '') {
          return isCurrentQuincena;
        }
        return m.fecha >= bounds.startStr && m.fecha <= bounds.endStr;
      })
      .sort((a, b) => {
        const fa = a.fecha || '9999-99-99';
        const fb = b.fecha || '9999-99-99';
        if (fa !== fb) return fb.localeCompare(fa);
        return (b.creadoEn || 0) - (a.creadoEn || 0);
      });
  }, [movimientos, bounds, isCurrentQuincena]);

  const suscripcionesPendientesQuincena = useMemo(() => {
    return suscripciones.filter((sub) => {
      if (sub.activa === false || !sub.proximoCobro) return false;
      const caeEnQuincena =
        sub.proximoCobro >= bounds.startStr && sub.proximoCobro <= bounds.endStr;
      if (!caeEnQuincena) return false;

      const yaRegistradaEnMovimientos = movimientosQuincena.some(
        (m) =>
          m.subId === sub.id ||
          (m.tipo === 'gasto' &&
            m.montoCentavos === sub.montoCentavos &&
            (m.concepto || '').trim().toLowerCase() === (sub.nombre || '').trim().toLowerCase())
      );
      return !yaRegistradaEnMovimientos;
    });
  }, [suscripciones, bounds, movimientosQuincena]);

  const resumen = useMemo(() => {
    let ingresosCobrados = 0;
    let ingresosPendientes = 0;
    let gastadoReal = 0;
    let pagosPendientesMovs = 0;

    for (const m of movimientosQuincena) {
      const monto = Math.round(Number(m.montoCentavos) || 0);
      if (m.tipo === 'ingreso') {
        if (m.estado === 'sucedio') ingresosCobrados += monto;
        else ingresosPendientes += monto;
      } else {
        if (m.estado === 'sucedio') gastadoReal += monto;
        else pagosPendientesMovs += monto;
      }
    }

    const suscripcionesPorCobrar = suscripcionesPendientesQuincena.reduce(
      (acc, s) => acc + Math.round(Number(s.montoCentavos) || 0),
      0
    );

    const pagosPendientes = pagosPendientesMovs + suscripcionesPorCobrar;
    const totalIngresosQuincena = ingresosCobrados + ingresosPendientes;
    const disponibleRealHoy = ingresosCobrados - gastadoReal;
    const disponibleDespuesPendientes = disponibleRealHoy - pagosPendientes;

    let diasRestantes = 1;
    if (isCurrentQuincena) {
      const hoyDate = new Date(`${todayStr}T12:00:00`);
      const finDate = new Date(`${bounds.endStr}T12:00:00`);
      const diff = Math.floor((finDate - hoyDate) / (1000 * 60 * 60 * 24)) + 1;
      diasRestantes = Math.max(1, diff);
    } else {
      diasRestantes = Math.max(1, bounds.endDay - bounds.startDay + 1);
    }

    const gastoDiarioSugerido =
      disponibleDespuesPendientes > 0
        ? Math.floor(disponibleDespuesPendientes / diasRestantes)
        : 0;

    const baseIngresos = totalIngresosQuincena > 0 ? totalIngresosQuincena : ingresosCobrados;
    const ratio =
      baseIngresos > 0
        ? disponibleDespuesPendientes / baseIngresos
        : disponibleDespuesPendientes > 0
        ? 1
        : 0;

    let semaforo = {
      color: 'emerald',
      titulo: 'Vas con margen',
      descripcion: 'Tu disponible cubre tus pendientes y suscripciones próximas.'
    };

    if (totalIngresosQuincena === 0 && gastadoReal === 0 && pagosPendientes === 0) {
      semaforo = {
        color: 'slate',
        titulo: 'Quincena lista para empezar',
        descripcion: 'Registra tu quincena o carga tus pagos fijos para ver tu margen.'
      };
    } else if (disponibleDespuesPendientes < 0 || (baseIngresos > 0 && ratio < 0.1)) {
      semaforo = {
        color: 'rose',
        titulo:
          disponibleDespuesPendientes < 0
            ? 'Alerta: déficit en quincena'
            : 'Presupuesto muy ajustado',
        descripcion:
          disponibleDespuesPendientes < 0
            ? 'Tus gastos, pendientes y suscripciones superan tus ingresos cobrados.'
            : 'Te queda menos del 10% de margen para el resto de la quincena.'
      };
    } else if (baseIngresos > 0 && ratio <= 0.25) {
      semaforo = {
        color: 'amber',
        titulo: 'Cuidado con el ritmo',
        descripcion: 'Tienes entre 10% y 25% libre. Cuida los gastos hormiga.'
      };
    }

    return {
      ingresosCobrados,
      ingresosPendientes,
      totalIngresosQuincena,
      gastadoReal,
      pagosPendientesMovs,
      suscripcionesPorCobrar,
      pagosPendientes,
      disponibleRealHoy,
      disponibleDespuesPendientes,
      diasRestantes,
      gastoDiarioSugerido,
      semaforo
    };
  }, [movimientosQuincena, suscripcionesPendientesQuincena, isCurrentQuincena, todayStr, bounds]);

  const gastoPorCategoria = useMemo(() => {
    const map = {};
    for (const m of movimientosQuincena) {
      if (m.tipo !== 'gasto') continue;
      const cat = m.categoria || 'Otros';
      if (!map[cat]) {
        map[cat] = { sucedido: 0, pendiente: 0, total: 0 };
      }
      const monto = Math.round(Number(m.montoCentavos) || 0);
      if (m.estado === 'sucedio') map[cat].sucedido += monto;
      else map[cat].pendiente += monto;
      map[cat].total += monto;
    }
    return map;
  }, [movimientosQuincena]);

  // ==========================================================================
  // DETECTOR DE ANOMALÍAS (ALERTAS INTELIGENTES)
  // ==========================================================================
  const alertasInteligentes = useMemo(() => {
    const alertas = [];

    // 1. Pagos sin fecha
    const sinFecha = movimientos.filter((m) => !m.fecha || m.fecha.trim() === '');
    if (sinFecha.length > 0) {
      alertas.push({
        id: 'sin-fecha',
        tipo: 'warning',
        titulo: `${sinFecha.length} ${sinFecha.length === 1 ? 'pago sin fecha' : 'pagos sin fecha'}`,
        detalle: `Ej. "${sinFecha[0].concepto}" (${formatMXN(sinFecha[0].montoCentavos)}). Asígnale fecha para ubicarlo en su quincena.`,
        accionLabel: 'Revisar',
        onAction: () => setActiveTab('movimientos')
      });
    }

    // 2. Fechas raras
    const hoyObj = new Date(`${todayStr}T12:00:00`);
    const fechasRaras = movimientos.filter((m) => {
      if (!m.fecha || !m.creadoEn) return false;
      const creadoDate = new Date(m.creadoEn);
      const fechaMov = new Date(`${m.fecha}T12:00:00`);
      if (isNaN(fechaMov.getTime())) return true;
      const creadoReciente = Math.abs(hoyObj - creadoDate) < 7 * 24 * 60 * 60 * 1000;
      const diffConCreacion = Math.abs(fechaMov - creadoDate) / (1000 * 60 * 60 * 24);
      return creadoReciente && diffConCreacion > 45;
    });

    if (fechasRaras.length > 0) {
      const ej = fechasRaras[0];
      alertas.push({
        id: 'fecha-rara',
        tipo: 'warning',
        titulo: 'Posible fecha equivocada',
        detalle: `"${ej.concepto}" tiene fecha ${formatFechaCorta(ej.fecha)}, fuera de la quincena actual.`,
        accionLabel: 'Corregir',
        onAction: () => {
          setEditingMovimiento(ej);
          setQuickModalOpen(true);
        }
      });
    }

    // 3. Posibles duplicados
    const duplicados = [];
    for (let i = 0; i < movimientosQuincena.length; i++) {
      for (let j = i + 1; j < movimientosQuincena.length; j++) {
        const a = movimientosQuincena[i];
        const b = movimientosQuincena[j];
        if (a.tipo !== b.tipo || a.montoCentavos !== b.montoCentavos) continue;
        const cA = (a.concepto || '').trim().toLowerCase();
        const cB = (b.concepto || '').trim().toLowerCase();
        const similar = cA === cB || (cA.length > 3 && (cA.includes(cB) || cB.includes(cA)));
        if (!similar) continue;
        const closeDates = !a.fecha || !b.fecha || daysBetween(a.fecha, b.fecha) <= 3;
        if (closeDates) duplicados.push([a, b]);
      }
    }

    if (duplicados.length > 0) {
      const [dupA] = duplicados[0];
      alertas.push({
        id: 'posible-duplicado',
        tipo: 'info',
        titulo: 'Posible movimiento duplicado',
        detalle: `"${dupA.concepto}" por ${formatMXN(dupA.montoCentavos)} aparece más de una vez en días cercanos.`,
        accionLabel: 'Ver lista',
        onAction: () => setActiveTab('movimientos')
      });
    }

    // 4. Presupuestos al 80% y 100%
    for (const cat of categorias) {
      if (!cat.limiteCentavos || cat.limiteCentavos <= 0) continue;
      const gastadoCat = gastoPorCategoria[cat.nombre]?.total || 0;
      const pct = Math.round((gastadoCat / cat.limiteCentavos) * 100);
      if (pct >= 100) {
        alertas.push({
          id: `budget-100-${cat.id}`,
          tipo: 'danger',
          titulo: `Límite excedido en ${cat.nombre} (${pct}%)`,
          detalle: `Llevas ${formatMXN(gastadoCat)} de ${formatMXN(cat.limiteCentavos)} presupuestados.`,
          accionLabel: 'Ver presupuestos',
          onAction: () => setActiveTab('presupuestos')
        });
      } else if (pct >= 80) {
        alertas.push({
          id: `budget-80-${cat.id}`,
          tipo: 'warning',
          titulo: `${cat.nombre} al ${pct}% de su límite`,
          detalle: `Te quedan ${formatMXN(cat.limiteCentavos - gastadoCat)} disponibles en esta categoría.`,
          accionLabel: 'Ver presupuestos',
          onAction: () => setActiveTab('presupuestos')
        });
      }
    }

    // 5. Suscripciones próximas <= 5 días
    const subsProximas = suscripciones.filter((s) => {
      if (s.activa === false || !s.proximoCobro) return false;
      return signedDaysUntil(todayStr, s.proximoCobro) <= 5;
    });
    if (subsProximas.length > 0) {
      const totalProx = subsProximas.reduce((acc, s) => acc + (s.montoCentavos || 0), 0);
      const vencidas = subsProximas.filter((s) => signedDaysUntil(todayStr, s.proximoCobro) < 0);
      alertas.push({
        id: 'subs-proximas',
        tipo: vencidas.length > 0 ? 'danger' : 'warning',
        titulo:
          vencidas.length > 0
            ? `${vencidas.length} ${vencidas.length === 1 ? 'suscripción vencida' : 'suscripciones vencidas'} por registrar`
            : `${subsProximas.length} ${subsProximas.length === 1 ? 'cobro próximo' : 'cobros próximos'} (${formatMXN(totalProx)})`,
        detalle: `${subsProximas.map((s) => `${s.nombre} (${formatMXN(s.montoCentavos)})`).join(', ')}.`,
        accionLabel: 'Ir a Suscripciones',
        onAction: () => setActiveTab('suscripciones')
      });
    }

    return alertas;
  }, [movimientos, movimientosQuincena, categorias, gastoPorCategoria, suscripciones, todayStr]);

  // ==========================================================================
  // DIAGNÓSTICOS PROACTIVOS IA (ESTILO DIGITT)
  // ==========================================================================
  const digittInsights = useMemo(() => {
    const insights = [];

    const hormigaCats = new Set(['Comida', 'Transporte', 'Personal', 'Otros']);
    const gastosHormiga = movimientosQuincena.filter(
      (m) =>
        m.tipo === 'gasto' &&
        m.estado === 'sucedio' &&
        m.montoCentavos > 0 &&
        m.montoCentavos <= 15000 &&
        hormigaCats.has(m.categoria)
    );
    const totalHormiga = gastosHormiga.reduce((acc, m) => acc + m.montoCentavos, 0);
    if (gastosHormiga.length >= 3 || totalHormiga >= 25000) {
      insights.push({
        id: 'hormiga',
        badge: 'Gastos hormiga',
        color: 'amber',
        titulo: `Llevas ${formatMXN(totalHormiga)} en ${gastosHormiga.length} compras pequeñas`,
        mensaje: `Compras de $150 o menos (desayunos, pan, transporte) ya suman ${formatMXN(totalHormiga)}. Reducir 2 al día libera ~${formatMXN(
          Math.round((totalHormiga / Math.max(1, gastosHormiga.length)) * 6)
        )} esta quincena.`
      });
    }

    const comisionesQuincena = movimientosQuincena.filter(
      (m) =>
        m.tipo === 'ingreso' &&
        m.estado === 'sucedio' &&
        ((m.concepto || '').toLowerCase().includes('comisi') ||
          (m.montoCentavos >= 140000 &&
            m.montoCentavos <= 160000 &&
            !(m.concepto || '').toLowerCase().includes('quincena')))
    );
    if (comisionesQuincena.length > 0 && resumen.disponibleDespuesPendientes > 50000) {
      const totalComisiones = comisionesQuincena.reduce((acc, m) => acc + m.montoCentavos, 0);
      const abonoDeudaSugerido = Math.min(
        Math.round(totalComisiones * 0.3),
        Math.round(resumen.disponibleDespuesPendientes * 0.5)
      );
      if (abonoDeudaSugerido >= 10000) {
        insights.push({
          id: 'estrategia-comision',
          badge: 'Estrategia Digitt',
          color: 'emerald',
          titulo: `Potencia tus ${formatMXN(totalComisiones)} en comisiones`,
          mensaje: `Como ya cubres tus gastos fijos, apartar ${formatMXN(abonoDeudaSugerido)} (30% de tus comisiones) directo a tu refinanciamiento TDC o préstamos reduce meses de deuda sin apretar tu quincena.`
        });
      }
    }

    const totalDeudasActivas = deudas.reduce((acc, d) => acc + Math.max(0, d.saldoActualCentavos || 0), 0);
    if (totalDeudasActivas > 0) {
      insights.push({
        id: 'deudas-resumen',
        badge: 'Radar de deudas',
        color: 'indigo',
        titulo: `Saldo total por liquidar: ${formatMXN(totalDeudasActivas)}`,
        mensaje: `Usa el simulador en la pestaña Deudas para calcular cuánto tiempo te ahorras abonando $500 o $1,500 extra de tus comisiones.`
      });
    }

    const totalMensualSubs = suscripciones
      .filter((s) => s.activa !== false)
      .reduce((acc, s) => {
        if (s.tipoCiclo === 'cada_n_dias') {
          const dias = Math.max(1, parseInt(s.cadaDias, 10) || 30);
          return acc + Math.round((s.montoCentavos * 30) / dias);
        }
        return acc + (s.montoCentavos || 0);
      }, 0);

    if (totalMensualSubs > 0) {
      const pctIngresoFijo = ((totalMensualSubs / 1400000) * 100).toFixed(1);
      insights.push({
        id: 'peso-subs',
        badge: 'Suscripciones',
        color: 'sky',
        titulo: `Suscripciones activas: ${formatMXN(totalMensualSubs)} / mes`,
        mensaje: `Representan el ${pctIngresoFijo}% de tu ingreso base mensual ($14,000). Recuerda que el día 15 se concentran tus cargos fijos.`
      });
    }

    return insights;
  }, [movimientosQuincena, suscripciones, deudas, resumen]);

  // ==========================================================================
  // OPERACIONES HÍBRIDAS (ESTADO LOCAL INMEDIATO + FIRESTORE SI ESTÁ CONECTADO)
  // ==========================================================================
  const syncDocToCloud = async (subcollection, docId, data) => {
    if (!cloudActive || !user || !db) return;
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'users', user.uid, subcollection, docId),
        data,
        { merge: true }
      );
    } catch {
      // Silencioso: ya quedó guardado localmente
    }
  };

  const deleteDocFromCloud = async (subcollection, docId) => {
    if (!cloudActive || !user || !db) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, subcollection, docId));
    } catch {
      // Silencioso
    }
  };

  const saveMovimiento = async (payload, existingId = null) => {
    if (existingId) {
      const updatedFields = { ...payload, actualizadoEn: Date.now() };
      setMovimientos((prev) =>
        prev.map((m) => (m.id === existingId ? { ...m, ...updatedFields } : m))
      );
      showToast('Movimiento actualizado');
      await syncDocToCloud('movimientos', existingId, updatedFields);
    } else {
      const newId = generateLocalId('mov');
      const newDoc = {
        id: newId,
        ...payload,
        creadoEn: Date.now()
      };
      setMovimientos((prev) => [newDoc, ...prev]);
      showToast(payload.tipo === 'ingreso' ? 'Ingreso guardado' : 'Gasto registrado');
      await syncDocToCloud('movimientos', newId, newDoc);
    }
  };

  const handlePagarSuscripcion = async (sub) => {
    const siguienteFecha = computeNextBillingDate(sub);
    const newMovId = generateLocalId('mov');
    const newMov = {
      id: newMovId,
      concepto: sub.nombre,
      montoCentavos: sub.montoCentavos,
      tipo: 'gasto',
      fecha: todayStr,
      categoria: sub.categoria || 'Suscripciones',
      metodoPago: sub.metodoPago || 'Débito',
      estado: 'sucedio',
      esFijo: true,
      subId: sub.id,
      creadoEn: Date.now()
    };

    const updatedSubFields = {
      proximoCobro: siguienteFecha,
      ultimoPagoFecha: todayStr,
      actualizadoEn: Date.now()
    };

    setMovimientos((prev) => [newMov, ...prev]);
    setSuscripciones((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, ...updatedSubFields } : s))
    );

    showToast(`Pagado: ${sub.nombre}. Próximo cobro: ${formatFechaCorta(siguienteFecha)}`);

    await Promise.all([
      syncDocToCloud('movimientos', newMovId, newMov),
      syncDocToCloud('suscripciones', sub.id, updatedSubFields)
    ]);
  };

  const handleAbonarDeuda = async (deuda, abonoCentavos, metodoPago = 'Débito') => {
    if (abonoCentavos <= 0) return;
    const nuevoSaldo = Math.max(0, (deuda.saldoActualCentavos || 0) - abonoCentavos);
    const newMovId = generateLocalId('mov');
    const newMov = {
      id: newMovId,
      concepto: `Abono: ${deuda.nombre}`,
      montoCentavos: abonoCentavos,
      tipo: 'gasto',
      fecha: todayStr,
      categoria: 'Deudas',
      metodoPago,
      estado: 'sucedio',
      esFijo: false,
      deudaId: deuda.id,
      creadoEn: Date.now()
    };

    const updatedDeudaFields = {
      saldoActualCentavos: nuevoSaldo,
      ultimoAbonoFecha: todayStr,
      actualizadoEn: Date.now()
    };

    setMovimientos((prev) => [newMov, ...prev]);
    setDeudas((prev) =>
      prev.map((d) => (d.id === deuda.id ? { ...d, ...updatedDeudaFields } : d))
    );

    showToast(
      nuevoSaldo === 0
        ? `¡Felicidades! Liquidaste "${deuda.nombre}"`
        : `Abono de ${formatMXN(abonoCentavos)} registrado. Saldo: ${formatMXN(nuevoSaldo)}`
    );

    await Promise.all([
      syncDocToCloud('movimientos', newMovId, newMov),
      syncDocToCloud('deudas', deuda.id, updatedDeudaFields)
    ]);
  };

  const toggleEstadoMovimiento = async (mov) => {
    const nuevoEstado = mov.estado === 'sucedio' ? 'pendiente' : 'sucedio';
    const updatedFields = { estado: nuevoEstado, actualizadoEn: Date.now() };
    setMovimientos((prev) =>
      prev.map((m) => (m.id === mov.id ? { ...m, ...updatedFields } : m))
    );
    showToast(
      nuevoEstado === 'sucedio'
        ? `Marcado como pagado: ${mov.concepto}`
        : `Marcado como pendiente: ${mov.concepto}`
    );
    await syncDocToCloud('movimientos', mov.id, updatedFields);
  };

  const duplicateMovimiento = async (mov) => {
    const { id, creadoEn, actualizadoEn, fijoId, quincenaFijoKey, ...rest } = mov;
    await saveMovimiento({
      ...rest,
      fecha: todayStr,
      esFijo: false
    });
    showToast(`Duplicado: ${mov.concepto}`);
  };

  const deleteMovimiento = (mov) => {
    setConfirmDialog({
      titulo: 'Eliminar movimiento',
      mensaje: `¿Seguro que quieres borrar "${mov.concepto}" por ${formatMXN(mov.montoCentavos)}?`,
      confirmLabel: 'Sí, eliminar',
      danger: true,
      onConfirm: async () => {
        setMovimientos((prev) => prev.filter((m) => m.id !== mov.id));
        showToast('Movimiento eliminado');
        setConfirmDialog(null);
        await deleteDocFromCloud('movimientos', mov.id);
      }
    });
  };

  // Función de prueba verificable al centavo
  const cargarEjemploVerificable = () => {
    const ejemplos = [
      {
        id: generateLocalId('mov'),
        concepto: 'Quincena',
        montoCentavos: 700000,
        tipo: 'ingreso',
        fecha: todayStr,
        categoria: 'Otros',
        metodoPago: 'Débito',
        estado: 'sucedio',
        creadoEn: Date.now()
      },
      {
        id: generateLocalId('mov'),
        concepto: 'Comisión ventas #1',
        montoCentavos: 150000,
        tipo: 'ingreso',
        fecha: todayStr,
        categoria: 'Otros',
        metodoPago: 'Débito',
        estado: 'sucedio',
        creadoEn: Date.now() - 100
      },
      {
        id: generateLocalId('mov'),
        concepto: 'Refinanciamiento TDC (mensual)',
        montoCentavos: 100000,
        tipo: 'gasto',
        fecha: todayStr,
        categoria: 'Deudas',
        metodoPago: 'Débito',
        estado: 'sucedio',
        creadoEn: Date.now() - 200
      },
      {
        id: generateLocalId('mov'),
        concepto: 'Desayuno y café',
        montoCentavos: 9550,
        tipo: 'gasto',
        fecha: todayStr,
        categoria: 'Comida',
        metodoPago: 'Efectivo',
        estado: 'sucedio',
        creadoEn: Date.now() - 300
      },
      {
        id: generateLocalId('mov'),
        concepto: 'Recarga celular',
        montoCentavos: 15000,
        tipo: 'gasto',
        fecha: todayStr,
        categoria: 'Celular',
        metodoPago: 'Débito',
        estado: 'pendiente',
        creadoEn: Date.now() - 400
      }
    ];
    setMovimientos((prev) => [...ejemplos, ...prev]);
    showToast('Ejemplo cargado: $8,500 ingresos - $1,095.50 pagado = $7,404.50 hoy');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Cargando Control Quincenal...</p>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // INTERFAZ PRINCIPAL (SIDEBAR EN DESKTOP + BARRA INFERIOR EN MÓVIL/IPAD)
  // ==========================================================================
  const navItems = [
    { id: 'inicio', label: 'Inicio', icon: Home },
    { id: 'movimientos', label: 'Movimientos', icon: ListOrdered },
    { id: 'suscripciones', label: 'Suscripciones', icon: Repeat },
    { id: 'deudas', label: 'Deudas', icon: CreditCard },
    { id: 'plan', label: 'Plan Quincena', icon: CalendarCheck },
    { id: 'presupuestos', label: 'Presupuestos', icon: PieChart }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row selection:bg-emerald-500/30">
      {/* BARRA LATERAL EN COMPUTADORA */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900/90 border-r border-slate-800/80 p-5 justify-between z-30">
        <div>
          <div className="flex items-center gap-3 px-2 mb-7">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base text-white leading-tight">Control Quincenal</h1>
              <span className="text-[11px] text-slate-400">Pesos Mexicanos (MXN)</span>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                  {item.id === 'inicio' && alertasInteligentes.length > 0 && (
                    <span className="ml-auto px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-500/20 text-amber-300">
                      {alertasInteligentes.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => {
              setEditingMovimiento(null);
              setQuickModalOpen(true);
            }}
            className="mt-5 w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition active:scale-[0.98]"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            Registrar movimiento
          </button>
        </div>

        {/* Estado de almacenamiento (Modo Local vs Nube) */}
        <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
          {cloudActive ? (
            <div className="flex items-center justify-between gap-2 px-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-200 truncate">
                  {user?.displayName || user?.email || 'Cuenta Google'}
                </p>
                <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <Cloud className="w-3 h-3" />
                  Sincronizado en la nube
                </p>
              </div>
              <button
                onClick={handleSignOut}
                title="Cerrar sesión"
                className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <HardDrive className="w-3.5 h-3.5 shrink-0" />
                <span>Modo Local Activo</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">
                Guardado automático en este navegador. Usa CSV para pasar tus datos entre dispositivos.
              </p>
              {hasRealFirebaseConfig && (
                <button
                  onClick={handleGoogleSync}
                  disabled={authLoading}
                  className="w-full py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-[11px] text-slate-200 font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <LogIn className="w-3 h-3 text-emerald-400" />
                  Conectar Google
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-28 lg:pb-10">
        {/* HEADER SUPERIOR CON SELECTOR DE QUINCENA */}
        <header className="sticky top-0 z-20 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 sm:px-6">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
            {/* Logo compacto móvil */}
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-white hidden sm:inline">Control Quincenal</span>
            </div>

            {/* Selector de Quincena */}
            <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-900 border border-slate-800 rounded-2xl p-1 mx-auto lg:mx-0">
              <button
                onClick={() => setSelectedQuincena((q) => stepQuincena(q, -1))}
                aria-label="Quincena anterior"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="px-2 sm:px-3 text-center min-w-[144px] sm:min-w-[175px]">
                <div className="text-xs sm:text-sm font-bold text-white tracking-tight">
                  {bounds.label}
                </div>
                <div className="text-[10px] font-medium text-emerald-400">
                  {isCurrentQuincena ? 'Quincena actual' : 'Historial / Planeación'}
                </div>
              </div>

              <button
                onClick={() => setSelectedQuincena((q) => stepQuincena(q, 1))}
                aria-label="Quincena siguiente"
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Indicador de estado guardado / Botón Hoy */}
            <div className="flex items-center gap-2">
              {!isCurrentQuincena && (
                <button
                  onClick={() => setSelectedQuincena(currentActualQuincena)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-500/25 transition"
                >
                  Hoy
                </button>
              )}
              <span
                title={cloudActive ? 'Sincronizado en la nube' : 'Guardado automático en este dispositivo'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-medium text-slate-300"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="hidden sm:inline">{cloudActive ? 'Nube' : 'Guardado local'}</span>
              </span>
            </div>
          </div>
        </header>

        {/* ÁREA DE VISTAS */}
        <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-5">
          {activeTab === 'inicio' && (
            <VistaInicio
              resumen={resumen}
              bounds={bounds}
              todayStr={todayStr}
              movimientos={movimientos}
              movimientosQuincena={movimientosQuincena}
              suscripciones={suscripciones}
              suscripcionesPendientesQuincena={suscripcionesPendientesQuincena}
              deudas={deudas}
              alertas={alertasInteligentes}
              digittInsights={digittInsights}
              categorias={categorias}
              gastoPorCategoria={gastoPorCategoria}
              onToggleEstado={toggleEstadoMovimiento}
              onPagarSuscripcion={handlePagarSuscripcion}
              onOpenQuickModal={() => {
                setEditingMovimiento(null);
                setQuickModalOpen(true);
              }}
              onCargarEjemplo={cargarEjemploVerificable}
              onGoToMovimientos={() => setActiveTab('movimientos')}
              onGoToSuscripciones={() => setActiveTab('suscripciones')}
              onGoToDeudas={() => setActiveTab('deudas')}
            />
          )}

          {activeTab === 'movimientos' && (
            <VistaMovimientos
              movimientos={movimientosQuincena}
              todosMovimientos={movimientos}
              categorias={categorias}
              onToggleEstado={toggleEstadoMovimiento}
              onEdit={(mov) => {
                setEditingMovimiento(mov);
                setQuickModalOpen(true);
              }}
              onDuplicate={duplicateMovimiento}
              onDelete={deleteMovimiento}
              onOpenQuickModal={() => {
                setEditingMovimiento(null);
                setQuickModalOpen(true);
              }}
            />
          )}

          {activeTab === 'suscripciones' && (
            <VistaSuscripciones
              suscripciones={suscripciones}
              setSuscripciones={setSuscripciones}
              categorias={categorias}
              todayStr={todayStr}
              onPagarSuscripcion={handlePagarSuscripcion}
              syncDocToCloud={syncDocToCloud}
              deleteDocFromCloud={deleteDocFromCloud}
              showToast={showToast}
              setConfirmDialog={setConfirmDialog}
            />
          )}

          {activeTab === 'deudas' && (
            <VistaDeudas
              deudas={deudas}
              setDeudas={setDeudas}
              todayStr={todayStr}
              onAbonarDeuda={handleAbonarDeuda}
              syncDocToCloud={syncDocToCloud}
              deleteDocFromCloud={deleteDocFromCloud}
              showToast={showToast}
              setConfirmDialog={setConfirmDialog}
            />
          )}

          {activeTab === 'plan' && (
            <VistaPlanQuincena
              pagosFijos={pagosFijos}
              setPagosFijos={setPagosFijos}
              movimientosQuincena={movimientosQuincena}
              setMovimientos={setMovimientos}
              selectedQuincena={selectedQuincena}
              quincenaKey={quincenaKey}
              bounds={bounds}
              categorias={categorias}
              onToggleEstado={toggleEstadoMovimiento}
              syncDocToCloud={syncDocToCloud}
              deleteDocFromCloud={deleteDocFromCloud}
              showToast={showToast}
              setConfirmDialog={setConfirmDialog}
            />
          )}

          {activeTab === 'presupuestos' && (
            <VistaPresupuestosYRespaldo
              categorias={categorias}
              setCategorias={setCategorias}
              gastoPorCategoria={gastoPorCategoria}
              movimientos={movimientos}
              setMovimientos={setMovimientos}
              bounds={bounds}
              syncDocToCloud={syncDocToCloud}
              deleteDocFromCloud={deleteDocFromCloud}
              showToast={showToast}
              setConfirmDialog={setConfirmDialog}
            />
          )}
        </main>
      </div>

      {/* BOTÓN FLOTANTE "+" SIEMPRE ACCESIBLE */}
      <button
        onClick={() => {
          setEditingMovimiento(null);
          setQuickModalOpen(true);
        }}
        aria-label="Registrar movimiento rápido"
        className="fixed right-5 bottom-24 lg:bottom-8 z-30 w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-2xl shadow-emerald-500/35 flex items-center justify-center transition transform active:scale-90"
      >
        <Plus className="w-8 h-8 stroke-[2.75]" />
      </button>

      {/* BARRA DE NAVEGACIÓN INFERIOR EN MÓVIL / IPAD */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-1 py-1.5">
        <div className="max-w-2xl mx-auto grid grid-cols-6 gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-2 px-0.5 rounded-xl transition ${
                  active
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5 mb-1" />
                <span className="text-[10px] font-medium truncate max-w-full">{item.label}</span>
                {item.id === 'inicio' && alertasInteligentes.length > 0 && (
                  <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-amber-400" />
                )}
                {item.id === 'suscripciones' && suscripcionesPendientesQuincena.length > 0 && (
                  <span className="absolute top-1.5 right-2.5 w-2 h-2 rounded-full bg-sky-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL DE REGISTRO RÁPIDO (<10 SEGUNDOS) */}
      {quickModalOpen && (
        <QuickAddModal
          isOpen={quickModalOpen}
          onClose={() => {
            setQuickModalOpen(false);
            setEditingMovimiento(null);
          }}
          onSave={saveMovimiento}
          editingMovimiento={editingMovimiento}
          categorias={categorias}
          movimientosHistorial={movimientos}
          defaultDate={isCurrentQuincena ? todayStr : bounds.startStr}
        />
      )}

      {/* DIÁLOGO DE CONFIRMACIÓN PERSONALIZADO */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white">{confirmDialog.titulo}</h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">{confirmDialog.mensaje}</p>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setConfirmDialog(null)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold text-sm transition"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDialog.onConfirm}
                className={`flex-1 py-3 px-4 rounded-xl font-bold text-sm transition ${
                  confirmDialog.danger
                    ? 'bg-rose-500 hover:bg-rose-400 text-white'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {confirmDialog.confirmLabel || 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST DE NOTIFICACIÓN */}
      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-sm">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border text-sm font-medium flex items-center gap-2.5 backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
                : toast.type === 'info'
                ? 'bg-slate-900/95 border-sky-500/40 text-sky-200'
                : 'bg-slate-900/95 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PESTAÑA 1: INICIO (DASHBOARD DE LA QUINCENA + COACH IA FINANCIERO)
// ============================================================================
function VistaInicio({
  resumen,
  bounds,
  todayStr,
  movimientos,
  movimientosQuincena,
  suscripciones,
  suscripcionesPendientesQuincena,
  deudas,
  alertas,
  digittInsights,
  categorias,
  gastoPorCategoria,
  onToggleEstado,
  onPagarSuscripcion,
  onOpenQuickModal,
  onCargarEjemplo,
  onGoToMovimientos,
  onGoToSuscripciones,
  onGoToDeudas
}) {
  const pendientesQuincena = useMemo(
    () => movimientosQuincena.filter((m) => m.estado === 'pendiente'),
    [movimientosQuincena]
  );

  const categoriasConLimite = useMemo(
    () => categorias.filter((c) => c.limiteCentavos > 0),
    [categorias]
  );

  // Estado inicial sin movimientos inventados
  if (movimientos.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 border border-slate-800 rounded-3xl p-7 sm:p-9 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white">
            Tu organizador está listo y en cero
          </h2>
          <p className="text-slate-400 text-sm sm:text-base max-w-md mx-auto mt-2 leading-relaxed">
            Tus suscripciones del día 15 (Gym $429, Apple $328 y Google One $99) ya están listas. Registra tu primer movimiento o carga un ejemplo verificable.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center max-w-xl mx-auto">
            <button
              onClick={onOpenQuickModal}
              className="flex-1 py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              Registrar mi quincena
            </button>
            <button
              onClick={onCargarEjemplo}
              className="flex-1 py-4 px-5 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <PlayCircle className="w-4 h-4 text-emerald-400" />
              Probar con datos de ejemplo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const semaforoStyles = {
    emerald: {
      card: 'from-emerald-950/60 via-slate-900 to-slate-900 border-emerald-500/35',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      dot: 'bg-emerald-400',
      amount: 'text-emerald-400'
    },
    amber: {
      card: 'from-amber-950/50 via-slate-900 to-slate-900 border-amber-500/35',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      dot: 'bg-amber-400',
      amount: 'text-amber-300'
    },
    rose: {
      card: 'from-rose-950/60 via-slate-900 to-slate-900 border-rose-500/40',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      dot: 'bg-rose-400',
      amount: 'text-rose-400'
    },
    slate: {
      card: 'from-slate-900 via-slate-900 to-slate-900 border-slate-800',
      badge: 'bg-slate-800 text-slate-300 border-slate-700',
      dot: 'bg-slate-400',
      amount: 'text-white'
    }
  }[resumen.semaforo.color];

  return (
    <div className="space-y-5">
      {/* TARJETA PRINCIPAL: DISPONIBLE DESPUÉS DE PENDIENTES + SEMÁFORO */}
      <div className={`bg-gradient-to-br ${semaforoStyles.card} border rounded-3xl p-6 sm:p-7 shadow-xl`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-400">
            Disponible después de pendientes
          </span>
          <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold border ${semaforoStyles.badge}`}>
            <span className={`w-2 h-2 rounded-full ${semaforoStyles.dot}`} />
            {resumen.semaforo.titulo}
          </span>
        </div>

        <div className={`text-4xl sm:text-5xl font-extrabold tracking-tight mt-3 ${semaforoStyles.amount}`}>
          {formatMXN(resumen.disponibleDespuesPendientes)}
        </div>

        <p className="text-xs sm:text-sm text-slate-400 mt-2">
          {resumen.semaforo.descripcion}
        </p>

        {/* MÉTRICAS SECUNDARIAS CLAVE */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-slate-800/80">
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Disponible real hoy</span>
              <Wallet className="w-3.5 h-3.5 text-slate-500" />
            </div>
            <div className="text-xl font-bold text-white mt-1">
              {formatMXN(resumen.disponibleRealHoy)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {resumen.pagosPendientes > 0
                ? `${formatMXN(resumen.pagosPendientes)} comprometidos (${formatMXN(resumen.suscripcionesPorCobrar)} en subs)`
                : 'Sin pagos pendientes'}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Puedes gastar por día</span>
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1">
              {formatMXN(resumen.gastoDiarioSugerido)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Faltan {resumen.diasRestantes} {resumen.diasRestantes === 1 ? 'día' : 'días'} (corte {bounds.corteLabel})
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4">
            <div className="text-xs text-slate-400 flex items-center justify-between">
              <span>Gastado vs. Ingresos</span>
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-lg font-bold text-slate-100 mt-1 truncate">
              {formatMXN(resumen.gastadoReal)}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              de {formatMXN(resumen.ingresosCobrados)} cobrados
              {resumen.ingresosPendientes > 0 && ` (+${formatMXN(resumen.ingresosPendientes)} por cobrar)`}
            </div>
          </div>
        </div>
      </div>

      {/* ASISTENTE IA FINANCIERO (ESTILO DIGITT + GEMINI AI) */}
      <AsistenteIAFinanciero
        resumen={resumen}
        bounds={bounds}
        digittInsights={digittInsights}
        movimientosQuincena={movimientosQuincena}
        suscripciones={suscripciones}
        deudas={deudas}
        gastoPorCategoria={gastoPorCategoria}
      />

      {/* CENTRO DE ALERTAS INTELIGENTES */}
      {alertas.length > 0 && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-3xl p-5">
          <div className="flex items-center gap-2 text-amber-300 font-bold text-sm mb-3">
            <AlertTriangle className="w-4 h-4" />
            <span>Auditoría y avisos ({alertas.length})</span>
          </div>
          <div className="space-y-2.5">
            {alertas.map((alerta) => (
              <div
                key={alerta.id}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  alerta.tipo === 'danger'
                    ? 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                    : alerta.tipo === 'warning'
                    ? 'bg-amber-950/35 border-amber-500/30 text-amber-200'
                    : 'bg-slate-800/70 border-slate-700 text-slate-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold">{alerta.titulo}</div>
                  <div className="text-xs opacity-85 mt-0.5">{alerta.detalle}</div>
                </div>
                {alerta.accionLabel && (
                  <button
                    onClick={alerta.onAction}
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                  >
                    {alerta.accionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUSCRIPCIONES Y RECARGAS PRÓXIMAS DE ESTA QUINCENA */}
      {suscripcionesPendientesQuincena.length > 0 && (
        <div className="bg-slate-900 border border-sky-500/30 rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Repeat className="w-4 h-4 text-sky-400" />
                Suscripciones por cobrar en esta quincena
              </h3>
              <p className="text-xs text-slate-400">
                Ya están restadas de tu disponible. Márcalas al pagar para registrarlas y avanzar al siguiente mes.
              </p>
            </div>
            <button
              onClick={onGoToSuscripciones}
              className="text-xs font-semibold text-sky-400 hover:text-sky-300 shrink-0"
            >
              Ver todas
            </button>
          </div>

          <div className="space-y-2.5">
            {suscripcionesPendientesQuincena.map((sub) => {
              const dias = signedDaysUntil(todayStr, sub.proximoCobro);
              return (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">{sub.nombre}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{sub.categoria}</span>
                      <span>•</span>
                      <span className={dias <= 0 ? 'text-rose-400 font-semibold' : 'text-sky-400'}>
                        {dias < 0
                          ? `Vencida (${formatFechaCorta(sub.proximoCobro)})`
                          : dias === 0
                          ? 'Cobra hoy'
                          : `Cobra en ${dias} ${dias === 1 ? 'día' : 'días'} (${formatFechaCorta(sub.proximoCobro)})`}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-extrabold text-sm text-white">{formatMXN(sub.montoCentavos)}</span>
                    <button
                      onClick={() => onPagarSuscripcion(sub)}
                      className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition active:scale-95"
                    >
                      Pagar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PRÓXIMOS PAGOS PENDIENTES */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-white">Pagos pendientes de esta quincena</h3>
            <p className="text-xs text-slate-400">Toca el círculo para marcarlo en verde cuando ya sucedió</p>
          </div>
          <button
            onClick={onGoToMovimientos}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
          >
            Ver todos
          </button>
        </div>

        {pendientesQuincena.length === 0 ? (
          <div className="py-6 text-center bg-slate-950/50 rounded-2xl border border-slate-800/70">
            <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-200">¡Todo al día en esta quincena!</p>
            <p className="text-xs text-slate-500 mt-0.5">No tienes pagos marcados como pendientes.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendientesQuincena.map((mov) => (
              <div
                key={mov.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onToggleEstado(mov)}
                    title="Marcar como ya sucedió"
                    className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-emerald-500 hover:border-emerald-400 hover:text-slate-950 flex items-center justify-center shrink-0 transition"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-white truncate">{mov.concepto}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{mov.categoria}</span>
                      <span>•</span>
                      <span className={!mov.fecha ? 'text-amber-400 font-medium' : ''}>
                        {formatFechaCorta(mov.fecha)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className={`font-bold text-sm ${mov.tipo === 'ingreso' ? 'text-emerald-400' : 'text-slate-100'}`}>
                    {mov.tipo === 'ingreso' ? '+' : '-'}{formatMXN(mov.montoCentavos)}
                  </div>
                  <span className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold">
                    Pendiente
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MINI BARRA DE PRESUPUESTOS ACTIVOS */}
      {categoriasConLimite.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
          <h3 className="font-bold text-base text-white mb-4">Presupuestos de la quincena</h3>
          <div className="space-y-4">
            {categoriasConLimite.map((cat) => {
              const gastado = gastoPorCategoria[cat.nombre]?.total || 0;
              const pct = Math.min(100, Math.round((gastado / cat.limiteCentavos) * 100));
              const realPct = Math.round((gastado / cat.limiteCentavos) * 100);
              const barColor =
                realPct >= 100 ? 'bg-rose-500' : realPct >= 80 ? 'bg-amber-400' : 'bg-emerald-500';
              return (
                <div key={cat.id}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">{cat.nombre}</span>
                    <span className="text-slate-400">
                      <strong className="text-slate-100">{formatMXN(gastado)}</strong> / {formatMXN(cat.limiteCentavos)} ({realPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// COMPONENTE: ASISTENTE IA FINANCIERO (ESTILO DIGITT + GEMINI API)
// ============================================================================
function AsistenteIAFinanciero({
  resumen,
  bounds,
  digittInsights,
  movimientosQuincena,
  suscripciones,
  deudas,
  gastoPorCategoria
}) {
  const [aiResponse, setAiResponse] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [userQuestion, setUserQuestion] = useState('');
  const [aiError, setAiError] = useState('');

  const callGeminiCoach = async (customPrompt = '') => {
    setAiLoading(true);
    setAiError('');

    const topCategorias = Object.entries(gastoPorCategoria)
      .map(([cat, data]) => `${cat}: ${formatMXN(data.total)}`)
      .join(', ');

    const subsResumen = suscripciones
      .filter((s) => s.activa !== false)
      .map((s) => `${s.nombre} (${formatMXN(s.montoCentavos)}, próximo cobro ${s.proximoCobro})`)
      .join('; ');

    const deudasResumen = deudas
      .map((d) => `${d.nombre}: saldo ${formatMXN(d.saldoActualCentavos)} de ${formatMXN(d.saldoInicialCentavos)}, pago mensual ${formatMXN(d.pagoMensualCentavos)}`)
      .join('; ');

    const ultimosMovs = movimientosQuincena
      .slice(0, 12)
      .map((m) => `${m.tipo === 'ingreso' ? '+' : '-'}${formatMXN(m.montoCentavos)} ${m.concepto} [${m.categoria}, ${m.estado}]`)
      .join(' | ');

    const contextoFinanciero = `
Datos financieros reales del usuario en México (pesos mexicanos MXN):
- Quincena activa: ${bounds.label} (cobra los días 15 y 30, sueldo base $7,000 por quincena + comisiones variables de $1,500).
- Ingresos cobrados en esta quincena: ${formatMXN(resumen.ingresosCobrados)}.
- Gastado ya sucedido: ${formatMXN(resumen.gastadoReal)}.
- Pagos y suscripciones pendientes en esta quincena: ${formatMXN(resumen.pagosPendientes)}.
- Disponible real hoy: ${formatMXN(resumen.disponibleRealHoy)}.
- Disponible real después de pendientes: ${formatMXN(resumen.disponibleDespuesPendientes)}.
- Tope diario recomendado para los ${resumen.diasRestantes} días restantes: ${formatMXN(resumen.gastoDiarioSugerido)}/día.
- Gasto por categoría: ${topCategorias || 'Sin gastos aún'}.
- Suscripciones activas: ${subsResumen || 'Ninguna'}.
- Deudas registradas: ${deudasResumen || 'Ninguna'}.
- Últimos movimientos: ${ultimosMovs || 'Ninguno'}.
`.trim();

    const systemPrompt =
      'Actúa como un coach financiero personal inteligente (estilo Digitt en México): claro, empático, directo, sin tecnicismos bancarios y con foco práctico en cuidar la quincena, reducir gastos hormiga y liquidar deudas. Responde en español de México en máximo 3 viñetas cortas o un párrafo concreto con cifras exactas en pesos mexicanos ($).';

    const finalQuery = customPrompt
      ? `${contextoFinanciero}\n\nPregunta del usuario: "${customPrompt}"`
      : `${contextoFinanciero}\n\nAnaliza mi quincena actual y dame 3 recomendaciones prácticas y accionables hoy mismo basadas en mis números.`;

    const apiKey = '';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

    const delays = [1000, 2000, 4000];

    for (let attempt = 0; attempt <= delays.length; attempt++) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: finalQuery }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] }
          })
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const result = await response.json();
        const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          setAiResponse(text);
          setAiLoading(false);
          return;
        }
        throw new Error('Respuesta vacía');
      } catch {
        if (attempt < delays.length) {
          await new Promise((r) => setTimeout(r, delays[attempt]));
        }
      }
    }

    setAiLoading(false);
    setAiError('No se pudo conectar con el asistente IA en este momento. Intenta de nuevo en unos segundos.');
  };

  const handleAskQuestion = (e) => {
    e.preventDefault();
    if (!userQuestion.trim() || aiLoading) return;
    const q = userQuestion.trim();
    setUserQuestion('');
    callGeminiCoach(q);
  };

  const colorMap = {
    emerald: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
    amber: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
    sky: 'bg-sky-500/10 border-sky-500/30 text-sky-300',
    indigo: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300',
    rose: 'bg-rose-500/10 border-rose-500/30 text-rose-300'
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/35 text-indigo-400 flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              Coach Financiero Inteligente
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                IA Activa
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Diagnósticos automáticos de tu quincena y consejos personalizados
            </p>
          </div>
        </div>

        <button
          onClick={() => callGeminiCoach('')}
          disabled={aiLoading}
          className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 transition shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {aiLoading ? 'Analizando...' : 'Analizar mi quincena con IA'}
        </button>
      </div>

      {digittInsights.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {digittInsights.map((ins) => (
            <div
              key={ins.id}
              className="p-4 rounded-2xl bg-slate-950/75 border border-slate-800/90 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${colorMap[ins.color] || colorMap.emerald}`}>
                  {ins.badge}
                </span>
                <Lightbulb className="w-3.5 h-3.5 text-slate-500" />
              </div>
              <div className="text-xs sm:text-sm font-bold text-white">{ins.titulo}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{ins.mensaje}</p>
            </div>
          ))}
        </div>
      )}

      {aiResponse && (
        <div className="p-4 rounded-2xl bg-indigo-950/35 border border-indigo-500/35 text-slate-100 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
          <div className="flex items-center gap-1.5 text-indigo-300 font-bold text-xs mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Diagnóstico personalizado IA:</span>
          </div>
          {aiResponse}
        </div>
      )}

      {aiError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
          {aiError}
        </div>
      )}

      <form onSubmit={handleAskQuestion} className="flex gap-2 pt-1">
        <input
          type="text"
          value={userQuestion}
          onChange={(e) => setUserQuestion(e.target.value)}
          placeholder="Pregúntale a tu IA (ej. ¿Me alcanza para salir hoy? ¿Cuánto abono a mi deuda?)..."
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={aiLoading || !userQuestion.trim()}
          className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-indigo-500 disabled:opacity-40 text-slate-200 hover:text-white font-semibold text-xs flex items-center gap-1.5 transition"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Preguntar</span>
        </button>
      </form>
    </div>
  );
}

// ============================================================================
// PESTAÑA: DEUDAS, REFINANCIAMIENTO TDC Y SIMULADOR DE PAGOS EXTRA (ETAPA 7)
// ============================================================================
function VistaDeudas({
  deudas,
  setDeudas,
  todayStr,
  onAbonarDeuda,
  syncDocToCloud,
  deleteDocFromCloud,
  showToast,
  setConfirmDialog
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingDeuda, setEditingDeuda] = useState(null);

  const [nombre, setNombre] = useState('');
  const [tipoDeuda, setTipoDeuda] = useState('refinanciamiento'); // 'refinanciamiento' | 'conocido' | 'otro'
  const [saldoInicialStr, setSaldoInicialStr] = useState('');
  const [saldoActualStr, setSaldoActualStr] = useState('');
  const [pagoMensualStr, setPagoMensualStr] = useState('1000');
  const [tasaAnualStr, setTasaAnualStr] = useState('0');
  const [diaPago, setDiaPago] = useState('15');

  // Simulador interactivo de pagos extra
  const [simDeudaId, setSimDeudaId] = useState('');
  const [abonoExtraPesos, setAbonoExtraPesos] = useState(500);

  // Modal de abono rápido
  const [abonoModalDeuda, setAbonoModalDeuda] = useState(null);
  const [abonoMontoStr, setAbonoMontoStr] = useState('');
  const [abonoMetodo, setAbonoMetodo] = useState('Débito');

  useEffect(() => {
    if (deudas.length > 0 && !deudas.some((d) => d.id === simDeudaId)) {
      setSimDeudaId(deudas[0].id);
    }
  }, [deudas, simDeudaId]);

  const openNewDeuda = (preset = 'refinanciamiento') => {
    setEditingDeuda(null);
    setTipoDeuda(preset);
    if (preset === 'refinanciamiento') {
      setNombre('Refinanciamiento TDC');
      setPagoMensualStr('1000');
      setTasaAnualStr('24');
    } else {
      setNombre('');
      setPagoMensualStr('500');
      setTasaAnualStr('0');
    }
    setSaldoInicialStr('');
    setSaldoActualStr('');
    setDiaPago('15');
    setShowForm(true);
  };

  const openEditDeuda = (d) => {
    setEditingDeuda(d);
    setNombre(d.nombre);
    setTipoDeuda(d.tipoDeuda || 'refinanciamiento');
    setSaldoInicialStr((d.saldoInicialCentavos / 100).toString());
    setSaldoActualStr((d.saldoActualCentavos / 100).toString());
    setPagoMensualStr((d.pagoMensualCentavos / 100).toString());
    setTasaAnualStr(String(d.tasaAnual || 0));
    setDiaPago(String(d.diaPago || 15));
    setShowForm(true);
  };

  const handleSaveDeuda = async (e) => {
    e.preventDefault();
    const saldoInicialCentavos = pesosToCentavos(saldoInicialStr);
    const saldoActualCentavos =
      saldoActualStr.trim() === '' ? saldoInicialCentavos : pesosToCentavos(saldoActualStr);
    const pagoMensualCentavos = pesosToCentavos(pagoMensualStr);

    if (!nombre.trim() || saldoInicialCentavos <= 0 || pagoMensualCentavos <= 0) {
      showToast('Completa nombre, saldo y pago mensual mayor a $0', 'error');
      return;
    }

    const payload = {
      nombre: nombre.trim(),
      tipoDeuda,
      saldoInicialCentavos: Math.max(saldoInicialCentavos, saldoActualCentavos),
      saldoActualCentavos,
      pagoMensualCentavos,
      tasaAnual: Math.max(0, parseFloat(tasaAnualStr) || 0),
      diaPago: Math.min(31, Math.max(1, parseInt(diaPago, 10) || 15))
    };

    if (editingDeuda) {
      const updated = { ...editingDeuda, ...payload, actualizadoEn: Date.now() };
      setDeudas((prev) => prev.map((d) => (d.id === editingDeuda.id ? updated : d)));
      showToast('Deuda actualizada');
      await syncDocToCloud('deudas', editingDeuda.id, updated);
    } else {
      const newId = generateLocalId('deuda');
      const newDoc = { id: newId, ...payload, creadoEn: Date.now() };
      setDeudas((prev) => [...prev, newDoc]);
      showToast('Deuda registrada en tu plan');
      await syncDocToCloud('deudas', newId, newDoc);
    }
    setShowForm(false);
  };

  const handleDeleteDeuda = (d) => {
    setConfirmDialog({
      titulo: 'Eliminar deuda',
      mensaje: `¿Seguro que quieres borrar "${d.nombre}"? (Los abonos ya registrados en Movimientos se conservan).`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        setDeudas((prev) => prev.filter((item) => item.id !== d.id));
        showToast('Deuda eliminada');
        setConfirmDialog(null);
        await deleteDocFromCloud('deudas', d.id);
      }
    });
  };

  // Cálculo del simulador de pagos extra
  const simulacion = useMemo(() => {
    const target = deudas.find((d) => d.id === simDeudaId);
    if (!target || target.saldoActualCentavos <= 0) return null;

    const saldoPesos = target.saldoActualCentavos / 100;
    const pagoBase = Math.max(1, target.pagoMensualCentavos / 100);
    const tasaMensual = (target.tasaAnual || 0) / 100 / 12;

    const simulatePayoff = (monthlyPayment) => {
      let balance = saldoPesos;
      let months = 0;
      let totalInterest = 0;
      while (balance > 0.01 && months < 240) {
        const interest = balance * tasaMensual;
        totalInterest += interest;
        const principal = monthlyPayment - interest;
        if (principal <= 0) return { months: 240, totalInterest: 0, infinite: true };
        balance = Math.max(0, balance - principal);
        months += 1;
      }
      return { months, totalInterest: Math.round(totalInterest * 100), infinite: false };
    };

    const sinExtra = simulatePayoff(pagoBase);
    const conExtra = simulatePayoff(pagoBase + Math.max(0, abonoExtraPesos));
    const mesesAhorrados = Math.max(0, sinExtra.months - conExtra.months);
    const interesesAhorradosCentavos = Math.max(0, sinExtra.totalInterest - conExtra.totalInterest);

    return {
      target,
      sinExtra,
      conExtra,
      mesesAhorrados,
      interesesAhorradosCentavos,
      fechaSinExtra: addMonthsLabel(sinExtra.months),
      fechaConExtra: addMonthsLabel(conExtra.months)
    };
  }, [deudas, simDeudaId, abonoExtraPesos]);

  const totalDeudaActual = deudas.reduce((acc, d) => acc + Math.max(0, d.saldoActualCentavos || 0), 0);
  const totalPagoMensual = deudas.reduce((acc, d) => acc + (d.pagoMensualCentavos || 0), 0);

  return (
    <div className="space-y-5">
      {/* RESUMEN GENERAL DE DEUDAS */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Saldo total por liquidar
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-white mt-1">
              {formatMXN(totalDeudaActual)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Compromiso mensual actual: <strong className="text-slate-200">{formatMXN(totalPagoMensual)} / mes</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => openNewDeuda('refinanciamiento')}
              className="px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Refinanciamiento / Deuda
            </button>
            <button
              onClick={() => openNewDeuda('conocido')}
              className="px-3.5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <HandCoins className="w-4 h-4 text-amber-400" />
              + Préstamo conocido
            </button>
          </div>
        </div>
      </div>

      {/* LISTA DE DEUDAS ACTIVAS */}
      {deudas.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
          <CreditCard className="w-9 h-9 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">Aún no has registrado tus deudas</h3>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto mt-1">
            Agrega tu <strong>Refinanciamiento TDC ($1,000/mes)</strong> o préstamos con conocidos para ver tu porcentaje de avance y simular cuánto te ahorras abonando extra de tus comisiones.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {deudas.map((d) => {
            const pagadoCentavos = Math.max(0, (d.saldoInicialCentavos || 0) - (d.saldoActualCentavos || 0));
            const pctAvance =
              d.saldoInicialCentavos > 0
                ? Math.min(100, Math.round((pagadoCentavos / d.saldoInicialCentavos) * 100))
                : 0;
            const liquidada = (d.saldoActualCentavos || 0) <= 0;

            return (
              <div
                key={d.id}
                className={`rounded-3xl border p-5 transition ${
                  liquidada
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : 'bg-slate-900 border-slate-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-base text-white">{d.nombre}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {d.tipoDeuda === 'conocido' ? 'Préstamo conocido' : 'Refinanciamiento'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      <span>Mensualidad: <strong className="text-slate-200">{formatMXN(d.pagoMensualCentavos)}</strong></span>
                      <span>•</span>
                      <span>Día de pago: <strong className="text-slate-200">{d.diaPago} de cada mes</strong></span>
                      {d.tasaAnual > 0 && (
                        <>
                          <span>•</span>
                          <span>Tasa: {d.tasaAnual}% anual</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!liquidada && (
                      <button
                        onClick={() => {
                          setAbonoModalDeuda(d);
                          setAbonoMontoStr((d.pagoMensualCentavos / 100).toString());
                          setAbonoMetodo('Débito');
                        }}
                        className="px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition"
                      >
                        Registrar abono
                      </button>
                    )}
                    <button
                      onClick={() => openEditDeuda(d)}
                      className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteDeuda(d)}
                      className="p-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-rose-400"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Barra de avance */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-400">
                      Restante: <strong className="text-white text-sm">{formatMXN(d.saldoActualCentavos)}</strong>
                      <span className="text-slate-500"> de {formatMXN(d.saldoInicialCentavos)}</span>
                    </span>
                    <span className="font-bold text-emerald-400">{pctAvance}% pagado</span>
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${pctAvance}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SIMULADOR DE PAGOS EXTRA CON COMISIONES */}
      {deudas.length > 0 && simulacion && (
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 border border-indigo-500/30 rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Simulador de abonos extra</h3>
              <p className="text-xs text-slate-400">
                Mira cuánto adelantas tu fecha libre de deuda usando parte de tus comisiones de $1,500
              </p>
            </div>
          </div>

          {deudas.length > 1 && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Deuda a simular</label>
              <select
                value={simDeudaId}
                onChange={(e) => setSimDeudaId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                {deudas.map((d) => (
                  <option key={d.id} value={d.id}>{d.nombre} ({formatMXN(d.saldoActualCentavos)})</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-300 font-semibold">Abono extra mensual adicional:</span>
              <span className="text-emerald-400 font-extrabold text-sm">
                +{formatMXN(abonoExtraPesos * 100)} / mes
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="3000"
              step="100"
              value={abonoExtraPesos}
              onChange={(e) => setAbonoExtraPesos(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
            <div className="flex gap-2 mt-2">
              {[300, 500, 1000, 1500].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAbonoExtraPesos(preset)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                    abonoExtraPesos === preset
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-950 border border-slate-800 text-slate-300'
                  }`}
                >
                  +${preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
              <div className="text-xs text-slate-400">Pagando solo tu mensualidad</div>
              <div className="text-lg font-bold text-slate-200 mt-1">
                {simulacion.sinExtra.months} {simulacion.sinExtra.months === 1 ? 'mes' : 'meses'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Terminas aprox. en {simulacion.fechaSinExtra}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/35">
              <div className="text-xs text-emerald-300 font-semibold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                Con abono extra (+${abonoExtraPesos}/mes)
              </div>
              <div className="text-lg font-extrabold text-emerald-400 mt-1">
                {simulacion.conExtra.months} {simulacion.conExtra.months === 1 ? 'mes' : 'meses'}
              </div>
              <div className="text-xs text-emerald-200/80 mt-0.5">
                Terminas en {simulacion.fechaConExtra}
                {simulacion.mesesAhorrados > 0 && ` (te ahorras ${simulacion.mesesAhorrados} meses)`}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PARA CREAR / EDITAR DEUDA */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">
                {editingDeuda ? 'Editar deuda' : 'Nueva deuda / refinanciamiento'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDeuda} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Nombre</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Refinanciamiento TDC, Préstamo Erick..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Saldo inicial total ($)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={saldoInicialStr}
                    onChange={(e) => setSaldoInicialStr(e.target.value)}
                    placeholder="12000"
                    className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Saldo que debes hoy ($)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={saldoActualStr}
                    onChange={(e) => setSaldoActualStr(e.target.value)}
                    placeholder="Igual al inicial"
                    className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Pago al mes ($)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pagoMensualStr}
                    onChange={(e) => setPagoMensualStr(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Día de pago</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={diaPago}
                    onChange={(e) => setDiaPago(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Tasa anual %</label>
                  <input
                    type="number"
                    min="0"
                    max="150"
                    step="0.5"
                    value={tasaAnualStr}
                    onChange={(e) => setTasaAnualStr(e.target.value)}
                    placeholder="0 si es sin interés"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition"
              >
                Guardar deuda
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PARA REGISTRAR ABONO A DEUDA */}
      {abonoModalDeuda && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Abonar a {abonoModalDeuda.nombre}</h3>
              <button onClick={() => setAbonoModalDeuda(null)} className="p-2 rounded-xl bg-slate-800 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-400">
              Saldo actual: <strong className="text-white">{formatMXN(abonoModalDeuda.saldoActualCentavos)}</strong>. Este abono se descontará de tu deuda y se registrará en Movimientos.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Monto del abono (MXN)</label>
              <input
                type="text"
                inputMode="decimal"
                value={abonoMontoStr}
                onChange={(e) => setAbonoMontoStr(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-700 text-2xl font-extrabold text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((met) => (
                <button
                  key={met}
                  type="button"
                  onClick={() => setAbonoMetodo(met)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold ${
                    abonoMetodo === met ? 'bg-slate-100 text-slate-950' : 'bg-slate-950 border border-slate-800 text-slate-300'
                  }`}
                >
                  {met}
                </button>
              ))}
            </div>
            <button
              onClick={async () => {
                const centavos = pesosToCentavos(abonoMontoStr);
                if (centavos <= 0) return;
                await onAbonarDeuda(abonoModalDeuda, centavos, abonoMetodo);
                setAbonoModalDeuda(null);
              }}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm"
            >
              Confirmar abono
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PESTAÑA: SUSCRIPCIONES, RECARGAS Y SERVICIOS (ETAPA 6)
// ============================================================================
function VistaSuscripciones({
  suscripciones,
  setSuscripciones,
  categorias,
  todayStr,
  onPagarSuscripcion,
  syncDocToCloud,
  deleteDocFromCloud,
  showToast,
  setConfirmDialog
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingSub, setEditingSub] = useState(null);

  const [nombre, setNombre] = useState('');
  const [montoStr, setMontoStr] = useState('');
  const [tipoServicio, setTipoServicio] = useState('suscripcion');
  const [tipoCiclo, setTipoCiclo] = useState('dia_mes');
  const [diaCobro, setDiaCobro] = useState('15');
  const [cadaDias, setCadaDias] = useState('30');
  const [proximoCobro, setProximoCobro] = useState(todayStr);
  const [categoria, setCategoria] = useState('Suscripciones');
  const [metodoPago, setMetodoPago] = useState('Débito');

  const openNewSub = (presetTipo = 'suscripcion') => {
    setEditingSub(null);
    setNombre('');
    setMontoStr('');
    setTipoServicio(presetTipo);
    if (presetTipo === 'recarga') {
      setTipoCiclo('cada_n_dias');
      setCadaDias('26');
      setCategoria('Celular');
    } else {
      setTipoCiclo('dia_mes');
      setDiaCobro('15');
      setCategoria(presetTipo === 'servicio' ? 'Otros' : 'Suscripciones');
    }
    setProximoCobro(todayStr);
    setMetodoPago('Débito');
    setShowForm(true);
  };

  const openEditSub = (sub) => {
    setEditingSub(sub);
    setNombre(sub.nombre);
    setMontoStr((sub.montoCentavos / 100).toString());
    setTipoServicio(sub.tipoServicio || 'suscripcion');
    setTipoCiclo(sub.tipoCiclo || 'dia_mes');
    setDiaCobro(String(sub.diaCobro || 15));
    setCadaDias(String(sub.cadaDias || 30));
    setProximoCobro(sub.proximoCobro || todayStr);
    setCategoria(sub.categoria || 'Suscripciones');
    setMetodoPago(sub.metodoPago || 'Débito');
    setShowForm(true);
  };

  const handleSaveSub = async (e) => {
    e.preventDefault();
    const montoCentavos = pesosToCentavos(montoStr);
    if (!nombre.trim() || montoCentavos <= 0) {
      showToast('Escribe el nombre y un monto mayor a $0', 'error');
      return;
    }

    const payload = {
      nombre: nombre.trim(),
      montoCentavos,
      tipoServicio,
      tipoCiclo,
      diaCobro: Math.min(31, Math.max(1, parseInt(diaCobro, 10) || 15)),
      cadaDias: Math.max(1, parseInt(cadaDias, 10) || 30),
      proximoCobro: proximoCobro || todayStr,
      categoria,
      metodoPago,
      activa: true
    };

    if (editingSub) {
      const updated = { ...editingSub, ...payload, actualizadoEn: Date.now() };
      setSuscripciones((prev) => prev.map((s) => (s.id === editingSub.id ? updated : s)));
      showToast('Suscripción actualizada');
      await syncDocToCloud('suscripciones', editingSub.id, updated);
    } else {
      const newId = generateLocalId('sub');
      const newDoc = { id: newId, ...payload, creadoEn: Date.now() };
      setSuscripciones((prev) => [...prev, newDoc]);
      showToast('Suscripción / servicio guardado');
      await syncDocToCloud('suscripciones', newId, newDoc);
    }
    setShowForm(false);
  };

  const handleDeleteSub = (sub) => {
    setConfirmDialog({
      titulo: 'Eliminar suscripción',
      mensaje: `¿Seguro que quieres eliminar "${sub.nombre}"? (Los pagos ya registrados en Movimientos se conservarán).`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        setSuscripciones((prev) => prev.filter((s) => s.id !== sub.id));
        showToast('Eliminada de suscripciones');
        setConfirmDialog(null);
        await deleteDocFromCloud('suscripciones', sub.id);
      }
    });
  };

  const totalMensualEquivalente = useMemo(() => {
    return suscripciones
      .filter((s) => s.activa !== false)
      .reduce((acc, s) => {
        if (s.tipoCiclo === 'cada_n_dias') {
          const dias = Math.max(1, parseInt(s.cadaDias, 10) || 30);
          return acc + Math.round((s.montoCentavos * 30) / dias);
        }
        return acc + (s.montoCentavos || 0);
      }, 0);
  }, [suscripciones]);

  const tipoBadge = {
    suscripcion: { label: 'Suscripción', cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
    recarga: { label: 'Recarga', cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
    servicio: { label: 'Servicio', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Gasto mensual en suscripciones y servicios
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">
              {formatMXN(totalMensualEquivalente)}
              <span className="text-xs font-normal text-slate-400 ml-2">/ mes</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Al tocar <strong>"Marcar pagado"</strong>, se registra en verde en Movimientos y avanza solo al siguiente cobro.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => openNewSub('suscripcion')}
              className="px-4 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Nueva suscripción
            </button>
            <button
              onClick={() => openNewSub('recarga')}
              className="px-3.5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-cyan-300 font-bold text-xs flex items-center gap-1.5 transition"
            >
              <Zap className="w-4 h-4" />
              + Recarga
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {suscripciones.map((sub) => {
          const dias = signedDaysUntil(todayStr, sub.proximoCobro);
          const badge = tipoBadge[sub.tipoServicio] || tipoBadge.suscripcion;
          const esUrgente = dias <= 5;

          return (
            <div
              key={sub.id}
              className={`rounded-3xl border p-4 sm:p-5 transition ${
                dias < 0
                  ? 'bg-rose-950/20 border-rose-500/35'
                  : esUrgente
                  ? 'bg-slate-900 border-sky-500/35'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-base text-white">{sub.nombre}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>
                      {sub.tipoCiclo === 'cada_n_dias'
                        ? `Cada ${sub.cadaDias} días`
                        : `Cada día ${sub.diaCobro} del mes`}
                    </span>
                    <span>•</span>
                    <span>{sub.categoria}</span>
                    <span>•</span>
                    <span>{sub.metodoPago}</span>
                  </div>

                  <div className="pt-1 flex items-center gap-2 text-xs">
                    <CalendarClock className={`w-4 h-4 ${dias < 0 ? 'text-rose-400' : esUrgente ? 'text-sky-400' : 'text-slate-500'}`} />
                    <span className="text-slate-300">
                      Próximo cobro: <strong>{formatFechaCorta(sub.proximoCobro)}</strong>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        dias < 0
                          ? 'bg-rose-500/20 text-rose-300'
                          : dias === 0
                          ? 'bg-amber-500/20 text-amber-300'
                          : dias <= 5
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {dias < 0
                        ? `Vencida hace ${Math.abs(dias)} d`
                        : dias === 0
                        ? 'Vence hoy'
                        : `En ${dias} ${dias === 1 ? 'día' : 'días'}`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800">
                  <div className="text-left sm:text-right">
                    <div className="text-xl font-extrabold text-white">
                      {formatMXN(sub.montoCentavos)}
                    </div>
                    {sub.ultimoPagoFecha && (
                      <div className="text-[11px] text-emerald-400">
                        Último pago: {formatFechaCorta(sub.ultimoPagoFecha)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onPagarSuscripcion(sub)}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition active:scale-95"
                    >
                      <Check className="w-4 h-4 stroke-[2.75]" />
                      <span>Marcar pagado</span>
                    </button>
                    <button
                      onClick={() => openEditSub(sub)}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300"
                      title="Editar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSub(sub)}
                      className="p-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">
                {editingSub ? 'Editar suscripción / servicio' : 'Nueva suscripción o recarga'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSub} className="space-y-4">
              <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-2xl border border-slate-800">
                {[
                  { id: 'suscripcion', label: 'Suscripción' },
                  { id: 'recarga', label: 'Recarga' },
                  { id: 'servicio', label: 'Servicio' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTipoServicio(t.id)}
                    className={`py-2 rounded-xl text-xs font-bold transition ${
                      tipoServicio === t.id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Nombre</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Recarga Telcel, Spotify, Internet..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Monto (MXN)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={montoStr}
                    onChange={(e) => setMontoStr(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Categoría</label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Frecuencia de cobro</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipoCiclo('dia_mes')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                      tipoCiclo === 'dia_mes'
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-950 border border-slate-800 text-slate-300'
                    }`}
                  >
                    Día fijo del mes
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoCiclo('cada_n_dias')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition ${
                      tipoCiclo === 'cada_n_dias'
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-950 border border-slate-800 text-slate-300'
                    }`}
                  >
                    Cada ciertos días
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {tipoCiclo === 'dia_mes' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Día del mes (1-31)</label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={diaCobro}
                      onChange={(e) => setDiaCobro(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">Cada cuántos días</label>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={cadaDias}
                      onChange={(e) => setCadaDias(e.target.value)}
                      placeholder="Ej. 15, 26, 30"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Próximo cobro</label>
                  <input
                    type="date"
                    value={proximoCobro}
                    onChange={(e) => setProximoCobro(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Método de pago</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAYMENT_METHODS.map((met) => (
                    <button
                      key={met}
                      type="button"
                      onClick={() => setMetodoPago(met)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                        metodoPago === met
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300'
                      }`}
                    >
                      {met}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition"
              >
                Guardar suscripción
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PESTAÑA: MOVIMIENTOS (BUSCADOR, FILTROS Y MARCA VERDE EN 1 TOQUE)
// ============================================================================
function VistaMovimientos({
  movimientos,
  todosMovimientos,
  categorias,
  onToggleEstado,
  onEdit,
  onDuplicate,
  onDelete,
  onOpenQuickModal
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [catFilter, setCatFilter] = useState('todas');
  const [methodFilter, setMethodFilter] = useState('todos');
  const [showExtraFilters, setShowExtraFilters] = useState(false);

  const listaBase = useMemo(() => {
    const ids = new Set(movimientos.map((m) => m.id));
    const sinFecha = todosMovimientos.filter(
      (m) => (!m.fecha || m.fecha.trim() === '') && !ids.has(m.id)
    );
    return [...sinFecha, ...movimientos];
  }, [movimientos, todosMovimientos]);

  const filtrados = useMemo(() => {
    return listaBase.filter((m) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchConcepto = (m.concepto || '').toLowerCase().includes(q);
        const matchCat = (m.categoria || '').toLowerCase().includes(q);
        if (!matchConcepto && !matchCat) return false;
      }
      if (statusFilter === 'sucedio' && m.estado !== 'sucedio') return false;
      if (statusFilter === 'pendiente' && m.estado !== 'pendiente') return false;
      if (statusFilter === 'ingreso' && m.tipo !== 'ingreso') return false;
      if (statusFilter === 'gasto' && m.tipo !== 'gasto') return false;
      if (catFilter !== 'todas' && m.categoria !== catFilter) return false;
      if (methodFilter !== 'todos' && m.metodoPago !== methodFilter) return false;
      return true;
    });
  }, [listaBase, search, statusFilter, catFilter, methodFilter]);

  const totalesFiltrados = useMemo(() => {
    let ing = 0;
    let gas = 0;
    for (const m of filtrados) {
      if (m.tipo === 'ingreso') ing += m.montoCentavos || 0;
      else gas += m.montoCentavos || 0;
    }
    return { ing, gas };
  }, [filtrados]);

  return (
    <div className="space-y-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar concepto (ej. Desayuno, Gym, Comisión)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowExtraFilters((v) => !v)}
            className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              showExtraFilters || catFilter !== 'todas' || methodFilter !== 'todos'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Más filtros</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'todos', label: 'Todos' },
            { id: 'sucedio', label: 'Ya sucedió (Verde)' },
            { id: 'pendiente', label: 'Pendientes' },
            { id: 'gasto', label: 'Solo gastos' },
            { id: 'ingreso', label: 'Solo ingresos' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === f.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {showExtraFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Categoría</label>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="todas">Todas las categorías</option>
                {categorias.map((c) => (
                  <option key={c.id} value={c.nombre}>{c.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Método de pago</label>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              >
                <option value="todos">Todos los métodos</option>
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between px-2 text-xs text-slate-400">
        <span>{filtrados.length} {filtrados.length === 1 ? 'movimiento' : 'movimientos'}</span>
        <div className="flex items-center gap-4">
          <span className="text-emerald-400 font-semibold">+{formatMXN(totalesFiltrados.ing)}</span>
          <span className="text-rose-400 font-semibold">-{formatMXN(totalesFiltrados.gas)}</span>
        </div>
      </div>

      {filtrados.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center">
          <p className="text-slate-300 font-semibold text-sm">No hay movimientos en esta vista</p>
          <p className="text-slate-500 text-xs mt-1">
            Toca el botón verde "+" para registrar un ingreso o gasto en menos de 10 segundos.
          </p>
          <button
            onClick={onOpenQuickModal}
            className="mt-4 px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Agregar movimiento
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtrados.map((mov) => {
            const yaSucedio = mov.estado === 'sucedio';
            const esIngreso = mov.tipo === 'ingreso';

            return (
              <div
                key={mov.id}
                className={`group rounded-2xl border p-3.5 sm:p-4 transition ${
                  yaSucedio
                    ? 'bg-slate-900/95 border-emerald-500/25 hover:border-emerald-500/45'
                    : 'bg-slate-900/60 border-amber-500/25 hover:border-amber-500/45'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => onToggleEstado(mov)}
                      title={yaSucedio ? 'Ya sucedió (toca para cambiar a pendiente)' : 'Pendiente (toca para marcar verde)'}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition active:scale-90 ${
                        yaSucedio
                          ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25'
                          : 'bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                      }`}
                    >
                      {yaSucedio ? <Check className="w-5 h-5 stroke-[2.75]" /> : <Clock className="w-4 h-4" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm sm:text-base text-white truncate">
                          {mov.concepto}
                        </span>
                        {mov.esFijo && (
                          <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 text-[10px] font-semibold shrink-0">
                            Fijo
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 mt-0.5">
                        <span className={!mov.fecha ? 'text-amber-400 font-semibold' : ''}>
                          {formatFechaCorta(mov.fecha)}
                        </span>
                        <span>•</span>
                        <span>{mov.categoria || 'Otros'}</span>
                        <span>•</span>
                        <span>{mov.metodoPago || 'Débito'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="text-right">
                      <div
                        className={`font-extrabold text-sm sm:text-base ${
                          esIngreso ? 'text-emerald-400' : 'text-slate-100'
                        }`}
                      >
                        {esIngreso ? '+' : '-'}{formatMXN(mov.montoCentavos)}
                      </div>
                      <div
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          yaSucedio ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {yaSucedio ? 'Ya sucedió' : 'Pendiente'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center justify-end gap-1.5">
                  <button
                    onClick={() => onEdit(mov)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1 transition"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => onDuplicate(mov)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1 transition"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Duplicar</span>
                  </button>
                  <button
                    onClick={() => onDelete(mov)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs font-medium flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Borrar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MODAL DE REGISTRO RÁPIDO (<10 SEGUNDOS)
// ============================================================================
function QuickAddModal({
  isOpen,
  onClose,
  onSave,
  editingMovimiento,
  categorias,
  movimientosHistorial,
  defaultDate
}) {
  const [tipo, setTipo] = useState(editingMovimiento?.tipo || 'gasto');
  const [montoStr, setMontoStr] = useState(
    editingMovimiento ? (editingMovimiento.montoCentavos / 100).toString() : ''
  );
  const [concepto, setConcepto] = useState(editingMovimiento?.concepto || '');
  const [categoria, setCategoria] = useState(editingMovimiento?.categoria || 'Comida');
  const [metodoPago, setMetodoPago] = useState(editingMovimiento?.metodoPago || 'Débito');
  const [estado, setEstado] = useState(editingMovimiento?.estado || 'sucedio');
  const [fecha, setFecha] = useState(
    editingMovimiento !== null ? editingMovimiento.fecha || '' : defaultDate
  );
  const [errorMsg, setErrorMsg] = useState('');

  const montoInputRef = useRef(null);

  useEffect(() => {
    if (isOpen && !editingMovimiento) {
      setTimeout(() => {
        montoInputRef.current?.focus();
      }, 60);
    }
  }, [isOpen, editingMovimiento]);

  const sugerenciasConceptos = useMemo(() => {
    const counts = {};
    for (const m of movimientosHistorial) {
      if (m.tipo !== tipo || !m.concepto) continue;
      const key = m.concepto.trim();
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [movimientosHistorial, tipo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const montoCentavos = pesosToCentavos(montoStr);
    if (montoCentavos <= 0) {
      setErrorMsg('Escribe un monto mayor a $0.00');
      montoInputRef.current?.focus();
      return;
    }

    const conceptoFinal = concepto.trim() || (tipo === 'ingreso' ? 'Ingreso' : categoria);

    await onSave(
      {
        concepto: conceptoFinal,
        montoCentavos,
        tipo,
        fecha: fecha.trim(),
        categoria,
        metodoPago,
        estado,
        esFijo: editingMovimiento?.esFijo || false
      },
      editingMovimiento?.id || null
    );
    onClose();
  };

  const applyQuickIncomePreset = (label, pesos, catName) => {
    setTipo('ingreso');
    setMontoStr(String(pesos));
    setConcepto(label);
    if (catName) setCategoria(catName);
    setEstado('sucedio');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-slate-900 border-t sm:border border-slate-800 rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white">
            {editingMovimiento ? 'Editar movimiento' : 'Registro rápido'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => setTipo('gasto')}
              className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                tipo === 'gasto'
                  ? 'bg-rose-500 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowDownRight className="w-4 h-4" />
              Gasto
            </button>
            <button
              type="button"
              onClick={() => setTipo('ingreso')}
              className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                tipo === 'ingreso'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Ingreso
            </button>
          </div>

          {tipo === 'ingreso' && !editingMovimiento && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => applyQuickIncomePreset('Quincena', 7000, 'Otros')}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition"
              >
                + Quincena ($7,000)
              </button>
              <button
                type="button"
                onClick={() => applyQuickIncomePreset('Comisión', 1500, 'Otros')}
                className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition"
              >
                + Comisión ($1,500)
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Monto (MXN)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-500">
                $
              </span>
              <input
                ref={montoInputRef}
                type="text"
                inputMode="decimal"
                value={montoStr}
                onChange={(e) => setMontoStr(e.target.value)}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-950 border border-slate-700 text-3xl font-extrabold text-white placeholder-slate-700 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Concepto</label>
            <input
              type="text"
              value={concepto}
              onChange={(e) => setConcepto(e.target.value)}
              placeholder={tipo === 'ingreso' ? 'Ej. Quincena, Comisión, Bono...' : 'Ej. Desayuno, Transporte, Gym...'}
              className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500"
            />
            {sugerenciasConceptos.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {sugerenciasConceptos.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => setConcepto(sug)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-xs text-slate-300 transition"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Categoría</label>
            <div className="flex flex-wrap gap-1.5">
              {categorias.map((cat) => {
                const selected = categoria === cat.nombre;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoria(cat.nombre)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      selected
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {cat.nombre}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">Método de pago</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {PAYMENT_METHODS.map((met) => {
                const selected = metodoPago === met;
                return (
                  <button
                    key={met}
                    type="button"
                    onClick={() => setMetodoPago(met)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-semibold truncate transition ${
                      selected
                        ? 'bg-slate-100 text-slate-950'
                        : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {met}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">Estado</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEstado('sucedio')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    estado === 'sucedio'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-950 border border-slate-800 text-slate-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.75]" />
                  Ya sucedió
                </button>
                <button
                  type="button"
                  onClick={() => setEstado('pendiente')}
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    estado === 'pendiente'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-950 border border-slate-800 text-slate-400'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Pendiente
                </button>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-400">Fecha</label>
                <button
                  type="button"
                  onClick={() => setFecha(fecha ? '' : defaultDate)}
                  className="text-[11px] text-emerald-400 hover:underline"
                >
                  {fecha ? 'Dejar sin fecha' : 'Poner fecha de hoy'}
                </button>
              </div>
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base shadow-lg shadow-emerald-500/20 transition active:scale-[0.99]"
          >
            {editingMovimiento ? 'Guardar cambios' : 'Guardar movimiento'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// PESTAÑA: PLAN DE QUINCENA (PAGOS FIJOS RECURRENTES)
// ============================================================================
function VistaPlanQuincena({
  pagosFijos,
  setPagosFijos,
  movimientosQuincena,
  setMovimientos,
  selectedQuincena,
  quincenaKey,
  bounds,
  categorias,
  onToggleEstado,
  syncDocToCloud,
  deleteDocFromCloud,
  showToast,
  setConfirmDialog
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingFijo, setEditingFijo] = useState(null);
  const [concepto, setConcepto] = useState('');
  const [montoStr, setMontoStr] = useState('');
  const [categoria, setCategoria] = useState('Deudas');
  const [metodoPago, setMetodoPago] = useState('Débito');
  const [frecuencia, setFrecuencia] = useState('ambas');
  const [diaSugerido, setDiaSugerido] = useState('15');

  const openNewFijo = () => {
    setEditingFijo(null);
    setConcepto('');
    setMontoStr('');
    setCategoria('Deudas');
    setMetodoPago('Débito');
    setFrecuencia('ambas');
    setDiaSugerido('15');
    setShowForm(true);
  };

  const openEditFijo = (fijo) => {
    setEditingFijo(fijo);
    setConcepto(fijo.concepto);
    setMontoStr((fijo.montoCentavos / 100).toString());
    setCategoria(fijo.categoria || 'Deudas');
    setMetodoPago(fijo.metodoPago || 'Débito');
    setFrecuencia(fijo.frecuencia || 'ambas');
    setDiaSugerido(String(fijo.diaSugerido || 15));
    setShowForm(true);
  };

  const handleSaveFijo = async (e) => {
    e.preventDefault();
    const montoCentavos = pesosToCentavos(montoStr);
    if (!concepto.trim() || montoCentavos <= 0) {
      showToast('Completa concepto y monto mayor a $0', 'error');
      return;
    }

    const payload = {
      concepto: concepto.trim(),
      montoCentavos,
      categoria,
      metodoPago,
      frecuencia,
      diaSugerido: parseInt(diaSugerido, 10) || 15
    };

    if (editingFijo) {
      const updated = { ...editingFijo, ...payload };
      setPagosFijos((prev) => prev.map((f) => (f.id === editingFijo.id ? updated : f)));
      showToast('Pago fijo actualizado');
      await syncDocToCloud('pagos_fijos', editingFijo.id, updated);
    } else {
      const newId = generateLocalId('fijo');
      const newDoc = { id: newId, ...payload, creadoEn: Date.now() };
      setPagosFijos((prev) => [...prev, newDoc]);
      showToast('Pago fijo guardado en tu plantilla');
      await syncDocToCloud('pagos_fijos', newId, newDoc);
    }
    setShowForm(false);
  };

  const handleDeleteFijo = (fijo) => {
    setConfirmDialog({
      titulo: 'Quitar pago fijo',
      mensaje: `¿Eliminar "${fijo.concepto}" de tu plantilla de pagos fijos?`,
      confirmLabel: 'Sí, quitar',
      danger: true,
      onConfirm: async () => {
        setPagosFijos((prev) => prev.filter((f) => f.id !== fijo.id));
        showToast('Pago fijo eliminado');
        setConfirmDialog(null);
        await deleteDocFromCloud('pagos_fijos', fijo.id);
      }
    });
  };

  const fijosAplicables = useMemo(() => {
    return pagosFijos.filter((f) => {
      if (f.frecuencia === 'q1') return selectedQuincena.half === 1;
      if (f.frecuencia === 'q2') return selectedQuincena.half === 2;
      return true;
    });
  }, [pagosFijos, selectedQuincena.half]);

  const fijosEstadoQuincena = useMemo(() => {
    return fijosAplicables.map((fijo) => {
      const movAsociado = movimientosQuincena.find(
        (m) => m.fijoId === fijo.id || m.quincenaFijoKey === `${quincenaKey}_${fijo.id}`
      );
      return { fijo, movAsociado };
    });
  }, [fijosAplicables, movimientosQuincena, quincenaKey]);

  const pendientesDeCargar = useMemo(
    () => fijosEstadoQuincena.filter((item) => !item.movAsociado),
    [fijosEstadoQuincena]
  );

  const handleCargarPagosQuincena = async () => {
    if (pendientesDeCargar.length === 0) return;
    const mm = String(selectedQuincena.month + 1).padStart(2, '0');
    const nuevosMovs = [];

    for (const { fijo } of pendientesDeCargar) {
      let day = fijo.diaSugerido || bounds.startDay;
      if (selectedQuincena.half === 1) {
        day = Math.min(15, Math.max(1, day));
      } else {
        day = Math.min(bounds.endDay, Math.max(16, day > 15 ? day : bounds.endDay));
      }
      const fechaAsignada = `${selectedQuincena.year}-${mm}-${String(day).padStart(2, '0')}`;
      const deterministicId = `fijo_${quincenaKey}_${fijo.id}`;

      nuevosMovs.push({
        id: deterministicId,
        concepto: fijo.concepto,
        montoCentavos: fijo.montoCentavos,
        tipo: 'gasto',
        fecha: fechaAsignada,
        categoria: fijo.categoria || 'Deudas',
        metodoPago: fijo.metodoPago || 'Débito',
        estado: 'pendiente',
        esFijo: true,
        fijoId: fijo.id,
        quincenaFijoKey: `${quincenaKey}_${fijo.id}`,
        creadoEn: Date.now()
      });
    }

    setMovimientos((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const sinDuplicar = nuevosMovs.filter((n) => !existingIds.has(n.id));
      return [...sinDuplicar, ...prev];
    });

    showToast(`${nuevosMovs.length} pagos fijos cargados a esta quincena`);

    for (const m of nuevosMovs) {
      await syncDocToCloud('movimientos', m.id, m);
    }
  };

  const totalFijosQuincena = fijosAplicables.reduce((acc, f) => acc + (f.montoCentavos || 0), 0);

  return (
    <div className="space-y-5">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Plan de Quincena ({bounds.label})</h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Tus pagos fijos para esta quincena suman <strong className="text-white">{formatMXN(totalFijosQuincena)}</strong>.
            </p>
          </div>
          <button
            onClick={openNewFijo}
            className="px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-emerald-400 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
          >
            <Plus className="w-4 h-4" />
            Nuevo pago fijo
          </button>
        </div>

        {pendientesDeCargar.length > 0 && (
          <div className="mt-5 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-emerald-300">
                Tienes {pendientesDeCargar.length} {pendientesDeCargar.length === 1 ? 'pago fijo listo' : 'pagos fijos listos'} para cargar
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Se agregan como pendientes sin duplicar ninguno que ya exista.
              </div>
            </div>
            <button
              onClick={handleCargarPagosQuincena}
              className="px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm shrink-0 transition"
            >
              Cargar a esta quincena
            </button>
          </div>
        )}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <h3 className="font-bold text-base text-white mb-4">
          Checklist de pagos fijos en {bounds.label}
        </h3>

        {fijosEstadoQuincena.length === 0 ? (
          <div className="py-8 text-center bg-slate-950/50 rounded-2xl border border-slate-800/70">
            <CalendarCheck className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-300">Aún no has configurado pagos fijos para esta quincena</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Agrega aquí tu refinanciamiento ($1,000), apoyos familiares o gastos fijos quincenales para cargarlos en 1 toque.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {fijosEstadoQuincena.map(({ fijo, movAsociado }) => {
              const cargado = Boolean(movAsociado);
              const pagado = movAsociado?.estado === 'sucedio';

              return (
                <div
                  key={fijo.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-3 transition ${
                    pagado
                      ? 'bg-emerald-950/25 border-emerald-500/35'
                      : 'bg-slate-950/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {cargado ? (
                      <button
                        onClick={() => onToggleEstado(movAsociado)}
                        title={pagado ? 'Ya pagado' : 'Toca para marcar como pagado'}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition ${
                          pagado
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-emerald-500 hover:text-slate-950'
                        }`}
                      >
                        {pagado ? <Check className="w-5 h-5 stroke-[2.75]" /> : <Clock className="w-4 h-4" />}
                      </button>
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-slate-800 text-slate-500 flex items-center justify-center shrink-0 text-xs font-bold">
                        --
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{fijo.concepto}</div>
                      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                        <span>{fijo.categoria}</span>
                        <span>•</span>
                        <span>
                          {fijo.frecuencia === 'ambas'
                            ? 'Cada quincena (15 y 30)'
                            : fijo.frecuencia === 'q1'
                            ? 'Solo quincena del 15'
                            : 'Solo quincena del 30'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="font-bold text-sm text-white">{formatMXN(fijo.montoCentavos)}</div>
                      <div className={`text-[10px] font-bold uppercase ${
                        pagado ? 'text-emerald-400' : cargado ? 'text-amber-400' : 'text-slate-500'
                      }`}>
                        {pagado ? 'Pagado' : cargado ? 'Pendiente' : 'Sin cargar'}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => openEditFijo(fijo)}
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                        title="Editar plantilla"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteFijo(fijo)}
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400"
                        title="Eliminar plantilla"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">
                {editingFijo ? 'Editar pago fijo' : 'Nuevo pago fijo'}
              </h3>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveFijo} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Concepto</label>
                <input
                  type="text"
                  value={concepto}
                  onChange={(e) => setConcepto(e.target.value)}
                  placeholder="Ej. Refinanciamiento TDC, Apoyo familia..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Monto quincenal (MXN)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={montoStr}
                    onChange={(e) => setMontoStr(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-bold text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Categoría</label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.nombre}>{c.nombre}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">¿En qué quincenas se paga?</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'ambas', label: '15 y 30' },
                    { id: 'q1', label: 'Solo el 15' },
                    { id: 'q2', label: 'Solo el 30' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFrecuencia(opt.id)}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold transition ${
                        frecuencia === opt.id
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">Método de pago habitual</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAYMENT_METHODS.map((met) => (
                    <button
                      key={met}
                      type="button"
                      onClick={() => setMetodoPago(met)}
                      className={`py-2 px-3 rounded-xl text-xs font-semibold transition ${
                        metodoPago === met
                          ? 'bg-slate-100 text-slate-950'
                          : 'bg-slate-950 border border-slate-800 text-slate-300'
                      }`}
                    >
                      {met}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition"
              >
                Guardar pago fijo
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// PESTAÑA: PRESUPUESTOS POR CATEGORÍA (80%/100%) Y RESPALDO CSV
// ============================================================================
function VistaPresupuestosYRespaldo({
  categorias,
  setCategorias,
  gastoPorCategoria,
  movimientos,
  setMovimientos,
  bounds,
  syncDocToCloud,
  deleteDocFromCloud,
  showToast,
  setConfirmDialog
}) {
  const [editingCatId, setEditingCatId] = useState(null);
  const [editNombre, setEditNombre] = useState('');
  const [editLimiteStr, setEditLimiteStr] = useState('');

  const [newCatNombre, setNewCatNombre] = useState('');
  const [newCatLimiteStr, setNewCatLimiteStr] = useState('');
  const [showNewCat, setShowNewCat] = useState(false);

  const [csvPreview, setCsvPreview] = useState(null);
  const fileInputRef = useRef(null);

  const startEditCat = (cat) => {
    setEditingCatId(cat.id);
    setEditNombre(cat.nombre);
    setEditLimiteStr(cat.limiteCentavos > 0 ? (cat.limiteCentavos / 100).toString() : '');
  };

  const saveEditCat = async (cat) => {
    const nombreLimpio = editNombre.trim() || cat.nombre;
    const limiteCentavos = pesosToCentavos(editLimiteStr);

    const updated = { ...cat, nombre: nombreLimpio, limiteCentavos };
    setCategorias((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
    setEditingCatId(null);
    showToast('Presupuesto actualizado');
    await syncDocToCloud('categorias', cat.id, updated);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatNombre.trim()) return;
    const limiteCentavos = pesosToCentavos(newCatLimiteStr);
    const newId = generateLocalId('cat');
    const newCat = {
      id: newId,
      nombre: newCatNombre.trim(),
      limiteCentavos,
      color: '#10b981',
      orden: categorias.length + 1
    };

    setCategorias((prev) => [...prev, newCat]);
    setNewCatNombre('');
    setNewCatLimiteStr('');
    setShowNewCat(false);
    showToast('Categoría agregada');
    await syncDocToCloud('categorias', newId, newCat);
  };

  const handleDeleteCategory = (cat) => {
    setConfirmDialog({
      titulo: 'Eliminar categoría',
      mensaje: `¿Seguro que quieres eliminar la categoría "${cat.nombre}"?`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: async () => {
        setCategorias((prev) => prev.filter((c) => c.id !== cat.id));
        showToast('Categoría eliminada');
        setConfirmDialog(null);
        await deleteDocFromCloud('categorias', cat.id);
      }
    });
  };

  const handleExportCSV = () => {
    const headers = ['Concepto', 'Fecha', 'Tipo', 'Monto', 'Categoria', 'MetodoPago', 'Estado'];
    const escapeCSV = (val) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = movimientos.map((m) =>
      [
        escapeCSV(m.concepto),
        escapeCSV(m.fecha || ''),
        escapeCSV(m.tipo),
        escapeCSV(((m.montoCentavos || 0) / 100).toFixed(2)),
        escapeCSV(m.categoria || 'Otros'),
        escapeCSV(m.metodoPago || 'Débito'),
        escapeCSV(m.estado || 'sucedio')
      ].join(',')
    );

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Respaldo_Control_Quincenal_${getTodayStr()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Respaldo descargado (${movimientos.length} movimientos)`);
  };

  const parseCSVLine = (line) => {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const rawText = String(ev.target?.result || '').replace(/^\uFEFF/, '');
      const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        showToast('El archivo CSV no tiene registros válidos', 'error');
        return;
      }

      const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
      const idxConcepto = headers.findIndex((h) => h.includes('concepto'));
      const idxFecha = headers.findIndex((h) => h.includes('fecha'));
      const idxTipo = headers.findIndex((h) => h.includes('tipo'));
      const idxMonto = headers.findIndex((h) => h.includes('monto'));
      const idxCat = headers.findIndex((h) => h.includes('categoria') || h.includes('categoría'));
      const idxMet = headers.findIndex((h) => h.includes('metodo') || h.includes('método'));
      const idxEst = headers.findIndex((h) => h.includes('estado'));

      if (idxConcepto === -1 || idxMonto === -1) {
        showToast('El CSV debe tener al menos columnas "Concepto" y "Monto"', 'error');
        return;
      }

      const parsedRows = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = parseCSVLine(lines[i]);
        const concepto = cols[idxConcepto] || 'Movimiento importado';
        const montoCentavos = pesosToCentavos(cols[idxMonto]);
        if (montoCentavos <= 0) continue;

        const fecha = idxFecha !== -1 ? cols[idxFecha] || '' : '';
        const tipoRaw = idxTipo !== -1 ? (cols[idxTipo] || '').toLowerCase() : 'gasto';
        const tipo = tipoRaw.includes('ing') ? 'ingreso' : 'gasto';
        const categoria = idxCat !== -1 && cols[idxCat] ? cols[idxCat] : 'Otros';
        const metodoPago = idxMet !== -1 && cols[idxMet] ? cols[idxMet] : 'Débito';
        const estRaw = idxEst !== -1 ? (cols[idxEst] || '').toLowerCase() : 'sucedio';
        const estado = estRaw.includes('pend') ? 'pendiente' : 'sucedio';

        const esDuplicado = movimientos.some(
          (existing) =>
            existing.concepto.trim().toLowerCase() === concepto.trim().toLowerCase() &&
            existing.montoCentavos === montoCentavos &&
            (existing.fecha || '') === fecha &&
            existing.tipo === tipo
        );

        parsedRows.push({
          concepto,
          fecha,
          tipo,
          montoCentavos,
          categoria,
          metodoPago,
          estado,
          esDuplicado
        });
      }

      setCsvPreview(parsedRows);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  };

  const confirmImportCSV = async (skipDuplicates = true) => {
    if (!csvPreview) return;
    const toImport = skipDuplicates
      ? csvPreview.filter((r) => !r.esDuplicado)
      : csvPreview;

    if (toImport.length === 0) {
      showToast('No hay filas nuevas para importar');
      setCsvPreview(null);
      return;
    }

    const nuevosDocs = toImport.map((row) => {
      const { esDuplicado, ...cleanRow } = row;
      return {
        id: generateLocalId('csv'),
        ...cleanRow,
        esFijo: false,
        creadoEn: Date.now()
      };
    });

    setMovimientos((prev) => [...nuevosDocs, ...prev]);
    showToast(`${nuevosDocs.length} movimientos importados con éxito`);
    setCsvPreview(null);

    for (const d of nuevosDocs) {
      await syncDocToCloud('movimientos', d.id, d);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">Presupuesto por categoría</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Define un límite por quincena ({bounds.label}). Te avisaremos al llegar al 80% y al 100%.
            </p>
          </div>
          <button
            onClick={() => setShowNewCat((v) => !v)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-emerald-400 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nueva categoría
          </button>
        </div>

        {showNewCat && (
          <form onSubmit={handleAddCategory} className="mb-5 p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newCatNombre}
              onChange={(e) => setNewCatNombre(e.target.value)}
              placeholder="Nombre (ej. Mascotas, Café...)"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
              required
            />
            <input
              type="text"
              inputMode="decimal"
              value={newCatLimiteStr}
              onChange={(e) => setNewCatLimiteStr(e.target.value)}
              placeholder="Límite quincenal ($)"
              className="w-full sm:w-44 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
            >
              Agregar
            </button>
          </form>
        )}

        <div className="space-y-3">
          {categorias.map((cat) => {
            const gastado = gastoPorCategoria[cat.nombre]?.total || 0;
            const tieneLimite = cat.limiteCentavos > 0;
            const realPct = tieneLimite ? Math.round((gastado / cat.limiteCentavos) * 100) : 0;
            const barPct = Math.min(100, realPct);
            const isEditing = editingCatId === cat.id;

            let statusColor = 'bg-emerald-500';
            let badgeText = null;
            if (tieneLimite && realPct >= 100) {
              statusColor = 'bg-rose-500';
              badgeText = { label: `Excedido (${realPct}%)`, cls: 'bg-rose-500/20 text-rose-300 border-rose-500/30' };
            } else if (tieneLimite && realPct >= 80) {
              statusColor = 'bg-amber-400';
              badgeText = { label: `Alerta ${realPct}%`, cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
            }

            return (
              <div key={cat.id} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800">
                {isEditing ? (
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <input
                      type="text"
                      value={editNombre}
                      onChange={(e) => setEditNombre(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                    />
                    <div className="relative sm:w-44">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xs">$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={editLimiteStr}
                        onChange={(e) => setEditLimiteStr(e.target.value)}
                        placeholder="0 = sin límite"
                        className="w-full pl-7 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => saveEditCat(cat)}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={() => setEditingCatId(null)}
                        className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-sm text-white truncate">{cat.nombre}</span>
                        {badgeText && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badgeText.cls}`}>
                            {badgeText.label}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right text-xs">
                          <span className="font-bold text-slate-200">{formatMXN(gastado)}</span>
                          <span className="text-slate-500">
                            {tieneLimite ? ` / ${formatMXN(cat.limiteCentavos)}` : ' (sin límite)'}
                          </span>
                        </div>
                        <button
                          onClick={() => startEditCat(cat)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white"
                          title="Editar límite o nombre"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {!DEFAULT_CATEGORIES.some((d) => d.id === cat.id) && (
                          <button
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                            title="Eliminar categoría"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {tieneLimite && (
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-3">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${statusColor}`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RESPALDO CSV */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6">
        <h3 className="text-lg font-bold text-white">Respaldo en CSV (Excel / Google Sheets)</h3>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Descarga todos tus movimientos en formato CSV listo para abrir en Excel o Sheets, o restaura un archivo previo en cualquiera de tus dispositivos.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
          <button
            onClick={handleExportCSV}
            className="py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Exportar respaldo (.CSV)
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            <Upload className="w-4 h-4 text-sky-400" />
            Importar respaldo (.CSV)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {csvPreview && (
          <div className="mt-5 p-4 rounded-2xl bg-slate-950 border border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">
                Vista previa ({csvPreview.length} filas detectadas)
              </span>
              <button onClick={() => setCsvPreview(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {csvPreview.some((r) => r.esDuplicado) && (
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
                Detectamos {csvPreview.filter((r) => r.esDuplicado).length} registros que ya existen en tu cuenta.
              </div>
            )}

            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
              {csvPreview.slice(0, 15).map((row, idx) => (
                <div
                  key={idx}
                  className={`p-2 rounded-lg flex items-center justify-between ${
                    row.esDuplicado ? 'bg-amber-950/30 text-amber-200/70' : 'bg-slate-900 text-slate-200'
                  }`}
                >
                  <span className="truncate pr-2">
                    {row.esDuplicado && '[Duplicado] '}
                    {row.concepto} ({row.fecha || 'Sin fecha'})
                  </span>
                  <span className="font-bold shrink-0">{formatMXN(row.montoCentavos)}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                onClick={() => confirmImportCSV(true)}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Importar solo nuevos ({csvPreview.filter((r) => !r.esDuplicado).length})
              </button>
              {csvPreview.some((r) => r.esDuplicado) && (
                <button
                  onClick={() => confirmImportCSV(false)}
                  className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-xs"
                >
                  Importar todos ({csvPreview.length})
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}