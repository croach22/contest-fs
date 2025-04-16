"use client";
import { cn } from "@/lib/utils";
import { LinkProps } from "next/link";
import React, { useState, createContext, useContext } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import { Icon } from "@iconify/react";
import { useRouter } from "next/navigation";

export interface Links {
  label: string;
  href?: string;
  onClick?: () => void;
  icon: React.JSX.Element | React.ReactNode;
  subLinks?: Links[];
  active?: boolean;
}

interface SidebarContextProps {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  animate: boolean;
}

const SidebarContext = createContext<SidebarContextProps | undefined>(
  undefined,
);

export const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
};

export const SidebarProvider = ({
  children,
  open: openProp,
  setOpen: setOpenProp,
  animate = true,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  const [openState, setOpenState] = useState(false);

  const open = openProp ?? openState;
  const setOpen = setOpenProp ?? setOpenState;

  return (
    <SidebarContext.Provider value={{ open, setOpen, animate: animate }}>
      {children}
    </SidebarContext.Provider>
  );
};

export const Sidebar = ({
  children,
  open,
  setOpen,
  animate,
}: {
  children: React.ReactNode;
  open?: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  animate?: boolean;
}) => {
  return (
    <SidebarProvider
      open={!animate ? open : true}
      setOpen={setOpen}
      animate={animate}
    >
      {children}
    </SidebarProvider>
  );
};

export const SidebarBody = (
  props: React.ComponentProps<typeof motion.div> & { mobile: boolean | string },
) => {
  return (
    <>
      <DesktopSidebar {...props} />
      <MobileSidebar
        {...(props as React.ComponentProps<"div"> & { mobile: boolean })}
      />
    </>
  );
};

export const DesktopSidebar = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof motion.div>) => {
  const { open, setOpen, animate } = useSidebar();
  return (
    <motion.div
      className={cn(
        "h-full px-4 py-4 hidden md:flex md:flex-col bg-neutral-900 w-[300px] flex-shrink-0 border-r border-neutral-700",
        className,
      )}
      animate={
        animate
          ? {
              width: open ? "300px" : "76px",
            }
          : {}
      }
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export const MobileSidebar = ({
  className,
  children,
  mobile,
  ...props
}: React.ComponentProps<"div"> & { mobile: boolean }) => {
  const { open, setOpen } = useSidebar();
  const isMobile = mobile.toString() === "true";
  return (
    <div
      className={cn(
        "h-10 px-4 py-4 flex flex-row md:hidden  items-center justify-between bg-neutral-900 w-full",
        !isMobile && "h-0 p-0",
      )}
      {...props}
    >
      {mobile && (
        <div className="flex justify-end z-20 w-full">
          <Icon
            icon="eva:menu-outline"
            className="text-neutral-200"
            onClick={() => setOpen(!open)}
          />
        </div>
      )}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{
              duration: 0.3,
              ease: "easeInOut",
            }}
            className={cn(
              "fixed h-full w-full inset-0 bg-neutral-900 p-10 z-[100] flex flex-col justify-between",
              className,
            )}
          >
            <div
              className="absolute right-10 top-10 z-50 text-neutral-200"
              onClick={() => setOpen(!open)}
            >
              <Icon icon="eva:close-outline" />
            </div>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const SidebarLink = ({
  link,
  className,
  ...props
}: {
  link: Links;
  className?: string;
  props?: LinkProps;
}) => {
  const { open, animate } = useSidebar();
  const router = useRouter();

  // 1) If this link has sublinks, render an Accordion parent
  if (link.subLinks && link.subLinks.length > 0) {
    return (
      <AccordionItem value={link.label} className="w-full">
        <AccordionTrigger
          showChevron={animate ? open : true}
          className={cn(
            "flex items-center justify-between p-2 hover:bg-[#393939] rounded-lg w-full",
          )}
          onClick={() => {
            if (link.onClick) {
              link.onClick();
            } else if (link.href) {
              router.push(link.href);
            }
          }}
        >
          <div className="flex items-center gap-2.5 text-white">
            {link.icon}

            <motion.span
              animate={{
                display: animate
                  ? open
                    ? "inline-block"
                    : "none"
                  : "inline-block",
                opacity: animate ? (open ? 1 : 0) : 1,
              }}
              className="text-sm whitespace-pre"
            >
              {link.label}
            </motion.span>
          </div>
        </AccordionTrigger>

        <AccordionContent className="ml-3 mt-2 accordionScrollar">
          {link.subLinks.map((subLink, idx) => (
            <SidebarLink key={idx} link={subLink} />
          ))}
        </AccordionContent>
      </AccordionItem>
    );
  }

  return (
    <div
      onClick={() => {
        if (link.onClick) {
          link.onClick();
        } else if (link.href) {
          router.push(link.href);
        }
      }}
      className={cn(
        "flex items-center justify-start gap-2 p-2 hover:bg-[#393939] rounded-lg cursor-pointer",
        className,
      )}
      {...props}
    >
      {link.icon}

      <motion.span
        animate={{
          display: animate ? (open ? "inline-block" : "none") : "inline-block",
          opacity: animate ? (open ? 1 : 0) : 1,
        }}
        className="text-neutral-200 text-sm transition duration-150 whitespace-pre inline-block !p-0 !m-0"
      >
        {link.label}
      </motion.span>
    </div>
  );
};
