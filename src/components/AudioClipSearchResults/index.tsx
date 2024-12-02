import { Separator } from "../ui/separator";
import Image from "next/image";
import ImageDummy from "../../app/assets/images/images-dummy.jpg";

const AudioClipSearchResults = () => {
    const clipsData = [
        {
            id: 1,
            description: "Lorem Ipsum is simply dummy text of the printing and typesetting industry.",
            duration: "10 SEC",
            videoName: "Video.mov",
        },
        {
            id: 2,
            description: "The industry's standard dummy text ever since the 1500s.",
            duration: "15 SEC",
            videoName: "Clip1.mov",
        },
        {
            id: 3,
            description: "Lorem Ipsum has been used for typesetting for over 500 years.",
            duration: "20 SEC",
            videoName: "Clip2.mov",
        },
        {
            id: 4,
            description: "It has survived not only five centuries but also the leap into electronic typesetting.",
            duration: "25 SEC",
            videoName: "Clip3.mov",
        },
    ];

    return (
        <div className="container mx-auto bg-black">
            <div className="flex items-center gap-4">
                <div className="text-lg text-white">Video87392rgh.mov</div>
                <div className="text-[#F9F7F199] text-sm w-full">4 clips found</div>
                <Separator className="max-w-[70%] bg-white" />
            </div>
            <div className="mt-6 grid gap-4">
                {clipsData.map((clip) => (
                    <div
                        key={clip.id}
                        className="bg-[#393939] max-h-[126px] text-white rounded-lg flex flex-col md:flex-row items-center p-4"
                    >
                        <div className="max-w-[150px] max-h-[90px] md:w-full md:h-24 overflow-hidden rounded-md mr-4">
                            <Image
                                src={ImageDummy}
                                alt="Thumbnail"
                                className="object-cover w-full h-full"
                                width={500}
                                height={500}
                            />
                        </div>
                        <div className="flex flex-col flex-1">
                            <p className="text-base mb-2">{clip.description}</p>
                            <div className="flex gap-3 items-center">
                                <span className="text-base">Quote A • {clip.duration}</span>
                                <span className="text-[#9B9B9B] text-xs">{clip.videoName}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AudioClipSearchResults;
