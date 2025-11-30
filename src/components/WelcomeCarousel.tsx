import React, { useState, useEffect } from 'react';

interface WelcomeCarouselProps {
  images: string[];
  messages: string[];
  onFinish: () => void;
}

const WelcomeCarousel: React.FC<WelcomeCarouselProps> = ({ images, messages, onFinish }) => {
  const [index, setIndex] = useState(0);

  // Auto slide every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (index < images.length - 1) {
        setIndex(index + 1);
      } else {
        clearInterval(interval);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [index, images.length]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-70 backdrop-blur-sm p-4">
      <div className="relative max-w-3xl w-full rounded-2xl overflow-hidden shadow-2xl">
        {/* Image */}
        <img
          src={images[index]}
          alt={`slide-${index}`}
          className="w-full h-96 object-cover transition-transform duration-700 ease-in-out transform hover:scale-105"
        />
        {/* Caption */}
        <div className="absolute bottom-4 left-4 right-4 bg-black bg-opacity-50 text-white p-4 rounded-xl">
          <h2 className="text-xl md:text-2xl font-bold mb-2">{messages[index]}</h2>
          <p className="text-sm md:text-base">Enjoy creating, publishing, and sharing your e-books effortlessly!</p>
        </div>

        {/* Navigation dots */}
        <div className="absolute bottom-4 right-4 flex space-x-2">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`w-3 h-3 rounded-full transition-colors ${i === index ? 'bg-white' : 'bg-gray-400'}`}
            ></button>
          ))}
        </div>

        {/* Skip Button */}
        <button
          onClick={onFinish}
          className="absolute top-4 right-4 px-4 py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-all"
        >
          Skip
        </button>
      </div>
    </div>
  );
};

export default WelcomeCarousel;
