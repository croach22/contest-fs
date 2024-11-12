"use client"
import React, { useState } from "react";
import { Icon } from "@iconify/react";

interface SearchBarProps {
  className?: string;
  placeholder: string;
  tags: string[];
  addTag: (tag: string) => void;
  removeTag: (index: number) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({
  className = "",
  tags,
  placeholder,
  addTag,
  removeTag,
}) => {
  const [inputValue, setInputValue] = useState("");

  const handleAddTag = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      (event.key === "Enter" || event.key === " ") &&
      inputValue.trim() !== ""
    ) {
      event.preventDefault();
      if (!tags.includes(inputValue.trim())) {
        addTag(inputValue.trim());
      }
      setInputValue("");
    }

    if (event.key === "Backspace" && inputValue === "") {
      removeTag(tags.length - 1);
    }
  };

  return (
    <div className={`relative flex-grow items-center gap-2 ${className}`}>
      {/* <Icon
        icon="ion:search"
        className="absolute left-3 top-1/2 transform -translate-y-1/2 text-xl text-white mr-8"
      /> */}
      <div className="flex items-center w-full border border-gray-600 rounded-md bg-black text-white pr-4 py-[10px]">
        <div className="flex flex-wrap items-center pl-3 space-x-2 flex-grow">
          {tags?.map((tag, index) => (
            <div
              key={index}
              className="flex items-center bg-transparent border-white border-2 px-2 py-1 text-sm text-white rounded-full"
            >
              <span>{tag}</span>
              <button
                type="button"
                className="ml-2 text-gray-400 hover:text-gray-200"
                onClick={() => removeTag(index)}
              >
                <Icon icon="ic:round-close" className="text-white" />
              </button>
            </div>
          ))}

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleAddTag}
            placeholder={placeholder}
            className="bg-transparent text-white focus:outline-none focus:ring-0 border-none flex-grow w-auto max-w-[50%]"
          />
        </div>
      </div>
    </div>
  );
};

export default SearchBar;
