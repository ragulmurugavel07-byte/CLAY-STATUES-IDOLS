import { Star, StarHalf } from 'lucide-react';

export function StarRating({
  rating,
  size = 16,
  showValue = false,
}: {
  rating: number;
  size?: number;
  showValue?: boolean;
}) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.25 && rating - full < 0.75;
  const roundedFull = rating - full >= 0.75 ? full + 1 : full;

  return (
    <span className="inline-flex items-center gap-1" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => {
          if (i <= roundedFull && !(i === roundedFull && half && roundedFull > full)) {
            return <Star key={i} size={size} className="fill-gold-400 text-gold-500" />;
          }
          if (i === full + 1 && half) {
            return (
              <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
                <Star size={size} className="absolute inset-0 text-earth-300" />
                <StarHalf size={size} className="absolute inset-0 fill-gold-400 text-gold-500" />
              </span>
            );
          }
          return <Star key={i} size={size} className="text-earth-300" />;
        })}
      </span>
      {showValue && <span className="text-sm font-bold text-earth-700">{rating.toFixed(1)}</span>}
    </span>
  );
}
