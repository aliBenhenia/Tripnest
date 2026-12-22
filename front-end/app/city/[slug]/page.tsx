import { redirect } from "next/navigation";
import { destinations } from "@/lib/data";

type PageProps = { params: Promise<{ slug: string }> };

/** Old city links open the worldwide destination page. */
export default async function CityPage({ params }: PageProps) {
  const slug = decodeURIComponent((await params).slug);
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const city = destinations.find((c) => plain(c.slug) === plain(slug));
  const q = city
    ? new URLSearchParams({ name: city.name, lat: city.lat.toFixed(4), lon: city.lon.toFixed(4), area: "Morocco" })
    : new URLSearchParams({ name: slug.replace(/-/g, " ").replace(/(^|\s)\S/g, (c) => c.toUpperCase()) });
  redirect(`/place?${q}`);
}
