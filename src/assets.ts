// Original exports belong in public/media. Empty slots render without broken images.
export const media = {
  logo: "media/home-imgLayer1.svg",
  hero: "media/hero-suv.webp",
  atmosphere: "media/home-img.webp",
  workshop: "media/branches/kiev-workshop-2.webp",
  hotelWorkshop: "media/branches/hotel-workshop-3.webp",
  kievReception: "media/branches/kiev-reception-2.webp",
  kievHospitality: "media/branches/kiev-reception-1.webp",
  history: "media/home-imgRectangle11.webp",
  service: "media/280-imgRectangle11.webp",
  diagnosticIllustration: "media/home-imgRectangle10.webp",
  symbols: [
    "media/home-imgRectangle3.webp",
    "media/home-imgRectangle4.webp",
    "media/home-imgRectangle5.webp",
  ],
  promotions: [
    "media/home-imgRectangle8.webp",
    "media/home-imgRectangle9.webp",
    "media/home-imgRectangle10.webp",
  ],
  serviceIllustrations: {
    diagnostics: "media/219-imgRectangle15.webp",
    maintenance: "media/219-imgRectangle25.webp",
    engine: "media/219-imgRectangle19.webp",
    suspension: "media/219-imgRectangle20.webp",
    electrics: "media/219-imgRectangle23.webp",
    body: "media/219-imgRectangle21.webp",
    climate: "media/services/climate-symbol.svg",
    retrofit: "media/219-imgRectangle24.webp",
    detailing: "media/219-imgRectangle22.webp",
  } as Record<string, string>,
  approachIllustrations: [
    "media/287-imgRectangle8.webp",
    "media/287-imgRectangle9.webp",
    "media/287-imgRectangle10.webp",
    "media/287-imgRectangle11.webp",
    "media/287-imgRectangle12.webp",
    "media/287-imgRectangle27.webp",
  ],
  models: {
    "e-W213": "media/219-imgRectangle16.webp",
    "s-W222": "media/219-imgRectangle17.webp",
    "gle-W166 (ML / GLE)": "media/219-imgRectangle18.webp",
  } as Record<string, string>,
};
import { imagePath } from "./cms";
export const assetUrl = (path: string) => {
  const resolved = imagePath(path);
  return resolved
    ? `${import.meta.env.BASE_URL}${resolved.replace(/^\//, "")}`
    : "";
};
