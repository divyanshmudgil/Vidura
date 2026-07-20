import EditorWrapper from "./editor-wrapper";

export default function Home() {
  return (
    <div className="relative bg-[url('/gradient2.jpg')] bg-cover bg-center min-h-screen p-10">
      <main className="min-h-screen p-6">
        
        <p className="text-5xl text-stroke-black font-bold text-transparent bg-clip-text bg-gradient-to-r from-gray-50 via-white to-gray-100 drop-shadow text-center mb-6 [font-family:var(--font-russo)]">
          Vidura.ai
        </p>

        <EditorWrapper />
      </main>
    </div>
  );
}
