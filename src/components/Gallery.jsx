import { useState } from 'react'

const photos = [
  {
    id: 1,
    title: 'Just the Two of Us',
    category: 'OUR WORLD',
    image: '/images/little-things-assets/just-the-two-of-us.jpg',
  },
  {
    id: 2,
    title: 'Little Laughs',
    category: 'HAPPINESS',
    image: '/images/little-things-assets/little-laughs.gif',
  },
  {
    id: 3,
    title: 'Caught in a Moment',
    category: 'CANDID MEMORIES',
    image: '/images/little-things-assets/caught-in-a-moment.jpg',
  },
  {
    id: 4,
    title: 'Little Adventures',
    category: 'TOGETHER',
    image: '/images/little-things-assets/little-adventures.gif',
  },
  {
    id: 5,
    title: 'Miles & Memories',
    category: 'ADVENTURES',
    image: '/images/little-things-assets/miles-and-memories.jpg',
  },
   {
    id: 6,
    title: 'The Silly Moments',
    category: 'JUST US',
    image: '/images/little-things-assets/the-silly-moments.gif',
  },
]

function Gallery() {
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  return (
    <section className="gallery-section" id="gallery">
      <p className="eyebrow">CAPTURING OUR LITTLE WORLD</p>

      <h2>The Little Things</h2>

      <p className="gallery-intro">
        Little adventures, endless laughter, and memories that feel like home.
      </p>

      <div className="gallery-grid">
        {photos.map((photo) => (
          <button
            className="gallery-item"
            key={photo.id}
            onClick={() => setSelectedPhoto(photo)}
            aria-label={`View ${photo.title}`}
          >
            <img
              src={photo.image}
              alt={photo.title}
              loading="lazy"
              decoding="async"
            />

            <div className="gallery-overlay">
              <span>{photo.category}</span>
              <h3>{photo.title}</h3>
            </div>
          </button>
        ))}
      </div>

      {selectedPhoto && (
        <div
          className="gallery-lightbox"
          onClick={() => setSelectedPhoto(null)}
          role="presentation"
        >
          <button
            className="gallery-close"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Close image"
          >
            ×
          </button>

          <img
            src={selectedPhoto.image}
            alt={selectedPhoto.title}
            onClick={(event) => event.stopPropagation()}
          />

          <p>{selectedPhoto.title}</p>
        </div>
      )}
    </section>
  )
}

export default Gallery