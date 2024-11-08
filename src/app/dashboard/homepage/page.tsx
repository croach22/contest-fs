import Image from 'next/image';
import myImage from "../../assets/images/click-logo.png"
const HomePage = () => {
    return (
        <div className="relative cursor-pointer p-2 bg-[#393939] !rounded-md max-w-[208px]">
          <div className="relative max-w-[208px] max-h-[150px] h-[150px] w-full">
            <Image
              src={myImage}
              alt="Video Thumbnail"
              width={208}
              height={150}
              className="w-full h-full object-cover !rounded-md bg-cover"
            />
            {/* Video Duration */}
            <div className="absolute bottom-[1.6px] right-2 bg-black bg-opacity-50 text-white text-sm px-1 rounded">
              02:34
            </div>
          </div>
    
          {/* Video Title and Date */}
          <div className="mt-2 flex justify-between items-center">
            <p className="text-white truncate max-w-[70%]">Sample Video Title</p>
            <p className="text-gray-400 text-sm whitespace-nowrap">01/01/2024</p>
          </div>
        </div>
      );
    };

export default HomePage;

