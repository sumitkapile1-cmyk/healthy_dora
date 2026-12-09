import { siteConfig } from '../config';

export default function AnnouncementBar() {
  if (!siteConfig.announcement) return null;
  return (
    <div className="bg-gold px-4 py-1.5 text-center text-xs font-medium text-forest">{siteConfig.announcement}</div>
  );
}