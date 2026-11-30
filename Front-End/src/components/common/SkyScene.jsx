import './SkyScene.css';

// Cảnh trời + dây phơi + dãy nhà (theo bản thiết kế "Đăng ký" của Thanh). Dùng ở nền 2 trang đăng nhập
// và dải đầu trang chủ khách (TrangChu), nên các mảnh được export riêng.
// Vẽ bằng SVG nên không cần ảnh. Gồm 3 lớp để co giãn được cả điện thoại lẫn máy tính:
//  1. Dây phơi (kèm mặt trời, mây, 2 cột) ở giữa trên cùng
//  2. Dãy nhà lặp lại theo chiều ngang ở đáy màn hình
//  3. Tiệm "GIẶT SẤY KKKT" đặt một lần ở góc phải dưới
//  (+ tên 4 thành viên làm mây chữ mờ trên trời)
const PEG = 'oklch(52% 0.07 70)';       // kẹp phơi
const LIGHT = 'oklch(90% 0.13 255)';    // xanh nhạt (khăn, đèn cửa sổ)
const WHITE = 'oklch(97% 0.008 250)';
const SHADE = 'oklch(0% 0 0 / 0.16)';

const Pegs = ({ a, b }) => <><rect x={a} y="-10" width="8" height="20" rx="3" fill={PEG} /><rect x={b} y="-10" width="8" height="20" rx="3" fill={PEG} /></>;
const Towel = ({ color, stripe }) => (
  <>
    <rect x="-48" y="0" width="96" height="150" rx="4" fill={color} />
    <rect x="-48" y="112" width="96" height="9" fill={stripe} /><rect x="-48" y="127" width="96" height="4" fill={stripe} />
    <path d="M-44 150 v6 M-36 150 v6 M-28 150 v6 M-20 150 v6 M-12 150 v6 M-4 150 v6 M4 150 v6 M12 150 v6 M20 150 v6 M28 150 v6 M36 150 v6 M44 150 v6" stroke={color} strokeWidth="2" />
    <Pegs a={-38} b={30} />
  </>
);
const Tee = ({ color }) => (
  <>
    <path d="M-45 0 L-20 -2 Q0 14 20 -2 L45 0 L68 34 L46 46 L40 34 L40 140 L-40 140 L-40 34 L-46 46 L-68 34 Z" fill={color} />
    <path d="M-20 -2 Q0 14 20 -2" fill="none" stroke={SHADE} strokeWidth="3" />
    <path d="M40 34 L40 140 L28 140 L28 40 Z" fill="oklch(0% 0 0 / 0.07)" />
    <Pegs a={-34} b={26} />
  </>
);

// Lớp 1: dây phơi giữa 2 cột (cột kéo dài xuống đáy)
export function Clothesline() {
  return (
    <svg className="sc-line" viewBox="0 20 390 824" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <circle cx="319" cy="59" r="30" fill="oklch(95% 0.1 255)" />
      <g fill="oklch(98% 0.008 250 / 0.85)"><ellipse cx="66" cy="109" rx="37" ry="9" /><ellipse cx="81" cy="92" rx="23" ry="10" /><ellipse cx="249" cy="75" rx="46" ry="8" /></g>
      <rect x="10" y="98" width="5" height="746" rx="3" fill="oklch(24% 0.04 255)" />
      <rect x="376" y="98" width="5" height="746" rx="3" fill="oklch(24% 0.04 255)" />
      <path d="M12 104 Q195 148 378 104" fill="none" stroke="oklch(30% 0.04 255)" strokeWidth="1.5" />
      {/* Áo sơ mi trắng */}
      <g transform="translate(41.3 110.5) rotate(-2) scale(0.42)">
        <path d="M-46 0 L-18 -2 L0 12 L18 -2 L46 0 L72 96 L54 102 L42 44 L42 150 L-42 150 L-42 44 L-54 102 L-72 96 Z" fill={WHITE} />
        <path d="M-18 -2 L-6 20 L0 12 L6 20 L18 -2" fill="none" stroke={SHADE} strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 14 V150" stroke={SHADE} strokeWidth="2" />
        {[40, 70, 100, 130].map(y => <circle key={y} cx="5" cy={y} r="2.6" fill={SHADE} />)}
        <Pegs a={-36} b={28} />
      </g>
      <g transform="translate(107.2 120.9) rotate(1) scale(0.42)"><Towel color={LIGHT} stripe="oklch(70% 0.12 80)" /></g>
      <g transform="translate(176.7 125.8) rotate(2) scale(0.42)"><Tee color="oklch(74% 0.12 45)" /></g>
      {/* Đôi tất */}
      <g transform="translate(242.6 124.5) rotate(3) scale(0.42)">
        <path d="M-34 0 H-16 V44 L-4 54 L-9 66 L-34 52 Z" fill={LIGHT} /><path d="M10 0 H28 V44 L40 54 L35 66 L10 52 Z" fill={LIGHT} />
        <rect x="-34" y="4" width="18" height="5" fill={SHADE} /><rect x="10" y="4" width="18" height="5" fill={SHADE} />
        <Pegs a={-29} b={15} />
      </g>
      <g transform="translate(304.8 118.1) rotate(-1) scale(0.42)"><Towel color="oklch(84% 0.08 255)" stripe="oklch(60% 0.12 255)" /></g>
      <g transform="translate(359.7 108.2) rotate(2) scale(0.42)"><Tee color="oklch(60% 0.12 255)" /></g>
    </svg>
  );
}

// Lớp 2: dãy nhà (3 lớp xa → gần + cửa sổ sáng đèn), một mẫu rộng 390 lặp lại ngang màn hình
const WINDOWS = [[30, 167], [40, 181], [50, 181], [60, 181], [50, 195], [40, 209], [50, 209], [107, 261], [107, 275], [97, 289], [138, 194], [138, 208], [128, 222], [148, 222],
  [180, 279], [200, 279], [210, 293], [210, 307], [259, 199], [239, 213], [249, 213], [239, 241], [259, 241], [281, 203], [291, 217], [291, 231], [301, 231], [321, 231],
  [291, 245], [311, 245], [321, 245], [355, 224], [385, 224], [345, 238], [365, 266], [375, 266], [385, 266]];
export function City() {
  return (
    <svg className="sc-city" aria-hidden="true">
      <defs>
        <pattern id="kkkt-city" width="390" height="558" patternUnits="userSpaceOnUse">
          <path d="M0 78 H34 V558 H0 Z M35 0 H74 V558 H35 Z M77 10 H138 V558 H77 Z M142 558 L142 58 L157 48 L173 58 L173 558 Z M176 558 L176 30 L202 20 L228 30 L228 558 Z M228 16 H263 V558 H228 Z M267 49 H299 V558 H267 Z M299 26 H343 V558 H299 Z M348 11 H390 V558 H348 Z" fill="oklch(68% 0.07 255)" />
          <path d="M0 242 H24 V558 H0 Z M25 153 H76 V558 H25 Z M82 247 H123 V558 H82 Z M123 166 H175 V558 H123 Z M175 251 H228 V558 H175 Z M234 185 H276 V558 H234 Z M276 189 H339 V558 H276 Z M340 210 H390 V558 H340 Z" fill="oklch(48% 0.065 255)" />
          {WINDOWS.map(([x, y]) => <rect key={x + '-' + y} x={x} y={y} width="4" height="5" rx="1.5" fill="oklch(90% 0.13 255 / 0.55)" />)}
          <path d="M0 380 H38 V558 H0 Z M40 397 H91 V558 H40 Z M95 387 H161 V558 H95 Z M167 351 H232 V558 H167 Z M237 395 H312 V558 H237 Z M313 351 H390 V558 H313 Z" fill="oklch(27% 0.042 255)" />
        </pattern>
      </defs>
      {/* Bắt đầu từ y=2: tránh vệt kẻ mảnh ở mép mẫu lặp khi trình duyệt khử răng cưa */}
      <rect y="2" width="100%" height="100%" fill="url(#kkkt-city)" />
    </svg>
  );
}

// Lớp 3: mặt tiền tiệm: biển tên, mái hiên sọc, cửa sổ có máy giặt, cửa ra vào
function Shop() {
  const stripes = Array.from({ length: 11 }, (_, i) => i);
  return (
    <svg className="sc-shop" viewBox="196 680 180 164" aria-hidden="true">
      <rect x="196" y="680" width="180" height="164" fill="oklch(31% 0.045 255)" />
      <rect x="208" y="687.2" width="156" height="26.4" rx="3.6" fill="oklch(22% 0.035 255)" />
      <text x="286" y="704.6" textAnchor="middle" fontFamily="Be Vietnam Pro, sans-serif" fontSize="12" fontWeight="700" letterSpacing="1.2" fill={LIGHT}>GIẶT SẤY KKKT</text>
      {stripes.map(i => <rect key={'r' + i} x={202 + i * 15.27} y="719.6" width="15.3" height="18" fill={i % 2 ? WHITE : LIGHT} />)}
      {stripes.map(i => <circle key={'c' + i} cx={209.6 + i * 15.28} cy="737.6" r="7.6" fill={i % 2 ? WHITE : LIGHT} />)}
      <rect x="211.6" y="754.4" width="72" height="51.6" rx="4" fill="oklch(90% 0.13 255 / 0.5)" />
      <circle cx="247.6" cy="780.2" r="14.4" fill="none" stroke="oklch(31% 0.045 255)" strokeWidth="3" />
      <rect x="310" y="754.4" width="42" height="89.6" rx="4" fill="oklch(22% 0.035 255)" />
    </svg>
  );
}

// Tên 4 thành viên nhóm làm thành mây chữ trắng mờ trên nền trời
const NAMES = ['Khánh', 'Khôi', 'Kha', 'Thanh'];
export const CloudNames = () => <div className="sc-names" aria-hidden="true">{NAMES.map(n => <span key={n}>{n}</span>)}</div>;

// Cảnh đầy đủ (nền trang đăng nhập)
export default function SkyScene() {
  return (
    <div className="sc" aria-hidden="true">
      <City />
      <Shop />
      <Clothesline />
      <CloudNames />
    </div>
  );
}
