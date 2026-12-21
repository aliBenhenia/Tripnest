import type { Metadata } from "next"
import { Suspense } from "react"
import Toolkit from "./toolkit"

export const metadata: Metadata = {
  title: "Travel Toolkit | Tripnest",
  description: "Travel guide, weather, currency converter, phrasebook and transport links for Morocco.",
}

export default function ToolkitPage() {
  return (
    <Suspense fallback={null}>
      <Toolkit />
    </Suspense>
  )
}
