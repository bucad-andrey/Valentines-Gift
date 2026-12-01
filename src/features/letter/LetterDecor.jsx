import { motion } from "framer-motion";

const LETTER_IMAGES = {
  left: [
    { src: "/letterFW.png" },
    { src: "/letterLFW.png" },
    { src: "/letterSTB.png" },
  ],
  right: [
    { src: "/letterHeart.png" },
    { src: "/letterRFW.png" },
    { src: "/letterStar.png" },
  ],
  bottom: [{ src: "/letterCC.png" }],
};

const LEFT_VARIANT = {
  hidden: { x: -100, opacity: 0 },
  visible: (index) => ({
    x: 0,
    opacity: 1,
    transition: { delay: index * 0.2, duration: 1 },
  }),
};

const RIGHT_VARIANT = {
  hidden: { x: 100, opacity: 0 },
  visible: (index) => ({
    x: 0,
    opacity: 1,
    transition: { delay: index * 0.2, duration: 1 },
  }),
};

const BOTTOM_VARIANT = {
  hidden: { y: 100, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 1 },
  },
};

export default function LetterDecor({ styling }) {
  return (
    <div className={styling}>
      {LETTER_IMAGES.left.map((item, index) => (
        <motion.img
          key={`left-${index}`}
          src={item.src}
          alt=""
          className="absolute w-[400px] h-auto object-contain block lg:w-[700px] lg:h-[650px]"
          variants={LEFT_VARIANT}
          initial="hidden"
          animate="visible"
          custom={index}
        />
      ))}

      {LETTER_IMAGES.right.map((item, index) => (
        <motion.img
          key={`right-${index}`}
          src={item.src}
          alt=""
          className="absolute w-[400px] h-auto object-contain block lg:w-[700px] lg:h-[650px]"
          variants={RIGHT_VARIANT}
          initial="hidden"
          animate="visible"
          custom={index}
        />
      ))}

      {LETTER_IMAGES.bottom.map((item, index) => (
        <motion.img
          key={`bottom-${index}`}
          src={item.src}
          alt=""
          className="absolute w-[400px] h-auto object-contain block lg:w-[700px] lg:h-[650px] md:hidden"
          variants={BOTTOM_VARIANT}
          initial="hidden"
          animate="visible"
        />
      ))}
    </div>
  );
}
