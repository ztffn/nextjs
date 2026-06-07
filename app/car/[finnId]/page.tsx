import { notFound } from "next/navigation";
import { getCar } from "@/lib/cars";
import CarDetailPage from "@/components/CarDetailPage";

export const dynamic = "force-dynamic";

export default async function CarPage({ params }: { params: { finnId: string } }) {
  const car = await getCar(params.finnId);
  if (!car) notFound();
  return <CarDetailPage car={car} />;
}
