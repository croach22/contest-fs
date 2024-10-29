"use client"
import React, { useState, forwardRef } from "react";
import { ChevronRightIcon, ChevronDownIcon } from "@heroicons/react/24/outline";
import { Icon } from "@iconify/react";

interface AccordionProps {
  title: string;
  content: React.ReactNode;
  nested?: boolean;
  icon?: any;
  onAccordionClick?: () => void;
  classNameStyle?:string;
}

// Modify Accordion to accept ref using forwardRef
const Accordion = forwardRef<HTMLDivElement, AccordionProps>(
  ({ title, content, nested, icon,onAccordionClick,classNameStyle }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const toggleAccordion = () => {
      setIsOpen(!isOpen);
      if (onAccordionClick) {
        onAccordionClick();
      }
    };

    return (
      <div ref={ref} className={`${nested ? "ml-0" : "mb-2"} ${classNameStyle || ""}`}>
        <div
          className={`flex items-center cursor-pointer justify-between`}
          onClick={toggleAccordion}
        >
          <div className="flex items-center">
            <div className="flex gap-4 items-center">
              <Icon icon={icon} className="h-5 w-5" />
              <span className="text-base">
                {title.length > 12 ? `${title.slice(0, 12)}...` : title}
              </span>
            </div>
          </div>
          {isOpen ? (
            <ChevronDownIcon className="h-5 w-5 ml-3" />
          ) : (
            <ChevronRightIcon className="h-5 w-5 ml-3" />
          )}
        </div>
        {isOpen && (
          <div className={`ml-6 mt-3 text-xs accordion-content`}>{content}</div>
        )}
      </div>
    );
  }
);

// Set display name for debugging
Accordion.displayName = "Accordion";

export default Accordion;
