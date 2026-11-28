import { useState } from 'react';
import { Eye } from 'lucide-react';
import ImagePreviewModal from './ImagePreviewModal';

export default function PreviewableImage({
  src,
  alt,
  title,
  className = 'w-full h-full object-cover',
  wrapperClassName = 'w-full h-full',
}) {
  const [isOpen, setIsOpen] = useState(false);

  if (!src) return null;

  const handleOpen = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(true);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={handleOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleOpen(e);
          }
        }}
        title="Click to preview image"
        className={`group relative overflow-hidden cursor-zoom-in ${wrapperClassName}`}
      >
        <img src={src} alt={alt || 'Item image'} className={className} />
        <span className="pointer-events-none absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center transition-colors">
          <span className="rounded-full bg-black/65 p-2 text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <Eye className="w-4 h-4" />
          </span>
        </span>
      </div>

      <ImagePreviewModal
        isOpen={isOpen}
        imageUrl={src}
        title={title || alt || 'Image Preview'}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
}