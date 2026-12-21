import { destinations as cities } from "@/lib/data"

const DEFAULT_TRIP_IMAGE = "/images/marrakech.jpg"

// Match a trip's destination string to a city image from local data
export function getTripImage(destinations?: string): string {
  if (!destinations) return DEFAULT_TRIP_IMAGE

  const dest = destinations.toLowerCase()
  const match = cities.find((city) =>
    dest.includes(city.name.toLowerCase())
  )

  return match?.imageUrl || DEFAULT_TRIP_IMAGE
}

export function formatDate(date?: string | Date | null): string {
  if (!date) return "Dates not set"
  const d = new Date(date)
  if (isNaN(d.getTime())) return "Dates not set"
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function formatTripDates(checkIn?: string | Date | null, checkOut?: string | Date | null): string {
  if (!checkIn || !checkOut) return "Dates not set"
  return `${formatDate(checkIn)} – ${formatDate(checkOut)}`
}

// Days until the trip starts (countdown)
export function daysUntil(checkIn?: string | Date | null): number | null {
  if (!checkIn) return null
  const target = new Date(checkIn)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function tripLengthInDays(checkIn?: string | Date | null, checkOut?: string | Date | null): number {
  if (!checkIn || !checkOut) return 0
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  const diff = Math.abs(end.getTime() - start.getTime())
  return Math.round(diff / 86400000) + 1 // the first and the last day both count
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount)
}

export const STATUS_STYLES: Record<string, string> = {
  confirmed: "bg-green-100 text-green-800",
  planning: "bg-yellow-100 text-yellow-800",
  "in-progress": "bg-blue-100 text-blue-800",
}

export const STATUS_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  planning: "Planning",
  "in-progress": "In Progress",
}
