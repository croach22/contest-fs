import { Icon } from "@iconify/react";
import React, { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  formatDate,
  formatTime,
  formatTimeSecond,
} from "../../lib/utils";
import Loader from "../loader/page";
import Image from "next/image";
import myImage from "../../app/assets/images/dummy-image.png"

// Sample static data
const staticData = {
  pagination: { totalHits: 5 },
  results: [
    {
      file_id: "1",
      filename: "Sample Video 1",
      created_time: "2023-11-05T12:34:56Z",
      variants: {
        p480: {
          thumbnail_url: "/path/to/thumbnail1.jpg",
          duration_in_ms: 600000,
        },
      },
      segments: [
        { text: "Sample segment 1", start_time: 0 },
        { text: "Sample segment 2", start_time: 10000 },
      ],
    },
  ],
};

const SearchResults = () => {
  const [loading, setLoading] = useState(false);
  const [sortOrder, setSortOrder] = useState("new");
  const [searchResults, setSearchResults] = useState(staticData);
  const [page, setPage] = useState(1);
  const hasMore = page < 2; 

  const observerRef = useRef(null);

  const lastAssetElementRef = useCallback(
    (node) => {
      if (loading) return;
      if (observerRef.current) observerRef.current.disconnect();

      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          setLoading(true);
          // Simulate loading new page data
          setTimeout(() => {
            setPage((prevPage) => prevPage + 1);
            setLoading(false);
          }, 1000);
        }
      });

      if (node) observerRef.current.observe(node);
    },
    [loading, hasMore]
  );

  return (
    <div className="container mx-auto">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-white text-2xl font-medium">
          {searchResults.pagination.totalHits} results found
        </h1>
        <div className="relative flex w-max items-center gap-2">
          <Icon
            icon="flowbite:bars-from-left-outline"
            className="text-3xl cursor-pointer"
          />
          <select
            className="appearance-none p-2 bg-black text-white border border-gray-600 rounded-md pr-8"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="new">Newest to Oldest</option>
            <option value="old">Oldest to Newest</option>
          </select>
        </div>
      </div>

      {loading && page === 1 ? (
        <div className="flex justify-center items-center h-64">
          <Loader />
        </div>
      ) : (
        <div>
          {searchResults.results.map((asset, index) => (
            <div
              key={`${asset.file_id}-${index}`}
              className="flex flex-col md:flex-row bg-black text-white py-6 space-y-4 md:space-y-0 border-b !border-opacity-30 last:border-b-0"
              ref={
                index === searchResults.results.length - 1
                  ? lastAssetElementRef
                  : null
              }
            >
              <div className="w-full md:w-1/3 relative">
                <Link
                  href={{
                    pathname: "/videodetails",
                    query: { file_id: asset.file_id, isSearch: true },
                  }}
                >
                  <Image
                    src={myImage}
                    alt={asset.filename}
                    className="object-cover rounded-lg w-full h-full sm:max-w-[350px] sm:max-h-[225px] cursor-pointer"
                  />
                </Link>
                {asset.variants.p480.duration_in_ms && (
                  <div className="absolute bottom-[3px] right-[11px] bg-black bg-opacity-50 text-white px-2 py-1 rounded-md text-sm">
                    {formatTime(asset.variants.p480.duration_in_ms)}
                  </div>
                )}
              </div>
              <div className="flex-1 ml-0 md:ml-4 space-y-2">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center">
                  <h2 className="font-bold text-lg flex gap-2 lg:gap-4 items-center">
                    {asset.filename}
                    <p className="text-gray-400 text-sm font-normal">
                      Upload date {formatDate(asset.created_time)}
                    </p>
                  </h2>
                  <div className="mt-2 lg:mt-0">
                    <button className="flex items-center space-x-2 text-white text-sm border rounded-md px-3 py-2">
                      <Link
                        href={{
                          pathname: "/videodetails",
                          query: { file_id: asset.file_id, isSearch: true },
                        }}
                      >
                        <span>See more</span>
                      </Link>
                      <Icon
                        icon="ic:round-chevron-right"
                        className="text-xl cursor-pointer"
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {asset.segments
                    .slice()
                    .sort((a, b) => a.start_time - b.start_time)
                    .map((item, index) => (
                      <li
                        key={index}
                        className="flex justify-between text-sm gap-2"
                      >
                        <p>{`"${item.text}"`}</p>
                        <span className="text-white">
                          {formatTimeSecond(item.start_time)}
                        </span>
                      </li>
                    ))}
                </div>
              </div>
            </div>
          ))}

          {loading && page > 1 && (
            <div className="flex justify-center items-center h-32">
              <Loader />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchResults;
