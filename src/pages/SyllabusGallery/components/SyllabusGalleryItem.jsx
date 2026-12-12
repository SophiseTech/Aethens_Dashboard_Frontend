import React from 'react'
import PropTypes from 'prop-types'
import { Image, Tag } from 'antd'
import { galleryThumbUrl } from '@utils/galleryImage'

function SyllabusGalleryItem({ item, onClick }) {
    const hasImagesArray = item.images && item.images.length > 0;
    const isSet = hasImagesArray && item.images.length > 1;

    // Cards show only the first image; the full set is viewed in the detail modal.
    const displayUrl = hasImagesArray ? item.images[0] : item.url;

    return (
        <div
            className="relative group cursor-pointer overflow-hidden rounded-lg shadow-md hover:shadow-xl transition-all duration-300"
            onClick={onClick}
        >
            <Image
                src={galleryThumbUrl(displayUrl)}
                fallback={displayUrl}
                alt={item.name}
                preview={false}
                loading="lazy"
                className="w-full h-auto object-cover bg-gray-100"
            />

            {/* Overlay with name and optional course badge */}
            <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 flex flex-col items-start pointer-events-none`}>
                <h3 className="text-white font-semibold text-sm truncate w-full">{item.name}</h3>
                {item.course && item.course.course_name && (
                    <Tag color="cyan" className="mt-1 mb-0 border-none shadow-sm">{item.course.course_name}</Tag>
                )}
                {isSet && (
                    <div className="mt-1">
                        <Tag color="default" className="m-0 border-none bg-black/50 text-white">{item.images.length} images</Tag>
                    </div>
                )}
            </div>

            {/* Hover overlay - disabled pointer events */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300 pointer-events-none" />
        </div>
    )
}

SyllabusGalleryItem.propTypes = {
    item: PropTypes.shape({
        _id: PropTypes.string.isRequired,
        name: PropTypes.string.isRequired,
        url: PropTypes.string,
        images: PropTypes.arrayOf(PropTypes.string),
        course: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    }).isRequired,
    onClick: PropTypes.func.isRequired,
}

export default SyllabusGalleryItem
