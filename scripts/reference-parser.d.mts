export interface PublicProduct {
  id: string | number;
  title: string;
  localTitle?: string;
  slug: string;
  regional?: boolean;
  banners: { url: string; type?: string }[];
  toys: { url: string; name?: string }[];
  details: (string | { url: string; name?: string })[];
}
export function publicProducts(html: string): PublicProduct[];
