import React from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import Image from "next/image";
import DummyImage from "../../app/assets/images/images-dummy.jpg";
import DummyImage2 from "../../app/assets/images/images-dummy-2.jpg";
import { useRouter } from "next/navigation";

const items = [
    {
        id: 1,
        image: DummyImage,
        title: "Finance12345.mov",
        date: "01/02/24",
        size: "5.0gb",
        clips: 12,
    },
    {
        id: 2,
        image: DummyImage2,
        title: "Finance12345.mov",
        date: "01/02/24",
        size: "5.0gb",
        clips: 12,
    },
    {
        id: 3,
        image: DummyImage,
        title: "Finance56789.mov",
        date: "02/03/24",
        size: "4.0gb",
        clips: 10,
    },
    {
        id: 4,
        image: DummyImage2,
        title: "Finance89012.mov",
        date: "03/04/24",
        size: "6.0gb",
        clips: 14,
    },
];


const CommonSearchResults = () => {
    const router = useRouter();
    const handleVideoNavigation = () => {
        router.push("/dashboard/visualVideoDetails");
    };
    return <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => (
                <div
                    key={item.id}
                    className="max-w-[275px] w-full rounded-t-md cursor-pointer"
                    onClick={handleVideoNavigation}
                >
                    <div className="relative">
                        <div className="top-2 absolute right-1">
                            <Icon
                                icon="entypo:dots-three-vertical"
                                className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
                            />
                        </div>
                        <Image
                            src={item.image}
                            alt={item.title}
                            className="w-full h-full object-cover rounded-md"
                            width={100}
                            height={100}
                        />
                        <div className="flex justify-between absolute bottom-2 w-full px-2">
                            <div className="bg-opacity-50 text-white text-sm">
                                {item.clips} clips spotted
                            </div>
                            <div className="bg-opacity-50 text-white text-sm">
                                {item.clips}
                            </div>
                        </div>
                    </div>
                    <div className="p-3 bg-[#363636] rounded-b-md text-white">
                        <h2 className="text-lg font-semibold">{item.title}</h2>
                        <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
                            <span>{item.date}</span>
                            <span className="mx-2">•</span>
                            <span>{item.size}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    </div>;
};

export default CommonSearchResults;
