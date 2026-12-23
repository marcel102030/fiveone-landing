import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import StreamerMestre from './streamerMestre';
import { isCourseLocked, hasEarlyAccess } from '../config/courseLaunch';
import { usePlatformUserProfile } from '../hooks/usePlatformUserProfile';
import { getCurrentUserId } from '../../../shared/utils/user';
import { listLessons, LessonRef } from '../services/platformContent';
import { computeLessonGates } from '../services/lessonGating';
import { listCompletedLessonIds } from '../../../shared/utils/completedLessons';
import { useCourseAccess } from '../hooks/useCourseAccess';

interface Props {
  courseId?: string;
}

const CursoStreamer = ({ courseId }: Props) => {
  const { courseId: paramId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const id = courseId || paramId || '';
  const vid = searchParams.get('vid') || '';
  const { profile } = usePlatformUserProfile();
  const isAdmin = profile?.role === 'ADMIN';
  const allowed = isAdmin || hasEarlyAccess(id, getCurrentUserId() || profile?.email || null);
  const access = useCourseAccess(id);

  // Pré-venda: bloqueia o acesso direto à aula (por URL) até o lançamento.
  // Manda para a tela do curso, que mostra o contador "abre em ...".
  // Admins e e-mails com acesso antecipado passam direto.
  if (isCourseLocked(id) && !allowed) {
    return <Navigate to={`/curso/${id}/modulos`} replace />;
  }

  // Trava por compra + drip de etapas: sem acesso, volta para a tela do curso
  // (que mostra "adquira" ou "etapa bloqueada"). Enquanto resolve, não renderiza o player.
  if (access.status === 'loading') return null;
  if (access.status !== 'ok') {
    return <Navigate to={`/curso/${id}/modulos`} replace />;
  }

  // Trava do "drip": aula travada (sequência) ou "em breve" não abre por URL.
  // Admins passam direto (para revisar). Usa as conclusões locais (sincronizadas
  // pela tela de módulos); o banco é a fonte de verdade na reconciliação.
  if (!isAdmin && vid) {
    const lessons = listLessons({ ministryId: id, onlyPublished: true, onlyActive: true, includeComingSoon: true });
    const completed = new Set(listCompletedLessonIds());
    const isCompleted = (l: LessonRef) => completed.has(l.videoId) || completed.has(l.id);
    const gates = computeLessonGates(lessons, isCompleted);
    const target = lessons.find((l) => l.videoId === vid || l.id === vid);
    if (target && gates.get(target.id) !== 'available') {
      return <Navigate to={`/curso/${id}/modulos`} replace />;
    }
  }

  return <StreamerMestre ministryId={id} />;
};

export default CursoStreamer;
