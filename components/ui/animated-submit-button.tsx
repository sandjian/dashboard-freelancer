"use client";
import { cn } from "@/lib/utils";
import React, { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { motion, useAnimate, HTMLMotionProps } from "framer-motion";

interface ButtonProps extends Omit<HTMLMotionProps<"button">, "ref"> {
    className?: string;
    children: React.ReactNode;
    initialText?: string;
    changeText?: string;
}

export const AnimatedSubmitButton = ({ className, children, ...props }: ButtonProps) => {
    const [scope, animate] = useAnimate();
    const { pending } = useFormStatus();

    const animateLoading = async () => {
        await animate(
            ".loader",
            {
                width: "20px",
                scale: 1,
                display: "block",
            },
            {
                duration: 0.2,
            },
        );
    };

    const animateReset = async () => {
        await animate(
            ".loader",
            {
                width: "0px",
                scale: 0,
                display: "none",
            },
            {
                duration: 0.2,
            },
        );
    };

    useEffect(() => {
        if (pending) {
            animateLoading();
        } else {
            animateReset();
        }
    }, [pending]);

    return (
        <motion.button
            layout
            layoutId="button"
            ref={scope}
            className={cn(
                "btn-shimmer flex min-w-[140px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--cb-pill)] px-7 py-3.5 font-semibold text-[var(--cb-on-pill)] dark:bg-white/14 dark:text-zinc-50 dark:border dark:border-white/20 dark:hover:bg-white/22 shadow-md transition-all duration-300 hover:opacity-92 h-[48px] text-sm",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                className,
            )}
            {...props}
            type="submit"
            disabled={pending || props.disabled}
        >
            <motion.div layout className="flex items-center gap-2 relative z-10">
                <Loader />
                <motion.span layout>{children}</motion.span>
            </motion.div>
        </motion.button>
    );
};

const Loader = () => {
    return (
        <motion.svg
            animate={{
                rotate: [0, 360],
            }}
            initial={{
                scale: 0,
                width: 0,
                display: "none",
            }}
            style={{
                scale: 0.5,
                display: "none",
            }}
            transition={{
                duration: 0.3,
                repeat: Infinity,
                ease: "linear",
            }}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="loader text-current"
        >
            <path stroke="none" d="M0 0h24v24H0z" fill="none" />
            <path d="M12 3a9 9 0 1 0 9 9" />
        </motion.svg>
    );
};
