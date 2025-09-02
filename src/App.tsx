import { useCallback, useRef, useState } from "react";
import { Bot, Send, Link as LinkIcon, BookOpen, Loader2, ServerCrash, FileText, Copy, Download, XCircle } from "lucide-react";

type ApiResponse = {
  urls: string[];
  article: string;
};

type Status = "idle" | "loading" | "success" | "error";

const API_BASE = import.meta.env.VITE_API_URL ?? "https://agno-multiagente.onrender.com";
const ENDPOINT = `${API_BASE}/run-team`;

async function fetchArticle(
  payload: { topic: string; max_urls: number },
  signal?: AbortSignal
): Promise<ApiResponse> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let message = `Error: ${res.status} ${res.statusText}`;
    try {
      const err = await res.json();
      if (err?.detail) message = err.detail;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const data = (await res.json()) as unknown;

  // Validación mínima del shape
  if (
    !data ||
    typeof (data as any).article !== "string" ||
    !Array.isArray((data as any).urls)
  ) {
    throw new Error("Respuesta de API inválida.");
  }

  return data as ApiResponse;
}

function App() {
  const [topic, setTopic] = useState("");
  const [maxUrls, setMaxUrls] = useState(8);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justCopied, setJustCopied] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const value = topic.trim();
      if (!value) {
        setError("Por favor, introduce un tema para generar el artículo.");
        setStatus("error");
        return;
      }

      // Cancelar request previa si existe
      if (abortRef.current) abortRef.current.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setStatus("loading");
      setError(null);
      setResult(null);
      setJustCopied(false);

      try {
        const data = await fetchArticle(
          { topic: value, max_urls: maxUrls },
          controller.signal
        );
        setResult(data);
        setStatus("success");
      } catch (err: any) {
        if (err?.name === "AbortError") return; // se canceló: no mostramos error
        setError(err instanceof Error ? err.message : "Ha ocurrido un error inesperado.");
        setStatus("error");
      }
    },
    [topic, maxUrls]
  );

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleClear = () => {
    setTopic("");
    setResult(null);
    setError(null);
    setStatus("idle");
    setJustCopied(false);
  };

  const handleCopy = async () => {
    if (!result?.article) return;
    try {
      await navigator.clipboard.writeText(result.article);
      setJustCopied(true);
      setTimeout(() => setJustCopied(false), 1500);
    } catch {
      // noop
    }
  };

  const handleDownload = () => {
    if (!result?.article) return;
    const blob = new Blob([result.article], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = topic ? topic.replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-") : "articulo";
    a.download = `${safeName}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isLoading = status === "loading";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans">
      <main className="container mx-auto px-4 py-8 md:py-16">
        <header className="text-center mb-12">
          <div className="flex justify-center items-center gap-3 mb-4">
            <Bot className="h-10 w-10 text-indigo-500" />
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white">
              Generador de Artículos IA
            </h1>
          </div>
          <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
            Introduce un tema y nuestra IA investigará en la web para crear un artículo detallado para ti.
          </p>
        </header>

        <div className="max-w-3xl mx-auto mb-6">
          <form onSubmit={handleSubmit} className="space-y-3" aria-describedby="form-help">
            <div className="flex items-center gap-2 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-sm focus-within:ring-2 focus-within:ring-indigo-500">
              <label htmlFor="topic" className="sr-only">Tema</label>
              <input
                id="topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Ej: El futuro de la inteligencia artificial en la medicina"
                className="w-full bg-transparent text-lg px-4 py-2 border-none focus:outline-none focus:ring-0"
                disabled={isLoading}
                aria-invalid={status === "error" && !result ? true : undefined}
              />
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center justify-center p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors"
                aria-label="Generar artículo"
              >
                {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Send className="h-6 w-6" />}
              </button>
            </div>

            <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-center gap-3">
                <label htmlFor="max-urls" className="font-medium">Máx. fuentes</label>
                <input
                  id="max-urls"
                  type="range"
                  min={3}
                  max={15}
                  value={maxUrls}
                  onChange={(e) => setMaxUrls(parseInt(e.target.value, 10))}
                  disabled={isLoading}
                  className="w-40 accent-indigo-600"
                />
                <span className="tabular-nums">{maxUrls}</span>
              </div>

              <div id="form-help" className="italic">
                Presiona Enter para generar. Puedes ajustar el número de fuentes.
              </div>
            </div>
          </form>
        </div>

        <div className="max-w-5xl mx-auto">
          {isLoading && (
            <div
              className="flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md"
              role="status"
              aria-live="polite"
            >
              <Loader2 className="h-12 w-12 text-indigo-500 animate-spin mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Generando tu artículo…</h2>
              <p className="text-gray-600 dark:text-gray-400">
                La IA está investigando y escribiendo.
              </p>
              <button
                onClick={handleCancel}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <XCircle className="h-4 w-4" /> Cancelar
              </button>
            </div>
          )}

          {status === "error" && error && !isLoading && (
            <div
              className="flex items-start gap-4 p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 rounded-lg shadow-md"
              role="alert"
            >
              <ServerCrash className="h-6 w-6 mt-1" />
              <div className="flex-1">
                <h2 className="text-xl font-semibold">Error al generar el artículo</h2>
                <p className="mt-1">{error}</p>
                <div className="mt-4 flex items-center gap-2">
                  <button
                    onClick={(e) => handleSubmit(e as any)}
                    className="px-4 py-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
                  >
                    Reintentar
                  </button>
                  <button
                    onClick={handleClear}
                    className="px-4 py-2 rounded-full border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    Limpiar
                  </button>
                </div>
              </div>
            </div>
          )}

          {status === "idle" && (
            <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
              <FileText className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-300">
                Esperando un tema
              </h2>
              <p className="text-gray-500 dark:text-gray-400 mt-2">
                Tu artículo aparecerá aquí una vez que lo generes.
              </p>
            </div>
          )}

          {status === "success" && result && (
            <div className="grid md:grid-cols-12 gap-8 animate-fade-in">
              <aside className="md:col-span-4 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-fit">
                <h3 className="text-xl font-semibold mb-4 flex items-center text-gray-900 dark:text-white">
                  <LinkIcon className="mr-2 h-5 w-5 text-indigo-500" />
                  Fuentes Utilizadas
                </h3>
                {result.urls.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Sin referencias.</p>
                ) : (
                  <ul className="space-y-3">
                    {result.urls.map((url, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-indigo-400 mr-2 mt-1">&#8226;</span>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="text-indigo-600 dark:text-indigo-400 hover:underline break-all text-sm"
                        >
                          {url}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </aside>

              <article className="md:col-span-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-3xl font-bold flex items-center text-gray-900 dark:text-white">
                    <BookOpen className="mr-3 h-8 w-8 text-indigo-500" />
                    Artículo Generado
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800 text-sm"
                      aria-label="Copiar artículo"
                      title="Copiar artículo"
                    >
                      <Copy className="h-4 w-4" />
                      {justCopied ? "Copiado" : "Copiar"}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-indigo-600 text-white hover:bg-indigo-700 text-sm"
                      aria-label="Descargar artículo"
                      title="Descargar como .md"
                    >
                      <Download className="h-4 w-4" />
                      Descargar
                    </button>
                  </div>
                </div>

                {/* Mostramos como texto plano seguro con saltos de línea */}
                <pre className="whitespace-pre-wrap break-words text-lg leading-relaxed text-gray-700 dark:text-gray-300 max-h-[70vh] overflow-y-auto pr-2">
                  {result.article}
                </pre>
              </article>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
