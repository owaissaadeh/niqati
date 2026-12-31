import { brand } from "@/lib/brand";
/** الشعار: الكيس والاسم. بنحط جوّا الرابط. */
export const Brand = () => <><img src="/brand/sack-s.webp" width={180} height={208} alt="" /><span>{brand.name}<small dir="ltr">{brand.nameEn}</small></span></>;
