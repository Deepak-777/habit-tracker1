import React from "react";
import { motion } from "framer-motion";

const AnimatedLogo = () => {
  return (
    <div className="relative flex items-center justify-center">

      {/* Rotating Ring */}
      <motion.svg
        className="absolute"
        width="48"
        height="48"
        viewBox="0 0 100 100"
        animate={{ rotate: 360 }}
        transition={{
          repeat: Infinity,
          duration: 10,
          ease: "linear"
        }}
      >
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="url(#gradient)"
          strokeWidth="6"
          fill="transparent"
          strokeDasharray="220"
          strokeDashoffset="40"
        />

        <defs>
          <linearGradient id="gradient">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="50%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
      </motion.svg>

      {/* Logo Core */}
      <motion.div
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br via-indigo-500 to-purple-600 text-lg font-black text-white shadow-xl"
        animate={{
          scale: [1, 1.05, 1]
        }}
        transition={{
          duration: 2,
          repeat: Infinity
        }}
      >
        <span className="text-3xl font-black bg-gradient-to-r from-red-500 via-green-400 to-blue-500 bg-[length:200%_200%] bg-clip-text text-transparent animate-gradient">
  H
</span>
      </motion.div>
    </div>
  );
};

export default AnimatedLogo;