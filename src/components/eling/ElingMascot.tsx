"use client";

/**
 * Badan Eling: 13 layer PNG dari piksel maskot asli kiriman pemilik
 * (badan dasar, lengan, tangan, kaki, sepatu, mata, alis).
 * Desain/warna/karakter tidak digambar ulang. Tiap layer diputar
 * dari pivot sendinya lewat eling.css (kelas eling-st-* pada wrap).
 *
 * Catatan batas aset (keputusan tim, bukan bug):
 * - Mulut menyatu dengan muzzle, jadi belum bisa bergerak sendiri.
 * - Hadap kiri adalah cermin layer (tanda hijau-oranye bertukar sisi).
 *   Pose hadap-kiri resmi dari desainer / rig Rive adalah tahap lanjut.
 */
export function ElingMascot({ assetBasePath = "/eling" }: { assetBasePath?: string }) {
  const part = (name: string) => `${assetBasePath}/parts/${name}.png`;
  // Layer dekoratif: nama aksesibel ada di tombol pembungkusnya.
  const img = (name: string, className: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- layer animasi, bukan foto konten
    <img className={className} src={part(name)} alt="" draggable={false} />
  );
  return (
    <span className="eling-body" aria-hidden="true">
      <span className="eling-stack">
        {img("base", "eling-part")}
        <span className="eling-part-wrap eling-leg-l-wrap">
          {img("leg-l", "eling-part")}
          <span className="eling-part-wrap eling-shoe-l-wrap">{img("shoe-l", "eling-part")}</span>
        </span>
        <span className="eling-part-wrap eling-leg-r-wrap">
          {img("leg-r", "eling-part")}
          <span className="eling-part-wrap eling-shoe-r-wrap">{img("shoe-r", "eling-part")}</span>
        </span>
        <span className="eling-part-wrap eling-arm-l-wrap">
          {img("arm-l", "eling-part")}
          <span className="eling-part-wrap eling-hand-l-wrap">{img("hand-l", "eling-part")}</span>
        </span>
        <span className="eling-part-wrap eling-arm-r-wrap">
          {img("arm-r", "eling-part")}
          <span className="eling-part-wrap eling-hand-r-wrap">{img("hand-r", "eling-part")}</span>
        </span>
        {img("eye-l", "eling-part eling-eye-l")}
        {img("eye-r", "eling-part eling-eye-r")}
        {img("brow-l", "eling-part eling-brow-l")}
        {img("brow-r", "eling-part eling-brow-r")}
      </span>
      <span className="eling-wave-arcs"><i /><i /><i /></span>
      <span className="eling-think-dots"><i /><i /><i /></span>
      <span className="eling-sparkles"><i>✦</i><i>✦</i></span>
      <span className="eling-zzz">z<b>Z</b></span>
    </span>
  );
}
