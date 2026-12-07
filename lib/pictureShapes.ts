// The shapes pictures take on the page. The crop window (components/ImageCropper.tsx) uses the same shapes, so a
// picture always fits its space exactly, whatever shape it was taken in (landscape, portrait or square).
export type PictureShape = { aspect: number; width: number; round?: boolean; where: string };

/** A course's card on dashboards: 5 wide by 2 high. */
export const CARD: PictureShape = { aspect: 5 / 2, width: 1250, where: "Course card on the dashboard" };
/** The banner across a course's Home page: 3 wide by 1 high. */
export const BANNER: PictureShape = { aspect: 3, width: 2100, where: "Banner across the course's Home page" };
/** A teaching-team photo: square, shown in a circle. */
export const PHOTO: PictureShape = { aspect: 1, width: 600, round: true, where: "Teaching-team photo" };

/** The CSS that gives an element the same shape (Tailwind needs the full class names written out). */
export const SHAPE_CLASS = { card: "aspect-[5/2]", banner: "aspect-[3/1]", photo: "aspect-square" } as const;
