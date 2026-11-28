import Link from "next/link";
import { getNetwork } from "@/features/network/repository";
import { PageHeading } from "@/components/layout/page-heading";
import { Button } from "@/components/ui/button";
import { OperatorCatalog } from "@/features/lines/operator-catalog";
import { cuscoOperators } from "@/data/cusco-operators";
export const dynamic = "force-dynamic";
export default async function Lines({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const network = await getNetwork();
  const extras = network.lines.filter((line) => !cuscoOperators.some((operator) => operator.code === line.code));
  return <main>
    <PageHeading title="Líneas de Cusco" description="Diez líneas, veinte sentidos completos y búsqueda de viajes con tiempos estimados." icon="lines" />
    <form className="search-form">
      <div className="flex-1"><label htmlFor="line-search">Buscar colectivo, código o parada</label><input id="line-search" name="q" defaultValue={q} maxLength={100} placeholder="Batman, Satélite, Aeropuerto…" /></div>
      <Button>Buscar</Button>
    </form>
    <OperatorCatalog query={q} />
    {extras.length > 0 && <section className="panel mt-6"><h2>Líneas administradas</h2><ul>{extras.filter((line) => `${line.code} ${line.name}`.toLowerCase().includes(q.toLowerCase())).map((line) => <li key={line.id}><Link href={`/lineas/${line.id}`}>{line.code} · {line.name}</Link></li>)}</ul></section>}
  </main>;
}
