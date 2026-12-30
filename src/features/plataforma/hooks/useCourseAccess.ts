import { useEffect, useState } from 'react';
import { getCurrentUserId } from '../../../shared/utils/user';
import { useAuth } from '../../../shared/contexts/AuthContext';
import { usePlatformUserProfile } from './usePlatformUserProfile';
import { getCourseEnrollment, getEnrollments } from '../services/userAccount';
import { fetchEntryStage } from '../services/entryStage';
import { fetchCompletionsForUser } from '../services/completions';
import {
  computeStageGates,
  isJornadaCourse,
  makeIsStageCompleted,
  stageGateLabel,
  StageGate,
} from '../services/stageGating';

/** Cursos vendidos à parte da Jornada → página de vendas de cada um. */
export const STANDALONE_SALES_PAGES: Record<string, string> = {
  VIVA_CHAMADO: 'https://fiveonemovement.com/cursos/viva-o-seu-chamado',
};

export function isStandaloneCourse(courseId: string): boolean {
  return courseId in STANDALONE_SALES_PAGES;
}

export type CourseAccess =
  | { status: 'loading' }
  | { status: 'not_bought' }
  | { status: 'expired'; expiresAt: string }
  | { status: 'stage_locked'; gate: StageGate; label: string }
  | { status: 'ok' };

/**
 * Decide se o aluno pode entrar num curso da Jornada:
 * - precisa ter COMPRADO (matrícula em algum curso da Jornada — o webhook da Hotmart cria);
 * - e a etapa precisa estar liberada pelo drip de etapas (a partir da etapa do teste).
 * Admin e cursos fora da Jornada passam direto.
 */
export function useCourseAccess(courseId: string): CourseAccess {
  const { email: authEmail } = useAuth();
  const { profile } = usePlatformUserProfile();
  const isAdmin = profile?.role === 'ADMIN';
  const [access, setAccess] = useState<CourseAccess>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const uid = getCurrentUserId() || authEmail || profile?.email || null;

    // Curso avulso vendido à parte: exige matrícula nele (o webhook cria).
    if (isStandaloneCourse(courseId)) {
      if (isAdmin) { setAccess({ status: 'ok' }); return; }
      if (!uid) { setAccess({ status: 'not_bought' }); return; }
      setAccess({ status: 'loading' });
      getCourseEnrollment(uid, courseId)
        .then(({ status, expiresAt }) => {
          if (cancelled) return;
          if (status === 'expired' && expiresAt) setAccess({ status: 'expired', expiresAt });
          else setAccess({ status: status === 'active' ? 'ok' : 'not_bought' });
        })
        .catch(() => { if (!cancelled) setAccess({ status: 'not_bought' }); });
      return () => { cancelled = true; };
    }
    // Demais cursos fora da Jornada: sem trava.
    if (!isJornadaCourse(courseId)) { setAccess({ status: 'ok' }); return; }
    // Admin não precisa ter comprado, MAS ainda vê o drip de etapas (pra testar
    // a experiência real do aluno). Sem usuário e sem ser admin → "compre".
    if (!uid) { setAccess(isAdmin ? { status: 'ok' } : { status: 'not_bought' }); return; }

    setAccess({ status: 'loading' });
    Promise.all([
      getEnrollments(uid).catch(() => [] as string[]),
      fetchEntryStage(uid).catch(() => null),
      fetchCompletionsForUser(uid).catch(() => [] as string[]),
    ]).then(([enrolled, entryStage, completedList]) => {
      if (cancelled) return;
      // "Comprou a Jornada" = matriculado em pelo menos um curso da Jornada.
      // Admin pula essa checagem (mas não a trava de etapa abaixo).
      const ownsJornada = enrolled.some((id) => isJornadaCourse(id));
      if (!ownsJornada && !isAdmin) { setAccess({ status: 'not_bought' }); return; }
      const completed = new Set(completedList);
      const gates = computeStageGates(entryStage, makeIsStageCompleted(completed));
      const gate = gates.get(courseId) ?? 'available';
      if (gate === 'available') setAccess({ status: 'ok' });
      else setAccess({ status: 'stage_locked', gate, label: stageGateLabel(gate) });
    });
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, authEmail, isAdmin, profile?.email]);

  return access;
}
