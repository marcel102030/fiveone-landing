import { lazy, Suspense, useSyncExternalStore } from "react";
import {
  Route,
  BrowserRouter as Router,
  Routes,
  useLocation,
  useNavigate,
  useSearchParams,
  Navigate,
} from "react-router-dom";

import Home from "./features/institucional/pages/Home";
import AdminGuard from "./features/plataforma/guards/AdminGuard";
import MemberGuard from "./features/plataforma/guards/MemberGuard";
import StudentGuard from "./features/plataforma/guards/StudentGuard";
import { AuthProvider } from "./shared/contexts/AuthContext";
import { PageLoader } from "./shared/components/ui/Spinner";
import { ErrorBoundary } from "./shared/components/ErrorBoundary";

import "./App.css";

import Footer from "./shared/components/layout/Footer/Footer";
import Navbar from "./shared/components/layout/Navbar/Navbar";
import ScrollToTop from "./shared/components/layout/ScrollToTop/ScrollToTop";
import { REDE_PAGE_SLUGS, REDE_SLUGS_SHARED_WITH_FIVEONE } from "./features/rede/site/redeLinks";
import ScrollToTopOnMount from "./shared/components/layout/ScrollToTop/ScrollToTopOnMount";
import PWAInstallBanner from "./shared/components/PWAInstallBanner/PWAInstallBanner";
import { focusStore } from "./shared/state/focusMode";

// ── Lazy chunks: cada rota vira um chunk separado ─────────────────────────────
const BlogList = lazy(() => import("./features/institucional/pages/BlogList"));
const Quiz = lazy(() => import("./features/institucional/pages/Quiz"));
const JornadaCrista = lazy(() => import("./features/institucional/pages/JornadaCrista"));
const About = lazy(() => import("./features/institucional/pages/About"));
const Contact = lazy(() => import("./features/institucional/pages/Contact"));
const Cursos = lazy(() => import("./features/institucional/pages/Cursos"));
const DomPage = lazy(() => import("./features/institucional/pages/DomPage"));
const Treinamentos = lazy(() => import("./features/institucional/pages/Treinamentos"));
const BlogPostPage = lazy(() => import("./features/institucional/pages/BlogPostPage"));
const Ministerio = lazy(() => import("./features/institucional/pages/Ministerio"));
const RedeHome = lazy(() => import("./features/rede/site/RedeHome"));
const RedeSitePage = lazy(() => import("./features/rede/site/RedeSitePage"));
const RedeArtigo = lazy(() => import("./features/rede/site/pages/RedeArtigo"));
const Plataforma = lazy(() => import("./features/plataforma/pages/plataforma"));
const LoginAluno = lazy(() => import("./features/plataforma/pages/loginAluno"));
const CursoModulos = lazy(() => import("./features/plataforma/pages/CursoModulos"));
const CursoStreamer = lazy(() => import("./features/plataforma/pages/CursoStreamer"));
const PerfilAluno = lazy(() => import("./features/plataforma/pages/PerfilAluno"));
const AdminChurches = lazy(() => import("./features/plataforma/pages/admin/AdminChurches"));
const AdminRedeIgrejas = lazy(() => import("./features/rede/pages/admin/AdminRedeIgrejas"));
const RedeCadastroMembro = lazy(() => import("./features/rede/pages/RedeCadastroMembro"));
const AdminLogin = lazy(() => import("./features/plataforma/pages/admin/AdminLogin"));
const MemberLayout = lazy(() => import("./features/rede/pages/membro/MemberLayout"));
const MemberDashboard = lazy(() => import("./features/rede/pages/membro/MemberDashboard"));
const MemberPlaceholder = lazy(() => import("./features/rede/pages/membro/MemberPlaceholder"));
const MemberHouse = lazy(() => import("./features/rede/pages/membro/MemberHouse"));
const MemberDiscipulado = lazy(() => import("./features/rede/pages/membro/MemberDiscipulado"));
const MemberTracks = lazy(() => import("./features/rede/pages/membro/MemberTracks"));
const MemberNotices = lazy(() => import("./features/rede/pages/membro/MemberNotices"));
const AdministracaoFiveOne = lazy(() => import("./features/plataforma/pages/admin/AdministracaoFiveOne"));
const AdminAlunos = lazy(() => import("./features/plataforma/pages/admin/Alunos"));
const AdminConteudoPlataforma = lazy(() => import("./features/plataforma/pages/admin/ConteudoPlataforma"));
const AdminRelatorioQuiz = lazy(() => import("./features/plataforma/pages/admin/RelatorioQuiz"));
const AdminBlogSite = lazy(() => import("./features/plataforma/pages/admin/BlogSite"));
const ModeracaoComentarios = lazy(() => import("./features/plataforma/pages/admin/ModeracaoComentarios"));
const EmitirCertificados = lazy(() => import("./features/plataforma/pages/admin/EmitirCertificados"));
const GerenciarAdmins = lazy(() => import("./features/plataforma/pages/admin/GerenciarAdmins"));
const CalendarioConteudo = lazy(() => import("./features/plataforma/pages/admin/CalendarioConteudo"));
const AdminVendas = lazy(() => import("./features/plataforma/pages/admin/Vendas"));
const ModeracaoBlog = lazy(() => import("./features/plataforma/pages/admin/ModeracaoBlog"));
const ChurchReport = lazy(() => import("./features/rede/pages/ChurchReport"));
const ChurchCreateInvite = lazy(() => import("./features/rede/pages/ChurchCreateInvite"));
const CopyLink = lazy(() => import("./features/rede/pages/CopyLink"));
const MentoriaForm = lazy(() => import("./features/institucional/pages/forms/MentoriaForm"));
const PalestraForm = lazy(() => import("./features/institucional/pages/forms/PalestraForm"));
const TreinamentoForm = lazy(() => import("./features/institucional/pages/forms/TreinamentoForm"));
const ImersaoForm = lazy(() => import("./features/institucional/pages/forms/ImersaoForm"));
const EsqueciSenha = lazy(() => import("./features/plataforma/pages/EsqueciSenha"));
const RedefinirSenha = lazy(() => import("./features/plataforma/pages/RedefinirSenha"));
const MeuProgresso = lazy(() => import("./features/plataforma/pages/MeuProgresso"));
const MeusCertificados = lazy(() => import("./features/plataforma/pages/MeusCertificados"));
const CertificadoPublico = lazy(() => import("./features/plataforma/pages/CertificadoPublico"));
const QuizResult = lazy(() => import("./features/institucional/pages/QuizResult"));
const PoliticaPrivacidade = lazy(() => import("./features/institucional/pages/PoliticaPrivacidade"));
const CursoApologetica = lazy(() => import("./features/institucional/pages/CursoApologetica"));
const CursoVivaSeuChamado = lazy(() => import("./features/institucional/pages/CursoVivaSeuChamado"));
const LpApologetica = lazy(() => import("./features/institucional/pages/LpApologetica"));
const Links = lazy(() => import("./features/institucional/pages/Links"));
const MeuPdf = lazy(() => import("./features/institucional/pages/MeuPdf"));

function RedirectWithQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

// Guard removido — o middleware server-side (_middleware.ts) já faz o redirect
// inicial de escolafiveone.com → /plataforma. O React Router cuida da
// navegação interna normalmente sem interferência.

function AppContent() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isQuizFocus = useSyncExternalStore(focusStore.subscribe, focusStore.get, focusStore.get);

  const isInviteTest =
    (location.pathname === "/descubra-seu-dom" ||
      location.pathname === "/teste-dons" ||
      location.pathname === "/quiz") &&
    searchParams.has("churchSlug");

  const handleLogin = () => {
    const next = searchParams.get("next");
    const safeNext =
      typeof next === "string" &&
      next.startsWith("/") &&
      !next.startsWith("//") &&
      !next.startsWith("/\\") &&
      next !== "/login-aluno"
        ? next
        : null;

    navigate(safeNext || "/plataforma", { replace: true });
  };

  const isIgrejasStandalone =
    location.pathname === "/igrejas" ||
    location.pathname === "/rede-igrejas" ||
    location.pathname.startsWith("/rede-igrejas/");

  // Domínio próprio da Rede: redeigrejanascasas.com serve a página da rede em
  // "/" e esconde a navbar/rodapé institucionais (a rede tem header próprio).
  const isRedeDomain =
    typeof window !== "undefined" &&
    (window.location.hostname === "redeigrejanascasas.com" ||
      window.location.hostname === "www.redeigrejanascasas.com");

  // Páginas do site da rede: têm botão de WhatsApp próprio no canto da tela.
  const isRedeSitePage =
    isIgrejasStandalone ||
    (isRedeDomain &&
      (location.pathname === "/" ||
        REDE_PAGE_SLUGS.some((slug) => location.pathname === `/${slug}`)));

  const hideLayout =
    location.pathname === "/links" ||
    location.pathname.startsWith("/lp/") ||
    location.pathname === "/plataforma" ||
    location.pathname === "/login-aluno" ||
    location.pathname === "/esqueci-senha" ||
    location.pathname === "/redefinir-senha" ||
    location.pathname === "/streamer-apostolo" ||
    location.pathname === "/streamer-mestre" ||
    location.pathname === "/modulos-mestre" ||
    location.pathname.startsWith("/curso/") ||
    location.pathname === "/perfil" ||
    location.pathname === "/meu-progresso" ||
    location.pathname === "/certificados" ||
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/membro") ||
    location.pathname.startsWith("/relatorio") ||
    location.pathname.startsWith("/relatorio") ||
    (location.pathname.startsWith("/r/")) ||
    location.pathname === "/cadastrar-igreja" ||
    location.pathname === "/copiar" ||
    location.pathname.startsWith("/rede/cadastro") ||
    location.pathname.startsWith("/certificado/") ||
    // Modo foco: só quando o teste está sendo feito (não na intro)
    isQuizFocus ||
    isInviteTest ||
    isIgrejasStandalone ||
    isRedeDomain;

  // Página de venda: cabeçalho próprio (logo + "Já sou aluno"), sem o menu do
  // site nem a seta de voltar ao topo. O rodapé continua.
  const isSalesPage = location.pathname.replace(/\/+$/, "") === "/cursos/viva-o-seu-chamado";

  return (
    <>
      <ScrollToTopOnMount />
      <div className={`app ${hideLayout ? "plataforma-mode no-navbar-padding" : isSalesPage ? "no-navbar-padding pb-20 lg:pb-0 bg-navy-light" : ""}`}>
        {!hideLayout && !isSalesPage && <Navbar />}
        <main>
          <ErrorBoundary scope="route">
          <Suspense fallback={<PageLoader label="Carregando…" />}>
          <Routes>
            <Route path="/" element={isRedeDomain ? <RedeHome /> : <Home />} />
            <Route path="/admin" element={<AdminLogin />} />
            <Route
              path="/admin/administracao"
              element={
                <AdminGuard>
                  <AdministracaoFiveOne />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/alunos"
              element={
                <AdminGuard>
                  <AdminAlunos />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/conteudo"
              element={
                <AdminGuard>
                  <AdminConteudoPlataforma />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/igrejas"
              element={
                <AdminGuard>
                  <AdminChurches />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/rede-igrejas"
              element={
                <AdminGuard>
                  <AdminRedeIgrejas />
                </AdminGuard>
              }
            />
            <Route
              path="/membro"
              element={
                <MemberGuard>
                  <MemberLayout />
                </MemberGuard>
              }
            >
              <Route index element={<MemberDashboard />} />
              <Route path="igreja" element={<MemberHouse />} />
              <Route path="discipulado" element={<MemberDiscipulado />} />
              <Route path="trilhas" element={<MemberTracks />} />
              <Route path="avisos" element={<MemberNotices />} />
              <Route path="oracao" element={<MemberPlaceholder title="Pedidos de oracao" />} />
              <Route path="perfil-ministerial" element={<MemberPlaceholder title="Meu Perfil Ministerial" />} />
            </Route>
            <Route path="/rede/cadastro" element={<RedeCadastroMembro />} />
            <Route
              path="/admin/relatorio-quiz"
              element={
                <AdminGuard>
                  <AdminRelatorioQuiz />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/blog"
              element={
                <AdminGuard>
                  <AdminBlogSite />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/moderacao"
              element={
                <AdminGuard>
                  <ModeracaoComentarios />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/certificados"
              element={
                <AdminGuard>
                  <EmitirCertificados />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/admins"
              element={
                <AdminGuard>
                  <GerenciarAdmins />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/calendario"
              element={
                <AdminGuard>
                  <CalendarioConteudo />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/vendas"
              element={
                <AdminGuard>
                  <AdminVendas />
                </AdminGuard>
              }
            />
            <Route
              path="/admin/moderacao-blog"
              element={
                <AdminGuard>
                  <ModeracaoBlog />
                </AdminGuard>
              }
            />
            <Route path="/relatorio/:slug" element={<ChurchReport />} />
            <Route path="/r/:slug" element={<ChurchReport />} />
            <Route path="/resultado/:token" element={<QuizResult />} />
            <Route path="/meu-pdf" element={<MeuPdf />} />
            <Route path="/cadastrar-igreja" element={<ChurchCreateInvite />} />
            <Route path="/copiar" element={<CopyLink />} />
            <Route
              path="/quem-somos"
              element={isRedeDomain ? <RedeSitePage slug="quem-somos" /> : <About />}
            />
            <Route path="/descubra-seu-dom" element={<Quiz />} />
            <Route path="/jornada-crista" element={<JornadaCrista />} />
            <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />
            <Route path="/teste-dons" element={<RedirectWithQuery to="/descubra-seu-dom" />} />
            <Route path="/quiz" element={<RedirectWithQuery to="/descubra-seu-dom" />} />
            <Route path="/cursos" element={<Cursos />} />
            <Route path="/dom/:slug" element={<DomPage />} />
            <Route path="/treinamentos" element={<Treinamentos />} />
            <Route path="/formacao-ministerial" element={<Navigate to="/cursos" replace />} />
            <Route path="/para-ler" element={<BlogList />} />
            <Route path="/para-ler/:postId" element={<BlogPostPage />} />
            <Route path="/para-ler/:slug" element={<BlogPostPage />} />
            <Route
              path="/contato"
              element={isRedeDomain ? <RedeSitePage slug="contato" /> : <Contact />}
            />
            <Route path="/ministerios/:nome" element={<Ministerio />} />
            <Route path="/rede-igrejas" element={<RedeHome />} />
            {REDE_PAGE_SLUGS.map((slug) => (
              <Route
                key={slug}
                path={`/rede-igrejas/${slug}`}
                element={<RedeSitePage slug={slug} />}
              />
            ))}
            {/* No domínio da rede as páginas ficam na raiz (/valores, /casas…). */}
            {isRedeDomain &&
              REDE_PAGE_SLUGS.filter((slug) => !REDE_SLUGS_SHARED_WITH_FIVEONE.includes(slug)).map((slug) => (
                <Route key={`rede-${slug}`} path={`/${slug}`} element={<RedeSitePage slug={slug} />} />
              ))}
            <Route path="/rede-igrejas/como-funciona" element={<RedeArtigo slug="como-funciona" />} />
            <Route path="/rede-igrejas/rede-five-one" element={<RedeArtigo slug="rede-five-one" />} />
            <Route path="/rede-igrejas/o-que-e-five-one" element={<RedeArtigo slug="o-que-e-five-one" />} />
            <Route path="/igrejas" element={<Navigate to="/rede-igrejas" replace />} />
            <Route path="/solucoes/mentoria-individual" element={<MentoriaForm />} />
            <Route path="/solucoes/palestra-introdutoria" element={<PalestraForm />} />
            <Route path="/solucoes/treinamento-lideranca" element={<TreinamentoForm />} />
            <Route path="/solucoes/imersao-ministerial" element={<ImersaoForm />} />
            <Route path="/solucoes" element={<Navigate to="/cursos" replace />} />
            <Route path="/cursos/apologetica" element={<CursoApologetica />} />
            <Route path="/cursos/viva-o-seu-chamado" element={<CursoVivaSeuChamado />} />
            <Route path="/lp/apologetica" element={<LpApologetica />} />
            <Route path="/links" element={<Links />} />
            <Route
              path="/plataforma"
              element={
                <StudentGuard>
                  <Plataforma />
                </StudentGuard>
              }
            />
            {/* Rotas genéricas de curso — use estas para novos cursos */}
            <Route
              path="/curso/:courseId/modulos"
              element={
                <StudentGuard>
                  <CursoModulos />
                </StudentGuard>
              }
            />
            <Route
              path="/curso/:courseId/aula"
              element={
                <StudentGuard>
                  <CursoStreamer />
                </StudentGuard>
              }
            />
            {/* Redirecionamentos das URLs legadas para o caminho /curso/:id/... */}
            <Route path="/streamer-apostolo" element={<Navigate to="/curso/APOSTOLO/aula" replace />} />
            <Route path="/streamer-mestre" element={<Navigate to="/curso/MESTRE/aula" replace />} />
            <Route path="/modulos-mestre" element={<Navigate to="/curso/MESTRE/modulos" replace />} />
            <Route
              path="/perfil"
              element={
                <StudentGuard>
                  <PerfilAluno />
                </StudentGuard>
              }
            />
            <Route
              path="/meu-progresso"
              element={
                <StudentGuard>
                  <MeuProgresso />
                </StudentGuard>
              }
            />
            <Route
              path="/certificados"
              element={
                <StudentGuard>
                  <MeusCertificados />
                </StudentGuard>
              }
            />
            <Route path="/certificado/:verifyCode" element={<CertificadoPublico />} />
            <Route path="/login-aluno"    element={<LoginAluno onLogin={handleLogin} />} />
            <Route path="/esqueci-senha"  element={<EsqueciSenha />} />
            <Route path="/redefinir-senha" element={<RedefinirSenha />} />
          </Routes>
          </Suspense>
          </ErrorBoundary>
        </main>
        {!isRedeSitePage && !isSalesPage && <ScrollToTop />}
        {!hideLayout && !isInviteTest && <Footer />}
      </div>
      {/* Banner de instalação do app apenas na plataforma (aluno logado) */}
      {hideLayout && <PWAInstallBanner />}
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
