import { useState, useEffect } from 'react';
import { sanityImg, imgLoading } from '../../sanity/client';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from './ui/carousel';

// The project page's screenshot carousel. Kept in its own chunk so embla and
// ui/carousel.tsx (about 22 KB) are not part of the CaseStudy chunk; App.tsx
// loads both in parallel before a project page renders or hydrates.
export function ProjectGallery({
  title,
  gallery,
  onOpen,
}: {
  title: string;
  gallery: any[];
  onOpen: (index: number) => void;
}) {
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideCount, setSlideCount] = useState(0);

  // Carousel slide tracking
  useEffect(() => {
    if (!carouselApi) return;
    setSlideCount(carouselApi.scrollSnapList().length);
    setCurrentSlide(carouselApi.selectedScrollSnap());

    const onSelect = () => {
      setCurrentSlide(carouselApi.selectedScrollSnap());
    };
    carouselApi.on('select', onSelect);
    return () => {
      carouselApi.off('select', onSelect);
    };
  }, [carouselApi]);

  return (
    <div className="relative">
      <Carousel
        setApi={setCarouselApi}
        opts={{
          align: 'start',
          loop: false,
          dragFree: true,
        }}
        className="w-full"
      >
        <CarouselContent className="-ml-3 md:-ml-4">
          {gallery.map((img: any, i: number) => (
            <CarouselItem
              key={i}
              className="pl-3 md:pl-4 basis-[55%] sm:basis-[40%] md:basis-[30%] lg:basis-[22%]"
            >
              <button
                onClick={() => onOpen(i)}
                className="block w-full group cursor-zoom-in focus:outline-none"
              >
                <div className="relative overflow-hidden border border-hairline bg-paper-2 transition-colors duration-300 group-hover:border-ink">
                  <img
                    {...sanityImg(img, { widths: [270, 540, 810], quality: 85 })}
                    sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, (min-width: 640px) 40vw, 55vw"
                    alt={`${title} screenshot ${i + 1}`}
                    className="w-full h-auto object-contain aspect-[9/20]"
                    {...imgLoading(i === 0)}
                  />
                </div>
              </button>
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Navigation arrows — positioned outside the carousel */}
        <CarouselPrevious className="hidden md:inline-flex -left-5 size-10 rounded-none border-hairline bg-paper shadow-none hover:bg-ink hover:text-paper transition-colors" />
        <CarouselNext className="hidden md:inline-flex -right-5 size-10 rounded-none border-hairline bg-paper shadow-none hover:bg-ink hover:text-paper transition-colors" />
      </Carousel>

      {/* Dot indicators */}
      {slideCount > 1 && (
        <div className="flex justify-center gap-1.5 mt-5">
          {Array.from({ length: slideCount }).map((_, i) => (
            <button
              key={i}
              onClick={() => carouselApi?.scrollTo(i)}
              className={`transition-all duration-300 ${i === currentSlide
                ? 'w-6 h-1.5 bg-ink'
                : 'w-1.5 h-1.5 bg-hairline hover:bg-ink-faint'
                }`}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}

      {/* Slide counter */}
      <p className="text-center font-mono text-xs text-ink-faint mt-3">
        {currentSlide + 1} / {gallery.length}
      </p>
    </div>
  );
}
