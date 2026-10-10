import { createClient } from "@/utils/supabase/server";

export default async function TodosPage() {
  const supabase = await createClient();
  const { data: todos, error } = await supabase.from("todos").select();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Supabase Test: Todos</h1>
          <p className="text-sm text-slate-400 mt-1">
            Testing Next.js Server Component connection to Supabase.
          </p>
        </div>

        {error ? (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
            <p className="font-semibold">Notice from Supabase:</p>
            <p className="mt-1 font-mono text-xs">{error.message}</p>
            <p className="mt-2 text-xs text-slate-400">
              Agar aapne Supabase Dashboard mein &apos;todos&apos; table abhi create nahi kiya hai, toh yeh expected hai. Aap Supabase Dashboard ➔ Table Editor mein jaakar &apos;todos&apos; table create kar sakte hain.
            </p>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800">
            <h2 className="text-sm font-semibold text-slate-300 mb-3">Todos Data:</h2>
            <pre className="text-xs font-mono bg-slate-950 p-3 rounded-lg overflow-x-auto text-emerald-400">
              {JSON.stringify(todos, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
