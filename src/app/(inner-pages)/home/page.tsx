"use client";

import { Button } from "@modules/common/components/button";
import { AudioPlayer } from "app/_components/AudioPlayer";
import MinimalNavbar from "app/_components/MinimalNavbar";
import { Particles } from "app/_components/Particles";
import { WaterRippleEffect } from "app/_components/Scene";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const router = useRouter();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        className="flex flex-col min-h-screen relative overflow-hidden"
        initial={{ opacity: 0, y: 20 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: {
            duration: 1,
            ease: "easeOut",
          },
        }}
        exit={{
          opacity: 0,
          y: -20,
          transition: {
            duration: 0.3,
            ease: "easeIn",
          },
        }}
      >
        <MinimalNavbar />
        <WaterRippleEffect />
        <Particles />
        <motion.div
          initial={{
            rotate: 0,
          }}
          animate={{
            rotate: 20,
            transition: {
              duration: 6,
              ease: "easeInOut",
              repeat: Infinity,
              repeatType: "mirror",
            },
          }}
          className="absolute bottom-[-10%] left-[-20%] z-[40] opacity-50 blur-sm pointer-events-none"
        >
          <Image
            src="/palm1.png"
            alt="palm1"
            width={700}
            height={700}
            className="max-md:max-w-[80vw] max-md:h-[40vh]"
          />
        </motion.div>
        <motion.div
          initial={{
            rotate: 0,
            originX: 1,
            originY: 1,
          }}
          animate={{
            rotate: -5,
            transition: {
              duration: 6,
              ease: "easeInOut",
              repeat: Infinity,
              repeatType: "mirror",
            },
          }}
          className="absolute bottom-[-50vh] right-[-20vw] z-[40] opacity-50 blur-xs pointer-events-none"
        >
          <Image
            src="/palm2.png"
            alt="palm2"
            width={1000}
            height={1000}
            className="max-md:max-w-[80vw] max-md:h-[40vh]"
          />
        </motion.div>

        {/* CTA Button */}
        <div className="absolute inset-x-0 bottom-8 sm:bottom-12 flex flex-col items-center gap-3 z-[60] px-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#1E2D30]/85 bg-white/65 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/75 shadow-sm">
            Move your cursor across the tide
          </p>
          <Button
            className="text-sm sm:text-base tracking-[0.2em] group rounded-full bg-[#1E2D30] text-white py-3.5 px-8 hover:bg-[#A66F6F] transition-all duration-300 font-sans shadow-xl"
            onClick={() => {
              router.push("/store");
            }}
          >
            ENTER THE BOUTIQUE
          </Button>
        </div>

        <AudioPlayer isPlaying={isAudioPlaying} setIsPlaying={setIsAudioPlaying} />
      </motion.div>
    </AnimatePresence>
  );
}
