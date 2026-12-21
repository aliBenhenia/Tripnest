"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Modal, Select, Spin, TimePicker } from "antd"
import dayjs from "dayjs"
import toast from "react-hot-toast"
import apiService, { type Trip } from "@/lib/planner-api"
import { formatDate, tripLengthInDays } from "@/lib/trip-utils"

type Props = {
  open: boolean
  onClose: () => void
  place: { name?: string; notes?: string; location?: string }
}

/** Puts a place into the itinerary of one of the person's trips. */
export default function PlanVisitModal({ open, onClose, place }: Props) {
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [tripId, setTripId] = useState<string>()
  const [day, setDay] = useState(1)
  const [time, setTime] = useState("10:00")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setTrips(null)
    apiService
      .getTrips()
      .then((list) => {
        setTrips(list)
        setTripId(list[0]?._id)
        setDay(1)
      })
      .catch((err) => {
        toast.error(err.message)
        onClose()
      })
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const trip = trips?.find((t) => t._id === tripId)
  const days = Math.max(1, tripLengthInDays(trip?.checkIn, trip?.checkOut))

  const save = async () => {
    if (!trip) return
    setSaving(true)
    try {
      await apiService.createActivity(trip._id, {
        activity: `Visit ${place.name || "this place"}`,
        location: (place.location || place.name || "").slice(0, 300),
        notes: (place.notes || "").slice(0, 300),
        day,
        time,
      })
      toast.success(`Added to ${trip.name}, day ${day}`)
      onClose()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`Plan a visit: ${place.name || ""}`}
      okText="Add to trip"
      onOk={save}
      okButtonProps={{ disabled: !trip, loading: saving }}
      zIndex={1100}
      centered
    >
      {trips === null ? (
        <div className="py-8 text-center"><Spin /></div>
      ) : trips.length === 0 ? (
        <p className="py-4 text-gray-700">
          You have no trips yet.{" "}
          <Link href="/planner?new=1" className="text-blue-600 underline">Create your first trip</Link>, then add this place to it.
        </p>
      ) : (
        <div className="space-y-4 py-2">
          <label className="block">
            <span className="block text-sm font-medium mb-1">Trip</span>
            <Select
              className="w-full"
              value={tripId}
              onChange={(id) => { setTripId(id); setDay(1) }}
              options={trips.map((t) => ({ value: t._id, label: t.name }))}
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-sm font-medium mb-1">Day</span>
              <Select
                className="w-full"
                value={day}
                onChange={setDay}
                options={Array.from({ length: days }, (_, i) => ({
                  value: i + 1,
                  label: trip?.checkIn
                    ? `Day ${i + 1}, ${formatDate(new Date(new Date(trip.checkIn).getTime() + i * 86400000))}`
                    : `Day ${i + 1}`,
                }))}
              />
            </label>
            <label className="block">
              <span className="block text-sm font-medium mb-1">Time</span>
              <TimePicker
                className="w-full"
                format="HH:mm"
                minuteStep={5}
                allowClear={false}
                value={dayjs(`2000-01-01T${time}`)}
                onChange={(value) => value && setTime(value.format("HH:mm"))}
              />
            </label>
          </div>
        </div>
      )}
    </Modal>
  )
}
