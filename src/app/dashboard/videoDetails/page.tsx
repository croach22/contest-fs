import dynamic from "next/dynamic";
import React from "react";
const ClientOnlyComponent = dynamic(() => import("./VideoDetails"), {
  ssr: false,
});

const page = () => {
  return (
    <div>
      <ClientOnlyComponent />
    </div>
  );
};

export default page;
