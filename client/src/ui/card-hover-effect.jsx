import { cn } from "../lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

export const HoverEffect = ({ items, className }) => {
  let [hoveredIndex, setHoveredIndex] = useState(null);

  return (
    <div className={cn("columns-1 lg:columns-2 gap-4", className)}>
      {items.map((item, idx) => (
        <div
          key={item?.id || idx}
          className={cn("relative group block p-2 mb-2 break-inside-avoid w-full", item.className)}
          onMouseEnter={() => setHoveredIndex(idx)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <AnimatePresence>
            {hoveredIndex === idx && (
              <motion.span
                className="absolute inset-0 h-full w-full bg-slate-200/50 block rounded-3xl"
                layoutId="hoverBackground"
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  transition: { duration: 0.15 },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.15, delay: 0.2 },
                }}
              />
            )}
          </AnimatePresence>
          <Card>
            {item.content}
          </Card>
        </div>
      ))}
    </div>
  );
};

export const Card = ({ className, children }) => {
  return (
    <div
      className={cn(
        "rounded-2xl h-full w-full p-6 md:p-8 overflow-hidden bg-slate-900 border border-slate-800 shadow-sm relative z-20 group-hover:border-slate-700 transition-colors duration-300",
        className
      )}
    >
      <div className="relative z-50 h-full flex flex-col">
        {children}
      </div>
    </div>
  );
};
