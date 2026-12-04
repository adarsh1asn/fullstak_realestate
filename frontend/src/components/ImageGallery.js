'use client';

import { useState } from 'react';

export default function ImageGallery({ images = [], title }) {
  const [active, setActive] = useState(0);
  const urls = images.map((image) => image.url).filter(Boolean);
  if (!urls.length) return <img className="gallery-main" src="/images/property-placeholder.svg" alt={title} />;

  return (
    <div className="image-gallery">
      <img
        className="gallery-main"
        src={urls[active]}
        alt={title}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = '/images/property-placeholder.svg';
        }}
      />
      {urls.length > 1 && <div className="gallery-thumbs">
        {urls.map((url, index) => <button key={url} className={index === active ? 'selected' : ''} onClick={() => setActive(index)} aria-label={`Show image ${index + 1}`}>
          <img
            src={url}
            alt=""
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/images/property-placeholder.svg';
            }}
          />
        </button>)}
      </div>}
    </div>
  );
}
