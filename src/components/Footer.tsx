import React, { useState } from "react";
import { Link } from "react-router-dom";
import { X, Facebook, Instagram, Youtube, MessageCircle } from "lucide-react";

interface FooterProps {
  settings?: Record<string, string>;
}

const TikTokIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.9 2.9 0 0 1-2.9-2.89 2.9 2.9 0 0 1 2.9-2.89c.28 0 .54.04.79.1V8.9a6.34 6.34 0 0 0-.79-.05A6.34 6.34 0 0 0 3 15.2a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V9.05a8.2 8.2 0 0 0 4.91 1.6V7.21a4.82 4.82 0 0 1-1-.52Z" />
  </svg>
);

const Footer: React.FC<FooterProps> = ({ settings }) => {
  const [legalModal, setLegalModal] = useState<{ title: string, content: string } | null>(null);

  const siteName = settings?.site_name || "SoulThread";
  const siteTagline = settings?.site_tagline || "Wear Your Soul";
  const siteLogo = settings?.site_logo || settings?.logo || "https://storage.googleapis.com/file-extract.appspot.com/ais-dev-cvtpserm26cqodubtwonf6-73278674999.asia-southeast1.run.app/input_file_0.png";
  const footerAbout = settings?.footer_about || "Wear Your Soul. Crafting the future of premium streetwear with a touch of elegance and quality.";

  const facebookLink = settings?.facebook_link || "https://facebook.com";
  const instagramLink = settings?.instagram_link || "https://instagram.com";
  const tiktokLink = settings?.tiktok_link || "https://tiktok.com";
  const youtubeLink = settings?.youtube_link;
  const whatsappNumber = settings?.whatsapp_number;
  
  const facebookLogo = settings?.facebook_logo;
  const instagramLogo = settings?.instagram_logo;
  const tiktokLogo = settings?.tiktok_logo;

  const customerCareItems = settings?.customer_care ? settings.customer_care.split('\n').filter(s => s.trim()) : ["Size Guide", "Shipping Info", "Returns & Refunds", "Contact Support"];
  const contactUsItems = settings?.contact_us ? settings.contact_us.split('\n').filter(s => s.trim()) : ["support@soulthread.com", "+880 1234 567890"];

  const getCustomerCareContent = (title: string) => {
    const t = title.toLowerCase();
    if (t.includes('size')) return settings?.size_guide || "Size Guide content goes here.";
    if (t.includes('shipping')) return settings?.shipping_info || "Shipping Info content goes here.";
    if (t.includes('return')) return settings?.returns_refunds || "Returns & Refunds content goes here.";
    if (t.includes('support') || t.includes('contact')) return settings?.contact_support || "Contact Support content goes here.";
    return "Content coming soon...";
  };

  const copyrightText = settings?.copyright_text || `© ${new Date().getFullYear()} ${siteName.toUpperCase()} APPAREL. ALL RIGHTS RESERVED.`;

  return (
    <footer className="bg-white border-t border-slate-100 pt-32 pb-32 lg:pb-16 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-16 mb-24">
          <div className="lg:col-span-1">
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-black flex items-center justify-center border-2 border-gold shadow-lg shadow-gold/10 flex-shrink-0">
                <img 
                  src={siteLogo} 
                  alt={`${siteName} Logo`} 
                  className="w-full h-full object-contain p-1"
                  onError={(e) => {
                    e.currentTarget.src = "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=100&q=80";
                  }}
                />
              </div>
              <div className="flex flex-col">
                <h2 className="text-2xl font-black tracking-tighter italic leading-none">{siteName}</h2>
                <span className="text-[7px] font-black uppercase tracking-[0.4em] text-gold mt-1">{siteTagline}</span>
              </div>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-8">
              {footerAbout}
            </p>
            <div className="flex flex-wrap gap-3">
              {facebookLink && (
                <a 
                  href={facebookLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Facebook"
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black cursor-pointer hover:bg-black hover:text-white transition-all overflow-hidden"
                >
                  {facebookLogo ? <img src={facebookLogo} alt="Facebook" className="w-full h-full object-cover" /> : <Facebook className="w-5 h-5" />}
                </a>
              )}
              {instagramLink && (
                <a 
                  href={instagramLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Instagram"
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black cursor-pointer hover:bg-black hover:text-white transition-all overflow-hidden"
                >
                  {instagramLogo ? <img src={instagramLogo} alt="Instagram" className="w-full h-full object-cover" /> : <Instagram className="w-5 h-5" />}
                </a>
              )}
              {tiktokLink && (
                <a 
                  href={tiktokLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="TikTok"
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black cursor-pointer hover:bg-black hover:text-white transition-all overflow-hidden"
                >
                  {tiktokLogo ? <img src={tiktokLogo} alt="TikTok" className="w-full h-full object-cover" /> : <TikTokIcon className="w-4 h-4" />}
                </a>
              )}
              {youtubeLink && (
                <a 
                  href={youtubeLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="YouTube"
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black cursor-pointer hover:bg-black hover:text-white transition-all overflow-hidden"
                >
                  <Youtube className="w-5 h-5" />
                </a>
              )}
              {whatsappNumber && (
                <a 
                  href={whatsappNumber.startsWith('http') ? whatsappNumber : `https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}`} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="WhatsApp"
                  className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-[10px] font-black cursor-pointer hover:bg-black hover:text-white transition-all overflow-hidden"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-600" />
                </a>
              )}
            </div>
          </div>
          <div>
            <h4 className="font-black uppercase text-[10px] tracking-[0.3em] mb-8 text-slate-400">Collections</h4>
            <ul className="space-y-5 text-sm font-bold text-slate-600">
              <li><a href="#" className="hover:text-black transition-colors">Oversized Drop</a></li>
              <li><a href="#" className="hover:text-black transition-colors">Essential Basics</a></li>
              <li><a href="#" className="hover:text-black transition-colors">Graphic Series</a></li>
              <li><a href="#" className="hover:text-black transition-colors">Polo Collection</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-black uppercase text-[10px] tracking-[0.3em] mb-8 text-slate-400">Customer Care</h4>
            <ul className="space-y-5 text-sm font-bold text-slate-600">
              {customerCareItems.map((item, i) => (
                <li key={i}>
                  <button 
                    onClick={() => setLegalModal({ title: item, content: getCustomerCareContent(item) })}
                    className="hover:text-black transition-colors text-left"
                  >
                    {item}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-black uppercase text-[10px] tracking-[0.3em] mb-8 text-slate-400">Contact Us</h4>
            <div className="space-y-4">
              {contactUsItems.map((item, i) => (
                <p key={i} className="text-sm text-slate-600 leading-relaxed">{item}</p>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-col md:flex-row justify-between items-center pt-16 border-t border-slate-100 gap-8">
          <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.4em]">
            {copyrightText}
          </p>
          <div className="flex gap-10 text-[9px] text-slate-400 font-black uppercase tracking-[0.2em]">
            <button 
              onClick={() => setLegalModal({ title: "Privacy Policy", content: settings?.privacy_policy || "Privacy Policy content goes here." })}
              className="hover:text-black transition-colors uppercase"
            >
              Privacy Policy
            </button>
            <button 
              onClick={() => setLegalModal({ title: "Terms of Service", content: settings?.terms_of_service || "Terms of Service content goes here." })}
              className="hover:text-black transition-colors uppercase"
            >
              Terms of Service
            </button>
            <Link 
              to="/admin" 
              className="hover:text-gold transition-colors flex items-center gap-1"
              aria-label="Backend Administration"
            >
              Accessibility / Backend
            </Link>
          </div>
        </div>
      </div>

      {/* Legal Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] p-10 relative max-h-[80vh] overflow-y-auto">
            <button 
              onClick={() => setLegalModal(null)}
              className="absolute top-8 right-8 p-2 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-3xl font-black uppercase tracking-tighter italic mb-8">{legalModal.title}</h2>
            <div className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap font-bold">
              {legalModal.content}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
