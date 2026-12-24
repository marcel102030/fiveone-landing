import { useEffect, useRef, useState } from "react";

// Página de entrega do PDF pago do Teste dos 5 Ministérios.
// A pessoa chega aqui depois de pagar na Hotmart (página de obrigado).
// Lê o token do resultado (query ?t= ou localStorage), checa o pagamento e,
// quando confirmado, libera o download (o PDF também vai no e-mail pelo webhook).

const NAVY = "#0a192f";
const NAVY2 = "#112240";
const MINT = "#64ffda";

type Status = "loading" | "paid" | "pending" | "notoken";

function getToken(): string {
  try {
    const u = new URL(window.location.href);
    const q = (u.searchParams.get("t") || u.searchParams.get("token") || "").trim();
    if (q) {
      try { localStorage.setItem("fiveone_pdf_token", q); } catch { /* ignore */ }
      return q;
    }
    return (localStorage.getItem("fiveone_pdf_token") || "").trim();
  } catch {
    return "";
  }
}

export default function MeuPdf() {
  const [status, setStatus] = useState<Status>("loading");
  const [checking, setChecking] = useState(false);
  const tokenRef = useRef<string>("");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const triesRef = useRef(0);

  const check = async (token: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/quiz-pdf-status?token=${encodeURIComponent(token)}`);
      const data = await res.json();
      if (data?.ok && data?.paid) {
        setStatus("paid");
        return true;
      }
      setStatus("pending");
      return false;
    } catch {
      setStatus("pending");
      return false;
    }
  };

  useEffect(() => {
    const token = getToken();
    tokenRef.current = token;
    if (!token) {
      setStatus("notoken");
      return;
    }
    // Checa já e começa a repetir (o pagamento costuma cair em segundos).
    void check(token);
    pollRef.current = setInterval(async () => {
      triesRef.current += 1;
      const done = await check(token);
      if (done || triesRef.current > 40) {
        if (pollRef.current) clearInterval(pollRef.current);
      }
    }, 4000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const handleManualCheck = async () => {
    const token = tokenRef.current;
    if (!token) return;
    setChecking(true);
    await check(token);
    setChecking(false);
  };

  const handleDownload = () => {
    const token = tokenRef.current;
    if (!token) return;
    window.location.href = `/api/quiz-pdf-download?token=${encodeURIComponent(token)}`;
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: `linear-gradient(135deg, ${NAVY} 0%, ${NAVY2} 100%)`,
      color: "#fff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px 16px",
      fontFamily: "'Inter','Segoe UI',system-ui,-apple-system,sans-serif",
    }}>
      <div style={{
        width: "100%",
        maxWidth: 520,
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.08)",
        borderRadius: 20,
        padding: "40px 28px",
        textAlign: "center",
        boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
      }}>
        <p style={{ margin: "0 0 6px", color: MINT, fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" }}>
          Teste dos 5 Ministérios
        </p>

        {status === "loading" && (
          <>
            <h1 style={h1}>Carregando…</h1>
            <p style={p}>Só um instante enquanto verificamos o seu PDF.</p>
          </>
        )}

        {status === "paid" && (
          <>
            <div style={{ fontSize: 46, marginBottom: 8 }}>🎉</div>
            <h1 style={h1}>Seu PDF está pronto!</h1>
            <p style={p}>
              Pagamento confirmado. Baixe agora o seu <strong>Perfil Ministerial completo</strong> —
              enviamos uma cópia pro seu e-mail também.
            </p>
            <button onClick={handleDownload} style={btnPrimary}>📄 Baixar meu PDF</button>
            <p style={{ ...p, fontSize: 13, marginTop: 18, opacity: 0.7 }}>
              Não chegou o e-mail? Confira o spam/promoções ou use o botão acima.
            </p>
          </>
        )}

        {status === "pending" && (
          <>
            <div style={{ fontSize: 46, marginBottom: 8 }}>⏳</div>
            <h1 style={h1}>Confirmando seu pagamento…</h1>
            <p style={p}>
              Assim que a Hotmart confirmar (normalmente leva alguns segundos), o seu PDF
              <strong> libera aqui automaticamente</strong> — e vai pro seu e-mail.
            </p>
            <button onClick={handleManualCheck} disabled={checking} style={btnPrimary}>
              {checking ? "Verificando…" : "Já paguei — verificar agora"}
            </button>
            <p style={{ ...p, fontSize: 13, marginTop: 18, opacity: 0.7 }}>
              Pode deixar esta página aberta. Pagou com boleto ou Pix? A confirmação pode demorar um pouco mais.
            </p>
          </>
        )}

        {status === "notoken" && (
          <>
            <div style={{ fontSize: 46, marginBottom: 8 }}>🔎</div>
            <h1 style={h1}>Não encontramos o seu resultado</h1>
            <p style={p}>
              Abra esta página pelo mesmo navegador em que você fez o teste, ou refaça o teste
              para gerar o seu perfil.
            </p>
            <a href="/descubra-seu-dom" style={{ ...btnPrimary, display: "inline-block", textDecoration: "none" }}>
              Fazer o teste
            </a>
          </>
        )}

        <div style={{ marginTop: 28, paddingTop: 18, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <a href="https://www.instagram.com/marcelojunior.fiveone/" target="_blank" rel="noopener noreferrer"
            style={{ color: MINT, fontSize: 14, fontWeight: 600, textDecoration: "none" }}>
            Seguir @marcelojunior.fiveone no Instagram →
          </a>
        </div>
      </div>
    </div>
  );
}

const h1: React.CSSProperties = { margin: "0 0 10px", fontSize: 26, fontWeight: 800, lineHeight: 1.2 };
const p: React.CSSProperties = { margin: "0 0 20px", fontSize: 15, lineHeight: 1.65, color: "#ccd6f6" };
const btnPrimary: React.CSSProperties = {
  background: MINT,
  color: NAVY,
  border: "none",
  borderRadius: 12,
  padding: "15px 26px",
  fontSize: 16,
  fontWeight: 800,
  cursor: "pointer",
  width: "100%",
  maxWidth: 320,
};
