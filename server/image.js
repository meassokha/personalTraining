/** The app re-encodes every upload as JPEG. Returns the bytes, or null if it is not one or is too big. */
export function decodeJpeg(dataUrl, maxBytes) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl ?? '')
  if (!match) return null
  const bytes = Buffer.from(match[1], 'base64')
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  return jpeg && bytes.length <= maxBytes ? bytes : null
}
