import { useLayoutEffect, useState } from "react";

const useContainerWidth = (
  ref: React.RefObject<HTMLElement>,
): number => {
  const [w, setW] = useState(0);

  useLayoutEffect(() => {
    if (!ref.current) return;
    const update = () => setW(ref.current!.offsetWidth);

    update();
    const ro = new ResizeObserver(update);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);

  return w;
};

export default useContainerWidth;