/** Widths (px) the server makes for every uploaded photo. */
export const MEDIA_WIDTHS = [400, 600, 800, 1000, 1600];
export const isUpload = (ref: string) => ref.startsWith('media/');
