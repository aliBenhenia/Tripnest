const API_URL = process.env.NEXT_PUBLIC_API_URL || ""

/** The person's picture, or their initial on a coloured circle. */
export function avatarUrl(avatar?: string | null, name?: string | null): string {
  if (avatar && avatar !== "default-avatar.png") {
    return avatar.startsWith("/") ? `${API_URL}${avatar}` : avatar
  }
  const letter = Array.from((name || "T").trim())[0]?.toUpperCase().replace(/[<&>]/g, "") || "T"
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#4f6bed"/><text x="50" y="53" font-family="sans-serif" font-size="48" fill="#fff" text-anchor="middle" dominant-baseline="middle">${letter}</text></svg>`,
  )}`
}

/** Square 400 px picture, made in the browser, so phone photos upload fast. */
export async function shrinkPicture(file: File, side = 400): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("This picture could not be read. Please try a JPG or PNG.")
  })
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = side
  const cut = Math.min(bitmap.width, bitmap.height)
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - cut) / 2, (bitmap.height - cut) / 2, cut, cut, 0, 0, side, side)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88))
  if (!blob) throw new Error("This picture could not be read. Please try a JPG or PNG.")
  return blob
}
