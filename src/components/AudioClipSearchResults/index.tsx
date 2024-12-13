import Image from "next/image";
import { headerDataStore } from "@/store/HeaderDataStore";
import { observer } from "mobx-react-lite";
import Loader from "../loader";
import { useRouter } from "next/navigation";
import { formatTimeSecond } from "@/lib/utils";
import { Clip } from "@/interfaces/clip";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";

const AudioClipSearchResults = observer(() => {
  const router = useRouter();
  const handleVideoNavigation = (id: number, startTime: number) => {
    router.push(`/dashboard/videoDetails/${id}`);
    videoDetailsHeaderDataStore.setClipStartTime(startTime);
  };

  return (
    <div className="container mx-auto bg-black">
      {headerDataStore.loading ? (
        <div className="flex justify-center h-screen mt-6">
          <Loader />
        </div>
      ) : (
        <>
          {!headerDataStore.loading &&
            (!headerDataStore?.searchResults?.results ||
              headerDataStore?.searchResults?.results?.length === 0) && (
              <div className="text-center text-white mt-6">
                No data available.
              </div>
            )}
          {!headerDataStore.loading &&
            headerDataStore?.searchResults?.results?.length > 0 && (
              <>
                <div className="mt-6 grid gap-4">
                  {headerDataStore?.searchResults?.results?.map(
                    (clip: Clip) => {
                      return (
                        <div
                          key={clip.id}
                          className="bg-[#393939] max-h-[126px] text-white rounded-lg flex flex-col md:flex-row items-center p-4 cursor-pointer"
                          onClick={() =>
                            handleVideoNavigation(clip?.fileId, clip?.start)
                          }
                        >
                          {clip?.thumbnailUrl ? (
                            <div className="max-w-[150px] max-h-[90px] md:w-full md:h-24 overflow-hidden rounded-md mr-4">
                              <Image
                                src={clip?.thumbnailUrl}
                                alt="Thumbnail"
                                className="object-cover w-full h-full"
                                width={500}
                                height={500}
                              />
                            </div>
                          ) : (
                            <div className="max-w-[150px] max-h-[90px] md:w-full md:h-24 overflow-hidden rounded-md mr-4 flex items-center justify-center bg-[#2e2e2e]">
                              <span className="text-gray-500 text-sm">
                                No Image
                              </span>
                            </div>
                          )}

                          <div className="flex flex-col flex-1">
                            <p className="text-base mb-2 line-clamp-2">
                              {clip.text}
                            </p>
                            <div className="flex flex-wrap gap-3 items-center">
                              <span className="text-base">{clip.filename}</span>
                              <span className="text-[#9B9B9B] text-xs">
                                {formatTimeSecond(clip.start)} -{" "}
                                {formatTimeSecond(clip.end)}
                              </span>
                              <span className="text-[#9B9B9B] text-xs ml-1">
                                {`${clip.score}% match`}
                              </span>
                              <span className="text-[#9B9B9B] text-xs ml-1">
                                {`${clip.confidence} confidence`}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              </>
            )}
        </>
      )}
    </div>
  );
});

export default AudioClipSearchResults;
