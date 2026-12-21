"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Bell } from "lucide-react"
import apiService, { type Trip } from "@/lib/planner-api"
import { hasSession } from "@/lib/api"
import { daysUntil } from "@/lib/trip-utils"

const SEEN_KEY = "SEEN_REMINDERS"

/** Reminders for trips that are happening or start within 30 days. */
const reminders = (trips: Trip[]) =>
  trips
    .map((trip) => ({ trip, start: daysUntil(trip.checkIn), end: daysUntil(trip.checkOut) }))
    .filter(({ start, end }) => start !== null && start <= 30 && (end ?? start) >= 0)
    .sort((a, b) => a.start! - b.start!)
    .map(({ trip, start }) => ({
      id: `${trip._id}:${start! > 7 ? "month" : start! > 0 ? "week" : "now"}`,
      title: trip.name,
      text:
        start! > 1 ? `Starts in ${start} days. ${trip.destinations}`
        : start === 1 ? `Starts tomorrow! ${trip.destinations}`
        : start === 0 ? `Starts today! ${trip.destinations}`
        : `You are on this trip now. ${trip.destinations}`,
    }))

export default function NotificationButton() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<ReturnType<typeof reminders>>([])
  const [seen, setSeen] = useState<string[]>([])
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      setSeen(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"))
    } catch {}
    if (hasSession()) apiService.getTrips().then((trips) => setItems(reminders(trips))).catch(() => {})
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", outside)
    return () => document.removeEventListener("mousedown", outside)
  }, [])

  const unread = items.filter((i) => !seen.includes(i.id)).length

  const toggle = () => {
    setOpen(!open)
    if (!open) {
      const ids = items.map((i) => i.id)
      setSeen(ids)
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(ids))
      } catch {}
    }
  }

  return (
    <div className="relative" ref={box}>
      <button
        onClick={toggle}
        aria-label="Trip reminders"
        className="relative p-2.5 text-gray-600 hover:text-gray-900 rounded-full transition-all duration-200 border border-gray-200 hover:border-primary/30"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-5 w-5 bg-primary rounded-full text-[11px] font-medium flex items-center justify-center text-white border-2 border-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-gray-100 z-50">
          <h3 className="p-4 font-semibold text-gray-900 border-b border-gray-100">Trip reminders</h3>
          {items.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">No trips in the next 30 days.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {items.map((item) => (
                <li key={item.id}>
                  <Link href="/planner" onClick={() => setOpen(false)} className="block p-4 border-b border-gray-50 hover:bg-gray-50">
                    <p className="text-sm font-medium text-gray-900">{item.title}</p>
                    <p className="text-sm text-gray-600 mt-1">{item.text}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
