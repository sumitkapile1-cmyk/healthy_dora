// ऑफर पट्टीचा मजकूर आणि ठिकाण इथून बदला. मजकूर रिकामा ('') ठेवला तर पट्टी दिसणार नाही.
export const siteConfig = {
  brand: 'DORA Naturals',
  parent: 'DORA Industries',
  announcement: 'Welcome to DORA Naturals: natural dehydrated fruits & powders from Pune.',
  location: 'Pune, Wagholi',
  // Footer चे social links. सध्या तात्पुरते आहेत: इथे DORA चे खरे links टाका.
  // एखादा link रिकामा ('') ठेवला तर तो icon footer मध्ये दिसणार नाही.
  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
    whatsapp: 'https://wa.me/',
    youtube: 'https://youtube.com/',
  } as Record<string, string>,
};