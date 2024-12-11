import { Separator } from "../ui/separator";
import Image from "next/image";
import { headerDataStore } from "@/store/HeaderDataStore";
import { observer } from "mobx-react-lite";
import Loader from "../loader";
import { useRouter } from "next/navigation";

interface Clip {
  id: string;
  thumbnailUrl?: string;
  fileId: number;
  text: string;
  start: number;
  end: number;
  filename: string;
  externalId: string;
}

const AudioClipSearchResults = observer(() => {
  const router = useRouter();
  const handleVideoNavigation = (id: number) => {
    router.push(`/dashboard/videoDetails/${id}`);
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
                <div className="flex items-center gap-4">
                  <div className="text-lg text-white">Video87392rgh.mov</div>
                  <div className="text-[#F9F7F199] text-sm w-full">
                    {headerDataStore?.searchResults?.results?.length
                      ? `${headerDataStore?.searchResults?.results?.length} clips Found`
                      : null}
                  </div>
                  <Separator className="max-w-[70%] bg-white" />
                </div>
                <div className="mt-6 grid gap-4">
                  {headerDataStore?.searchResults?.results?.map(
                    (clip: Clip) => (
                      <div
                        key={clip.id}
                        className="bg-[#393939] max-h-[126px] text-white rounded-lg flex flex-col md:flex-row items-center p-4 cursor-pointer"
                        onClick={() => handleVideoNavigation(clip?.fileId)}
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
                            <span className="text-base">
                              Quote A • {clip.end - clip.start} Sec
                            </span>
                            <span className="text-[#9B9B9B] text-xs">
                              {clip.filename}
                            </span>
                          </div>
                        </div>
                      </div>
                    ),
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
