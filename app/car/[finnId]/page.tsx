import { notFound } from "next/navigation";
import { getAllCars, getCar } from "@/lib/cars";
import CarDetailPage from "@/components/CarDetailPage";

export function generateStaticParams() {
  return getAllCars().map((c) => ({ finnId: c.finnId }));
}

export default function CarPage({ params }: { params: { finnId: string } }) {
  const car = getCar(params.finnId);
  if (!car) notFound();
  return <CarDetailPage car={car} />;
}
