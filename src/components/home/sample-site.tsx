interface SampleSiteProps {
  /** How far down the page the picture starts */
  top?: number;
  mark: { x: number; y: number; w: number; h: number };
}

const GAP = 10;
const CORNER = 24;

/** A made-up shop's home page with one part marked, the way reports show a problem. */
export function SampleSite({ top = 0, mark: { x, y, w, h } }: SampleSiteProps) {
  const [left, upper, right, lower] = [x - GAP, y - GAP, x + w + GAP, y + h + GAP];
  return (
    <svg role="img" aria-label="Example: a problem marked on a shop’s home page" viewBox={`0 ${top} 800 500`} className="block h-auto w-full">
      <rect width="800" height="1000" fill="#F8F4ED" />
      <g fontFamily="Georgia, serif" fill="#4A2F22">
      <text x="48" y="42" fontSize="20" fontWeight="700">Fernhill Pottery</text>
      <g fontSize="14">
      <text x="500" y="41">Shop</text>
      <text x="560" y="41">Workshops</text>
      <text x="656" y="41">About</text>
      <text x="716" y="41">Contact</text></g>
      <text x="48" y="170" fontSize="42">Thrown by hand,</text>
      <text x="48" y="218" fontSize="42">fired in small batches</text>
      <text x="48" y="262" fontSize="16">Stoneware from our studio in the hills.</text>
      <rect x="48" y="306" width="176" height="46" fill="#EDE3D4" />
      <text x="136" y="334" fontSize="15" textAnchor="middle" fill="#CDBDA6">See the collection</text>
      <rect x="500" y="84" width="300" height="376" fill="#D8BF9F" />
      <rect x="500" y="380" width="300" height="80" fill="#B98F68" />
      <path d="M565 180H605V220C646 257 640 367 607 400H563C530 367 524 257 565 220Z" fill="#7C3F28" />
      <path d="M678 270H722V293C766 316 760 380 724 400H676C640 380 634 316 678 293Z" fill="#F1E6D6" />
      <text x="48" y="526" fontSize="24">New from the kiln</text>
      <rect x="48" y="548" width="164" height="200" fill="#E6D5BE" />
      <path d="M122 594H138V617C154 640 152 704 139 724H121C108.0 704 106 640 122 617Z" fill="#7C3F28" />
      <text x="48" y="786" fontSize="16">Tall jug</text>
      <text x="48" y="808" fontSize="13">Enquire for price</text>
      <rect x="228" y="548" width="164" height="200" fill="#E6D5BE" />
      <path d="M292 660H328V672C365 682 360 714 330 724H290C260.0 714 255 682 292 672Z" fill="#5E7469" />
      <text x="228" y="786" fontSize="16">Serving bowl</text>
      <text x="228" y="808" fontSize="13">Enquire for price</text>
      <rect x="408" y="548" width="164" height="200" fill="#E6D5BE" />
      <rect x="466" y="682" width="22" height="26" rx="9" fill="none" stroke="#F1E6D6" strokeWidth="6" />
      <rect x="432" y="670" width="46" height="54" fill="#F1E6D6" />
      <rect x="530" y="682" width="22" height="26" rx="9" fill="none" stroke="#7C3F28" strokeWidth="6" />
      <rect x="496" y="670" width="46" height="54" fill="#7C3F28" />
      <text x="408" y="786" fontSize="16">Set of mugs</text>
      <text x="408" y="808" fontSize="13">Enquire for price</text>
      <rect x="588" y="548" width="164" height="200" fill="#E6D5BE" />
      <path d="M661 620H679V639C699 656 696 708 680 724H660C644.0 708 641 656 661 639Z" fill="#384B5A" />
      <text x="588" y="786" fontSize="16">Bud vase</text>
      <text x="588" y="808" fontSize="13">Enquire for price</text></g>
      <rect y="880" width="800" height="120" fill="#4A2F22" />
      <g fontFamily="Georgia, serif" fill="#F8F4ED">
      <text x="48" y="908" fontSize="15">Fernhill Pottery</text>
      <text x="48" y="950" fontSize="11" fill="#A98A76">Delivery and returns</text>
      <text x="640" y="908" fontSize="13">Instagram</text></g>
      <path fillRule="evenodd" d={`M0 0H800V1000H0ZM${x} ${y}V${y + h}H${x + w}V${y}Z`} fill="#0F172A" fillOpacity="0.46" />
      <path
        d={`M${left} ${upper + CORNER}V${upper}H${left + CORNER}M${right - CORNER} ${upper}H${right}V${upper + CORNER}M${right} ${lower - CORNER}V${lower}H${right - CORNER}M${left + CORNER} ${lower}H${left}V${lower - CORNER}`}
        fill="none"
        stroke="#2DD4BF"
        strokeWidth="6"
      />
    </svg>
  );
}
