import { FontInfo } from "@remotion/google-fonts";
import { loadFontFromInfo } from "@remotion/google-fonts/from-info";
import { getInfo as getRobotoFontInfo } from "@remotion/google-fonts/Roboto";
import { useLayoutEffect, useMemo, useState } from "react";
import {
  cancelRender,
  continueRender,
  delayRender,
  getRemotionEnvironment,
} from "remotion";
import { FontStyle } from "../../items/text/text-item-type";

const fontInfoPromiseCache: Record<string, Promise<FontInfo>> = {};

export const getFontVariants = (fontInfo: FontInfo) => {
  const styles: FontStyle[][] = [];
  const variants = Object.keys(fontInfo.fonts);

  // Sort variants so "regular" comes first, then the rest alphabetically
  const sortedVariants = [
    ...variants.filter((v) => v.toLowerCase() === "normal"),
    ...variants.filter((v) => v.toLowerCase() !== "normal").sort(),
  ];

  for (const variant of sortedVariants) {
    styles.push([]);
    const weights = Object.keys(fontInfo.fonts[variant]);
    for (const weight of weights) {
      styles[styles.length - 1].push({ variant, weight });
    }
  }
  return styles;
};

export const loadFontInfoFromApi = async (
  fontFamily: string,
): Promise<FontInfo> => {
  if (!fontInfoPromiseCache[fontFamily]) {
    fontInfoPromiseCache[fontFamily] = (async () => {
      try {
        const response = await fetch(`/api/fonts/${fontFamily}`);
        if (!response.ok) {
          throw new Error(`Font ${fontFamily} not found`);
        }
        return (await response.json()) as FontInfo;
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn(
          `Failed to load font ${fontFamily}, falling back to Roboto. Did you set up the font endpoint? https://www.remotion.dev/docs/editor-starter/backend-routes`,
          error,
        );
        return getRobotoFontInfo();
      }
    })();
  }

  return fontInfoPromiseCache[fontFamily];
};

export const loadFontInfo = async ({
  fontFamily,
  fontInfosDuringRendering,
}: {
  fontFamily: string;
  fontInfosDuringRendering: FontInfo | null;
}) => {
  if (getRemotionEnvironment().isRendering) {
    if (!fontInfosDuringRendering) {
      throw new Error("Need fontInfosDuringRendering in rendering");
    }

    return fontInfosDuringRendering;
  }

  return loadFontInfoFromApi(fontFamily);
};

type LoadFontInfo = {
  fontFamily: string;
  fontVariant: string;
  fontWeight: string;
  fontInfosDuringRendering: FontInfo | null;
};

export const loadFontFromTextItem = async (item: LoadFontInfo) => {
  const fontInfo = await loadFontInfo({
    fontFamily: item.fontFamily,
    fontInfosDuringRendering: item.fontInfosDuringRendering,
  });

  try {
    await loadFontFromInfo(fontInfo, item.fontVariant, {
      weights: [item.fontWeight],
    }).waitUntilDone();
  } catch (error) {
    // Font doesn't have this weight/variant combo, try fallback to normal 400
    // eslint-disable-next-line no-console
    console.warn(
      `Failed to load font ${item.fontFamily} with variant ${item.fontVariant} weight ${item.fontWeight}, falling back to normal 400`,
      error,
    );
    try {
      await loadFontFromInfo(fontInfo, "normal", {
        weights: ["400"],
      }).waitUntilDone();
    } catch (fallbackError) {
      // Even fallback failed, log but don't throw - render will use system font
      // eslint-disable-next-line no-console
      console.error(
        `Failed to load fallback font for ${item.fontFamily}`,
        fallbackError,
      );
    }
  }
};

export const useLoadFontFromTextItem = ({
  fontFamily,
  fontInfosDuringRendering,
  fontVariant,
  fontWeight,
}: LoadFontInfo) => {
  const [loaded, setLoaded] = useState(false);
  const prom = useMemo(() => {
    return loadFontFromTextItem({
      fontFamily,
      fontInfosDuringRendering,
      fontVariant,
      fontWeight,
    });
  }, [fontFamily, fontInfosDuringRendering, fontVariant, fontWeight]);

  useLayoutEffect(() => {
    const handle = delayRender("Loading font");
    prom
      .then(() => {
        continueRender(handle);
        setLoaded(true);
      })
      .catch((err) => {
        cancelRender(err);
      });
  }, [prom, loaded]);

  return loaded;
};
