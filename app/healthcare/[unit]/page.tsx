import { notFound } from "next/navigation";
import DrillRunner from "@/components/clinic/DrillRunner";
import { UNITS, unitIndex } from "@/lib/clinic/drills";

export function generateStaticParams() {
  return UNITS.map((u) => ({ unit: u.id }));
}

export default async function ClinicUnitPage({
  params,
}: PageProps<"/healthcare/[unit]">) {
  const { unit } = await params;
  if (unitIndex(unit) < 0) notFound();
  return <DrillRunner unitId={unit} />;
}
