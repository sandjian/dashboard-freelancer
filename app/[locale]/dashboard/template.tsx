"use client";

import { motion, MotionConfig } from "framer-motion";

const EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.992 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.48, ease: EXPO }}
        className="w-full"
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
