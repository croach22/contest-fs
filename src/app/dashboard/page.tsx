import dynamic from "next/dynamic";
import React from "react";
const HomePage = dynamic(() => import("./homepage/page"), { ssr: false });
const page = () => {
  return <div>
    <HomePage/>
    </div>;
};

export default page;