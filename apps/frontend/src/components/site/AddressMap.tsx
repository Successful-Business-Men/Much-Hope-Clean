/**
 * A satellite (top-down) map of an address, from Google Maps' keyless embed,
 * with a plain link that opens the same place in Google Maps. The frame loads
 * only when scrolled near, so it costs nothing on pages where it stays off screen.
 */
export function AddressMap({ address, label }: { address: string; label: string }) {
  const q = encodeURIComponent(address);
  return (
    <figure className="addr-map">
      <iframe
        className="addr-map-frame"
        title={`Map of ${label}`}
        src={`https://maps.google.com/maps?q=${q}&t=k&z=18&output=embed`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <figcaption>
        <a
          className="quietlink"
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </figcaption>
    </figure>
  );
}
