import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const OAuthConsent = () => {
  const [authorizationId, setAuthorizationId] = useState("");
  const [clientName, setClientName] = useState("aplikasi ini");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    const loadAuthorization = async () => {
      const id = new URLSearchParams(window.location.search).get("authorization_id") ?? "";
      setAuthorizationId(id);
      if (!id) {
        if (active) {
          setError(true);
          setLoading(false);
        }
        return;
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (!sessionData.session) {
          const next = `${window.location.pathname}${window.location.search}${window.location.hash}`;
          window.location.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }

        const { data, error: requestError } = await supabase.auth.oauth.getAuthorizationDetails(id);
        if (!active) return;
        if (requestError || !data) {
          setError(true);
          setLoading(false);
          return;
        }

        if ("redirect_url" in data) {
          window.location.replace(data.redirect_url);
          return;
        }

        setClientName(data.client?.name ?? "aplikasi ini");
        setLoading(false);
      } catch {
        if (active) {
          setError(true);
          setLoading(false);
        }
      }
    };

    void loadAuthorization();
    return () => {
      active = false;
    };
  }, []);

  const decide = async (approve: boolean) => {
    if (!authorizationId || busy) return;
    setBusy(true);
    setError(false);

    try {
      const result = approve
        ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
        : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
      if (result.error || !result.data) {
        setError(true);
        setBusy(false);
        return;
      }

      window.location.assign(result.data.redirect_url);
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
      <section className="w-full max-w-md space-y-6 border border-border bg-card p-6 shadow-sm">
        <div className="space-y-2">
          <h1 className="text-xl font-semibold">Izin akses akun</h1>
          {loading ? (
            <p className="text-sm text-muted-foreground" role="status">Memeriksa permintaan…</p>
          ) : error ? (
            <p className="text-sm text-destructive" role="alert">
              Permintaan tidak dapat diproses. Silakan kembali ke aplikasi dan coba lagi.
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Izinkan {clientName} mengakses TinggalKlik sesuai izin akun Anda?
            </p>
          )}
        </div>

        {!loading && !error && (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void decide(false)}
            >
              Tolak
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={() => void decide(true)}
            >
              {busy ? "Memproses…" : "Izinkan"}
            </Button>
          </div>
        )}
      </section>
    </main>
  );
};

export default OAuthConsent;