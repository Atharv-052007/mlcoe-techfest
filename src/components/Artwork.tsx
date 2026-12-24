type ArtworkProps = {
  file: string;
  sizes: string;
  alt?: string;
  className?: string;
  priority?: boolean;
};

const widths = [480, 960, 1440, 2560];

export default function Artwork({ file, sizes, alt = "", className, priority }: ArtworkProps) {
  // Use the pre-encoded WebPs directly to avoid another lossy pass.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      alt={alt}
      src={`/art/960/${file}`}
      srcSet={widths.map(width => `/art/${width}/${file} ${width}w`).join(", ")}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}
