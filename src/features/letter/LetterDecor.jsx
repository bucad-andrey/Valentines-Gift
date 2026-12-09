import { motion, useReducedMotion } from "framer-motion";

const stickers = [
  { image: "letterFW.png", placement: "-left-2.5 -top-3 size-9 -rotate-7 sm:-left-4 sm:-top-4 sm:size-14" },
  { image: "letterHeart.png", placement: "-right-2.5 -top-2.5 h-8 w-9 rotate-8 sm:-right-4 sm:-top-3 sm:h-12 sm:w-14" },
  { image: "letterLFW.png", placement: "-bottom-2.5 -left-2 h-12 w-8 sm:-bottom-2 sm:-left-4 sm:h-20 sm:w-14" },
  { image: "letterStar.png", placement: "-bottom-2.5 -right-2 size-8 rotate-10 sm:bottom-auto sm:-right-5 sm:top-1/2 sm:size-12 sm:-translate-y-1/2" },
  { image: "letterCC.png", placement: "-bottom-4 left-1/2 size-8 -translate-x-1/2 sm:-bottom-5 sm:size-12" },
  { image: "letterSTB.png", placement: "hidden sm:block -left-5 top-1/2 h-14 w-11 -translate-y-1/2 -rotate-8" },
  { image: "letterRFW.png", placement: "hidden sm:block -bottom-2 -right-4 h-20 w-14" },
];

export default function LetterStationeryFrame({ children, focused = false, reactionPulse = 0 }) {
  const reducedMotion = useReducedMotion();
  const activeSticker = (reactionPulse - 1) % 5;

  return (
    <div className={`vg-gingham relative rounded-[22px] p-3 sm:rounded-[28px] sm:p-5 ${focused ? "vg-stationery-focused" : "vg-stationery-idle"}`}>
      <div className="relative rounded-[16px] bg-letter-paper sm:rounded-[20px]">
        {children}
      </div>
      {stickers.map(({ image, placement }, index) => {
        const reacting = !reducedMotion && activeSticker === index;

        return (
          <span key={image} aria-hidden="true" className={`pointer-events-none absolute z-20 ${placement}`}>
            <motion.img
              key={reacting ? reactionPulse : image}
              src={`/${image}`}
              alt=""
              draggable={false}
              className="block size-full object-contain"
              initial={false}
              animate={reacting ? { scale: [1, 1.18, 1.06, 1], rotate: [0, 7, -4, 0] } : undefined}
              transition={{ duration: 0.45, ease: "easeInOut" }}
            />
          </span>
        );
      })}
    </div>
  );
}
