import { useState } from 'react';
import { Bot, Send, Link, BookOpen, Loader2, ServerCrash, FileText } from 'lucide-react';

// Definimos el tipo de la respuesta de la API para mayor seguridad de tipos.
type ApiResponse = {
  urls: string[];
  article: string;
};

function App() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Por favor, introduce un tema para generar el artículo.');
      return;
    }

    // Reiniciamos el estado antes de cada nueva petición.
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('https://agno-multiagente.onrender.com/run-team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: topic,
          max_urls: 8,
        }),
      });

      if (!response.ok) {
        // Capturamos errores de la API (ej. 4xx, 5xx).
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || `Error: ${response.status} ${response.statusText}`);
      }

      const data: ApiResponse = await response.json();
      setResult(data);

    } catch (err) {
      // Capturamos errores de red o de la lógica anterior.
      if (err instanceof Error) {
        setError(`Ha ocurrido un error: ${err.message}`);
      } else {
        setError('Ha ocurrido un error inesperado.');
      }
    } finally {
      setIsLoading(false);
    }
  };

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

        <div className="max-w-2xl mx-auto mb-12">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-sm focus-within:ring-2 focus-within:ring-indigo-500">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ej: El futuro de la inteligencia artificial en la medicina"
              className="w-full bg-transparent text-lg px-4 py-2 border-none focus:outline-none focus:ring-0"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center justify-center p-3 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : (
                <Send className="h-6 w-6" />
              )}
            </button>
          </form>
        </div>

        <div className="max-w-5xl mx-auto">
          {isLoading && (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
              <Loader2 className="h-12 w-12 text-indigo-500 animate-spin-slow mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Generando tu artículo...</h2>
              <p className="text-gray-600 dark:text-gray-400">Esto puede tardar unos momentos. La IA está investigando y escribiendo.</p>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center text-center p-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 rounded-lg shadow-md">
              <ServerCrash className="h-10 w-10 mr-4" />
              <div>
                <h2 className="text-xl font-semibold">Error al generar el artículo</h2>
                <p>{error}</p>
              </div>
            </div>
          )}

          {!isLoading && !error && !result && (
             <div className="text-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-md">
                <FileText className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-300">Esperando un tema</h2>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Tu artículo aparecerá aquí una vez que lo generes.</p>
            </div>
          )}

          {result && (
            <div className="grid md:grid-cols-12 gap-8 animate-fade-in">
              <aside className="md:col-span-4 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-fit">
                <h3 className="text-xl font-semibold mb-4 flex items-center text-gray-900 dark:text-white">
                  <Link className="mr-2 h-5 w-5 text-indigo-500" />
                  Fuentes Utilizadas
                </h3>
                <ul className="space-y-3">
                  {result.urls.map((url, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-indigo-400 mr-2 mt-1">&#8226;</span>
                      <a href={url} target="_blank" rel="noopener noreferrer" className="text-indigo-500 dark:text-indigo-400 hover:underline break-all text-sm">
                        {url}
                      </a>
                    </li>
                  ))}
                </ul>
              </aside>

              <article className="md:col-span-8 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                <h2 className="text-3xl font-bold mb-6 flex items-center text-gray-900 dark:text-white">
                  <BookOpen className="mr-3 h-8 w-8 text-indigo-500" />
                  Artículo Generado
                </h2>
                <div className="prose prose-lg dark:prose-invert max-w-none max-h-[70vh] overflow-y-auto pr-4 text-gray-600 dark:text-gray-300">
                  <p style={{ whiteSpace: 'pre-wrap' }}>{result.article}</p>
                </div>
              </article>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
