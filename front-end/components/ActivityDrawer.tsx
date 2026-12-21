"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, Button, Skeleton } from "antd";
import { HeartOutlined, CalendarOutlined } from "@ant-design/icons";
import axios from "axios";
import { motion } from "framer-motion";
import notify from "@/lib/notify";
import { hasSession, loginAddress, saves } from "@/lib/api";
import PlanVisitModal from "@/components/PlanVisitModal";

interface WikiActivity {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  type: string;
  address?: string;
  wikipediaUrl?: string | null;
  website?: string | null;
}

interface ActivityModalProps {
  city?: string;
  open: boolean;
  onClose: () => void;
  activity: WikiActivity;
  lat?: number;
  lon?: number;
  showWeather?: boolean;
}

const ActivityDrawer: React.FC<ActivityModalProps> = ({
  city,
  open,
  onClose,
  activity,
  lat,
  lon,
  showWeather = true,
}) => {
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [planning, setPlanning] = useState(false);
  const router = useRouter();

  const fetchWeather = async () => {
    try {
      if (!lat || !lon) return;
      const res = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
      );
      setWeather(res.data.current_weather);
    } catch (err) {
      setWeather(null); // the rest of the window works without it
    }
  };

  useEffect(() => {
    if (open) {
      setLoading(true);
      if (showWeather && lat && lon) {
        fetchWeather().finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }
  }, [open, lat, lon, showWeather]);

  const signedIn = () => {
    if (hasSession()) return true;
    notify({ type: "error", message: "Please log in first" });
    router.push(loginAddress());
    return false;
  };

  const handleAddToFavorites = async () => {
    if (!signedIn()) return;
    try {
      await saves.add({
        activityId: activity.id,
        name: activity.name,
        description: activity.description,
        imageUrl: activity.imageUrl,
        type: activity.type,
        latitude: lat,
        longitude: lon,
      });
      notify({ type: "success", message: "Added to favorites!" });
    } catch (error) {
      const { status, message } = error as Error & { status?: number };
      notify(status === 409
        ? { type: "success", message: "Already in your favorites" }
        : { type: "error", message });
    }
  };

  const Content = (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 180 }}
      className="space-y-6"
    >
      {activity.imageUrl ? (
        <motion.img
          src={activity.imageUrl}
          alt={activity.name}
          className="w-full rounded-2xl shadow-lg border border-gray-200"
          initial={{ scale: 0.98 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.4 }}
        />
      ) : (
        <div className="w-full h-56 bg-gray-100 flex items-center justify-center text-gray-400 rounded-2xl">
          No image available
        </div>
      )}

      <p className="text-gray-700 leading-relaxed text-sm whitespace-pre-wrap">
        {activity.description || activity.address || `A mapped spot${city ? ` in ${city}` : ""}.`}
      </p>
      {(activity.wikipediaUrl || activity.website) && (
        <p className="flex gap-4 text-sm">
          {activity.wikipediaUrl && <a className="text-blue-600 underline" href={activity.wikipediaUrl} target="_blank" rel="noreferrer">Read on Wikipedia</a>}
          {/^https?:/.test(activity.website || "") && <a className="text-blue-600 underline" href={activity.website!} target="_blank" rel="noreferrer">Website</a>}
        </p>
      )}

      {weather && (
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-blue-800 text-sm">
          <p>
            <strong>🌡 Temperature:</strong> {weather.temperature}°C
          </p>
          <p>
            <strong>💨 Wind Speed:</strong> {weather.windspeed} km/h
          </p>
        </div>
      )}

      {lat && lon && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 shadow">
          <iframe
            className="w-full"
            height="220"
            loading="lazy"
            allowFullScreen
            title={`Map of ${activity.name}`}
            src={`https://maps.google.com/maps?q=${lat},${lon}&hl=en&output=embed`}
          />
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <motion.div whileTap={{ scale: 0.95 }} className="w-full">
          <Button
            block
            icon={<HeartOutlined />}
            onClick={handleAddToFavorites}
            className="hover:border-pink-500 hover:text-pink-500"
          >
            Add to Favorites
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }} className="w-full">
          <Button
            block
            type="primary"
            icon={<CalendarOutlined />}
            onClick={() => signedIn() && setPlanning(true)}
          >
            Plan Visit
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );

  return (
    <>
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        centered
        width={700}
        styles={{ body: { maxHeight: "80vh", overflowY: "auto", padding: "8px" } }}
        className="rounded-3xl"
        title={
          <span className="text-2xl font-bold text-gray-800">{activity.name}</span>
        }
      >
        {loading ? <Skeleton active paragraph={{ rows: 5 }} /> : Content}
      </Modal>
      <PlanVisitModal
        open={planning}
        onClose={() => setPlanning(false)}
        place={{ name: activity.name, notes: activity.description, location: activity.address || city }}
      />
    </>
  );
};

export default ActivityDrawer;
