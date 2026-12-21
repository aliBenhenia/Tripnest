import { destinations } from "@/lib/data";
import ClientCityPage from "./client-page";

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface City {
  id: number;
  name: string;
  slug: string;
  imageUrl: string;
  imageUrl2: string;
}

const DEFAULT_IMAGE = "/placeholder.svg";

async function fetchWikiImage(cityName: string): Promise<string> {
  // Decode the city name properly for Wikipedia API
  const decodedCityName = decodeURIComponent(cityName);
  
  const endpoint = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    decodedCityName
  )}&prop=pageimages&format=json&pithumbsize=800&origin=*`;

  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } });
    if (!res.ok) throw new Error("Wikipedia API request failed");
    const data = await res.json();

    const pages = data.query?.pages;
    if (!pages) return "";

    // Pages is an object with page IDs as keys
    const pageId = Object.keys(pages)[0];
    const page = pages[pageId];

    // Return thumbnail image URL if available
    return page?.thumbnail?.source || "";
  } catch (err) {
    console.error("Error fetching Wikipedia image:", err);
    return "";
  }
}

export async function generateMetadata({ params }: PageProps) {
  const slug = decodeURIComponent((await params).slug);
  const name = destinations.find((c) => c.slug === slug)?.name || slug.replace(/-/g, " ");
  return { title: `${name} | Tripnest` };
}

export default async function CityPage({ params }: PageProps) {
  const slug = decodeURIComponent((await params).slug);
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  const city = destinations.find((c) => plain(c.slug) === plain(slug));

  if (city) {
    return <ClientCityPage city={city} />;
  }

  // Convert slug to proper city name (replace hyphens with spaces and decode)
  const fallbackName = slug
    .replace(/-/g, " ")
    .replace(/(^|\s)\S/g, (char) => char.toUpperCase()); // Capitalize each word
  
  // Fetch Wikipedia image with properly formatted city name
  const imageUrl = (await fetchWikiImage(fallbackName)) || DEFAULT_IMAGE;

  const fallbackCity: City = {
    id: -1,
    name: fallbackName,
    slug,
    imageUrl,
    imageUrl2: imageUrl, // using same image twice as fallback
  };

  return <ClientCityPage city={fallbackCity} />;
}
