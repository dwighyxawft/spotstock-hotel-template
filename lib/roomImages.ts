// Single source of room images. SpotStock does not return room images, so every
// room shows the same two placeholders. When real room images become available
// (e.g. SpotStock adds an images field), replace the logic here only.
export const ROOM_LOGO_IMAGE = "/image.png";
export const ROOM_PLACEHOLDER_IMAGE = "/images/room-placeholder.jpg";

export function getRoomImages(_roomType?: { name?: string } | null): string[] {
  return [ROOM_LOGO_IMAGE, ROOM_PLACEHOLDER_IMAGE];
}
