// Browser-side resize + re-encode for Syllabus Gallery uploads.
// Each upload produces a full-size copy (for the detail modal) and a small thumbnail
// (for the grid). The thumbnail is stored under `<gallery path>/thumbs/<same file name>`,
// so the grid can derive its URL from the full image URL without a schema change.

const GALLERY_PATH = '/uploads/syllabus-gallery/'
const THUMB_DIR = 'thumbs'

const FULL_MAX_WIDTH = 1600
const FULL_QUALITY = 0.8
const THUMB_MAX_WIDTH = 600
const THUMB_QUALITY = 0.75

const EXT_BY_TYPE = { 'image/webp': 'webp', 'image/jpeg': 'jpg' }

let outputTypePromise = null

// WebP where the browser can encode it, JPEG otherwise.
function getOutputType() {
    if (!outputTypePromise) {
        outputTypePromise = (async () => {
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = 1
            const blob = await encode(canvas, 'image/webp', 0.8)
            return blob && blob.type === 'image/webp' ? 'image/webp' : 'image/jpeg'
        })()
    }
    return outputTypePromise
}

function encode(canvas, type, quality) {
    return new Promise(resolve => canvas.toBlob(resolve, type, quality))
}

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file)
        const img = new Image()
        img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')) }
        img.src = url
    })
}

// Scales down (never up) so the longest edge is at most maxWidth wide.
async function resizeTo(img, maxWidth, type, quality) {
    const scale = Math.min(1, maxWidth / img.naturalWidth)
    const width = Math.round(img.naturalWidth * scale)
    const height = Math.round(img.naturalHeight * scale)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (type === 'image/jpeg') {
        // JPEG has no transparency; avoid black backgrounds on transparent PNGs.
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, width, height)
    }
    ctx.drawImage(img, 0, 0, width, height)

    const blob = await encode(canvas, type, quality)
    if (!blob) throw new Error('Image encoding failed')
    return blob
}

// Returns { full, thumb, ext }. Both blobs share the same type, so they share the file name.
// Falls back to the original file if the browser cannot process it (for example, animated GIFs).
export async function prepareGalleryImage(file) {
    const dot = file.name.lastIndexOf('.')
    const originalExt = dot !== -1 ? file.name.slice(dot + 1).toLowerCase() : 'jpg'
    const original = { full: file, thumb: file, ext: originalExt }

    if (file.type === 'image/gif') return original

    try {
        const type = await getOutputType()
        const img = await loadImage(file)
        const full = await resizeTo(img, FULL_MAX_WIDTH, type, FULL_QUALITY)
        const thumb = await resizeTo(img, THUMB_MAX_WIDTH, type, THUMB_QUALITY)
        return { full, thumb, ext: EXT_BY_TYPE[type] }
    } catch (error) {
        console.warn('Image compression skipped, uploading original:', error)
        return original
    }
}

// Maps a full gallery image URL to its thumbnail URL. Images uploaded before thumbnails
// existed have no thumbnail; the caller should pass the full URL as the fallback.
export function galleryThumbUrl(url) {
    if (!url || !url.includes(GALLERY_PATH) || url.includes(`${GALLERY_PATH}${THUMB_DIR}/`)) return url
    return url.replace(GALLERY_PATH, `${GALLERY_PATH}${THUMB_DIR}/`)
}

export const GALLERY_UPLOAD_PATH = 'uploads/syllabus-gallery'
export const GALLERY_THUMB_UPLOAD_PATH = `${GALLERY_UPLOAD_PATH}/${THUMB_DIR}`
