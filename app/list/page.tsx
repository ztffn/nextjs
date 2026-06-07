import { getAllCars } from "@/lib/cars";
import ListView from "@/components/ListView";

export default function ListPage() {
  return <ListView cars={getAllCars()} />;
}
