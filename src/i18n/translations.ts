import type { LocaleCode, LocalizedText } from '../types/hotel.ts';

export const LOCALE_OPTIONS: Array<{ code: LocaleCode; label: string; native: string; dir: 'rtl' | 'ltr' }> = [
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'fr', label: 'French', native: 'Français', dir: 'ltr' },
  { code: 'de', label: 'German', native: 'Deutsch', dir: 'ltr' },
  { code: 'it', label: 'Italian', native: 'Italiano', dir: 'ltr' },
  { code: 'es', label: 'Spanish', native: 'Español', dir: 'ltr' },
  { code: 'el', label: 'Greek', native: 'Ελληνικά', dir: 'ltr' },
];

export function pickLocalized(text: LocalizedText | undefined, locale: LocaleCode): string {
  if (!text) return '';
  return text[locale] || text.en || text.ar || '';
}

export interface UiDictionary {
  nav: {
    rooms: string;
    dining: string;
    explore: string;
    help: string;
    policies: string;
    location: string;
    facilities: string;
    reviews: string;
    contact: string;
    bookNow: string;
    home: string;
  };
  portals: {
    publicWeb: string;
    guestPortal: string;
    adminDashboard: string;
    signIn: string;
    signOut: string;
    darkMode: string;
    lightMode: string;
  };
  hero: {
    kicker: string;
    headline: string;
    subheadline: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    checkAvailability: string;
    checkInOutNote: string;
  };
  sections: {
    whyTitle: string;
    whyItems: Array<{ title: string; desc: string }>;
    roomsTitle: string;
    roomsSubtitle: string;
    filterAll: string;
    filterSingle: string;
    filterDouble: string;
    filterFamily: string;
    filterBalcony: string;
    sortRecommended: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortSizeDesc: string;
    compareRooms: string;
    compareSelected: string;
    perNight: string;
    availableLeft: string;
    soldOut: string;
    viewDetails: string;
    selectRoom: string;
    facilitiesTitle: string;
    galleryTitle: string;
    locationTitle: string;
    reviewsTitle: string;
    contactTitle: string;
    contactSubtitle: string;
  };
  booking: {
    title: string;
    nights: string;
    subtotal: string;
    discount: string;
    airportTransfer: string;
    arrivalTime: string;
    flightNumber: string;
    total: string;
    promoPlaceholder: string;
    applyPromo: string;
    guestName: string;
    guestEmail: string;
    guestPhone: string;
    specialRequests: string;
    paymentMethod: string;
    confirmBooking: string;
    signInToBook: string;
    confirmedTitle: string;
    bookingRef: string;
    manageInPortal: string;
  };
  pages: {
    helpTitle: string;
    helpSubtitle: string;
    faqSearchPlaceholder: string;
    lookupTitle: string;
    lookupSubtitle: string;
    lookupButton: string;
    diningTitle: string;
    diningSubtitle: string;
    experiencesTitle: string;
    exploreTitle: string;
    exploreSubtitle: string;
    policiesTitle: string;
    policiesSubtitle: string;
    requestWithBooking: string;
  };
  guest: {
    overview: string;
    myBookings: string;
    invoices: string;
    reviews: string;
    profile: string;
    noBookings: string;
    cancelBooking: string;
    modifyBooking: string;
    saveRequests: string;
    writeReview: string;
    submitReview: string;
    saveProfile: string;
    deleteAccount: string;
    deleteConfirm: string;
  };
  admin: {
    overview: string;
    bookings: string;
    roomsPricing: string;
    inquiries: string;
    reviews: string;
    cms: string;
    users: string;
    auditLog: string;
    settings: string;
    occupancy: string;
    totalRevenue: string;
    adr: string;
    revPar: string;
    activeBookings: string;
    pendingReviews: string;
    openInquiries: string;
    exportCsv: string;
  };
  common: {
    loading: string;
    close: string;
    save: string;
    cancel: string;
    send: string;
    guestsUnit: string;
    sqm: string;
    privacyTitle: string;
    backToRooms: string;
    backHome: string;
  };
  pwa: {
    installApp: string;
    installIos: string;
    iosTitle: string;
    iosStep1: string;
    iosStep2: string;
    offlineBanner: string;
  };
  cookies: {
    title: string;
    summary: string;
    acceptAll: string;
    essentialOnly: string;
    customize: string;
    drawerTitle: string;
    savePreferences: string;
    manageLink: string;
    alwaysActive: string;
    categories: {
      essentialTitle: string;
      essentialDesc: string;
      preferencesTitle: string;
      preferencesDesc: string;
      mapsTitle: string;
      mapsDesc: string;
      analyticsTitle: string;
      analyticsDesc: string;
    };
  };
  documents: {
    downloadPdf: string;
    printReceipt: string;
    printReport: string;
    exportExcel: string;
    exportFullWorkbook: string;
    exportPdfReport: string;
    exportCsv: string;
    reset: string;
    resetFilters: string;
    resetForm: string;
    folioTitle: string;
    issuedAt: string;
    statementPdf: string;
    statementExcel: string;
    exportFinancialCsv: string;
    viewType: string;
    amenitiesMatrix: string;
    compareLimitHint: string;
    clearCompare: string;
  };
}

const AR: UiDictionary = {
  nav: {
    rooms: 'الإقامة',
    dining: 'المطعم والتجارب',
    explore: 'دليل القاهرة',
    help: 'المساعدة والأسئلة',
    policies: 'السياسات والخصوصية',
    location: 'الموقع',
    facilities: 'المرافق',
    reviews: 'المراجعات',
    contact: 'تواصل معنا',
    bookNow: 'احجز الآن',
    home: 'الرئيسية',
  },
  portals: {
    publicWeb: 'الموقع العام',
    guestPortal: 'بوابة الضيوف',
    adminDashboard: 'لوحة التحكم',
    signIn: 'تسجيل الدخول بـ Google',
    signOut: 'تسجيل الخروج',
    darkMode: 'الوضع الداكن',
    lightMode: 'الوضع الفاتح',
  },
  hero: {
    kicker: 'وسط البلد، القاهرة · ٥ دقائق سيراً إلى المتحف المصري وميدان التحرير',
    headline: 'إقامة بوتيك هادئة في قلب القاهرة التاريخية',
    subheadline:
      'أجنحة وغرف مُجددة بعناية بأسقف عالية، عزل صوتي كامل، وإفطار مصري طازج على التراس المطل على وسط البلد.',
    checkIn: 'تاريخ الوصول',
    checkOut: 'تاريخ المغادرة',
    guests: 'الضيوف',
    checkAvailability: 'عرض الغرف المتاحة',
    checkInOutNote: 'تسجيل الوصول ١٥:٠٠ · المغادرة ١١:٠٠ · استقبال ٢٤ ساعة',
  },
  sections: {
    whyTitle: 'لماذا تحجز إقامتك معنا مباشرة',
    whyItems: [
      {
        title: '٠١. موقع لا يُضاهى في وسط البلد',
        desc: 'على بُعد خطوات من ميدان التحرير والمتحف المصري وسهولة الوصول للأزهر وبرج القاهرة.',
      },
      {
        title: '٠٢. هدوء تام وسط المدينة',
        desc: 'نوافذ مزدوجة عازلة للصوت، خزنة أمانات في كل وحدة، وألياف ضوئية مجانية.',
      },
      {
        title: '٠٣. ضيافة ومواصلات على مدار الساعة',
        desc: 'مكتب استقبال ٢٤ ساعة، خدمة توصيل من/إلى مطار القاهرة، وتراس صباحي.',
      },
    ],
    roomsTitle: 'الغرف والأجنحة',
    roomsSubtitle:
      'ثماني فئات مصممة للمسافر الفردي، الثنائي، والعائلات مع شرفات خاصة أو إطلالات على المدينة.',
    filterAll: 'الكل',
    filterSingle: 'فردي',
    filterDouble: 'مزدوج / توأم',
    filterFamily: 'عائلي (٣-٤)',
    filterBalcony: 'بشرفة خاصة',
    sortRecommended: 'الموصى به',
    sortPriceAsc: 'السعر: الأقل أولاً',
    sortPriceDesc: 'السعر: الأعلى أولاً',
    sortSizeDesc: 'المساحة: الأكبر أولاً',
    compareRooms: 'مقارنة الغرف',
    compareSelected: 'مقارنة المحدد',
    perNight: 'لليلة',
    availableLeft: 'وحدات متاحة',
    soldOut: 'محجوز بالكامل',
    viewDetails: 'التفاصيل والحجز',
    selectRoom: 'اختيار الغرفة',
    facilitiesTitle: 'المرافق والخدمات',
    galleryTitle: 'معرض الصور',
    locationTitle: 'الموقع والمعالم القريبة',
    reviewsTitle: 'آراء الضيوف الموثقة',
    contactTitle: 'تواصل معنا أو اطلب حجزاً خاصاً',
    contactSubtitle: 'للمجموعات، الإقامات الطويلة، أو ترتيب نقل خاص من مطار القاهرة الدولي.',
  },
  booking: {
    title: 'إتمام الحجز المباشر',
    nights: 'ليالٍ',
    subtotal: 'إجمالي الغرفة',
    discount: 'الخصم',
    airportTransfer: 'توصيل خاص من مطار القاهرة الدولي',
    arrivalTime: 'وقت الوصول المتوقع',
    flightNumber: 'رقم الرحلة (اختياري)',
    total: 'الإجمالي المستحق',
    promoPlaceholder: 'رمز الخصم (مثال: CAIRO15)',
    applyPromo: 'تطبيق',
    guestName: 'الاسم الكامل للضيف',
    guestEmail: 'البريد الإلكتروني',
    guestPhone: 'رقم الهاتف / واتساب',
    specialRequests: 'طلبات خاصة (توصيل المطار، طابق مرتفع...)',
    paymentMethod: 'طريقة الدفع الإلكتروني',
    confirmBooking: 'تأكيد الحجز والدفع',
    signInToBook: 'سجّل الدخول بحساب Google لإتمام الحجز',
    confirmedTitle: 'تم تأكيد حجزك بنجاح',
    bookingRef: 'مرجع الحجز',
    manageInPortal: 'إدارة الحجز في بوابة الضيوف',
  },
  pages: {
    helpTitle: 'مركز المساعدة والأسئلة الشائعة',
    helpSubtitle: 'إجابات فورية حول الوصول، المطار، السياسات، والتحقق الفوري من حالة حجزك.',
    faqSearchPlaceholder: 'ابحث في الأسئلة الشائعة (مطار، إلغاء، واي فاي، إفطار...)',
    lookupTitle: 'التحقق السريع من حالة الحجز',
    lookupSubtitle: 'أدخل مرجع الحجز والبريد الإلكتروني للاطلاع الفوري على تفاصيل الإقامة.',
    lookupButton: 'عرض حالة الحجز',
    diningTitle: 'تراس الإفطار والمطعم وتجارب القاهرة',
    diningSubtitle: 'نكهات مصرية أصيلة على تراس وسط البلد مع جولات خاصة ومواصلات مخصصة.',
    experiencesTitle: 'التجارب والرحلات المختارة في القاهرة',
    exploreTitle: 'دليل وسط البلد والمواصلات',
    exploreSubtitle: 'مسافات المشي الفعلية إلى المتاحف ومحطات المترو وإرشادات الوصول من مطار القاهرة.',
    policiesTitle: 'سياسات الفندق، الإلغاء وحماية الخصوصية',
    policiesSubtitle: 'شفافية كاملة في شروط الإقامة، أوقات الوصول، حماية البيانات، وإجراءات الأمان.',
    requestWithBooking: 'أضف إلى طلبي واحجز الآن',
  },
  guest: {
    overview: 'ملخص الإقامة',
    myBookings: 'حجوزاتي',
    invoices: 'الفواتير والمدفوعات',
    reviews: 'تقييماتي',
    profile: 'الملف والخصوصية',
    noBookings: 'لا توجد حجوزات مسجلة حتى الآن. استكشف غرفنا وابدأ حجزك الأول.',
    cancelBooking: 'إلغاء الحجز',
    modifyBooking: 'تعديل التواريخ والتفاصيل',
    saveRequests: 'تحديث الطلبات الخاصة',
    writeReview: 'شارك تقييم إقامتك',
    submitReview: 'إرسال التقييم للمراجعة',
    saveProfile: 'حفظ البيانات',
    deleteAccount: 'حذف حسابي وبياناتي نهائياً',
    deleteConfirm: 'هل أنت متأكد؟ سيتم حذف حسابك وجميع بياناتك وفق سياسة الخصوصية.',
  },
  admin: {
    overview: 'لوحة المعلومات',
    bookings: 'الحجوزات والمكتب الأمامي',
    roomsPricing: 'الغرف والأسعار والكوبونات',
    inquiries: 'رسائل الكونسيرج',
    reviews: 'مراجعة التقييمات',
    cms: 'إدارة المحتوى (CMS)',
    users: 'المستخدمون والصلاحيات',
    auditLog: 'سجل العمليات',
    settings: 'إعدادات الفندق',
    occupancy: 'نسبة الإشغال اليوم',
    totalRevenue: 'إجمالي الإيرادات',
    adr: 'متوسط سعر الليلة (ADR)',
    revPar: 'عائد الغرفة المتاحة (RevPAR)',
    activeBookings: 'الحجوزات المؤكدة',
    pendingReviews: 'تقييمات بانتظار الموافقة',
    openInquiries: 'استفسارات مفتوحة',
    exportCsv: 'تصدير CSV',
  },
  common: {
    loading: 'جاري التحميل...',
    close: 'إغلاق',
    save: 'حفظ',
    cancel: 'إلغاء',
    send: 'إرسال الطلب',
    guestsUnit: 'ضيوف',
    sqm: 'م²',
    privacyTitle: 'سياسة الخصوصية وحماية البيانات',
    backToRooms: 'العودة إلى الغرف',
    backHome: 'العودة للرئيسية',
  },
  pwa: {
    installApp: 'تثبيت التطبيق',
    installIos: 'تثبيت على iOS',
    iosTitle: 'تثبيت التطبيق على iPhone / iPad',
    iosStep1: '١. اضغط على زر المشاركة (Share) في شريط متصفح Safari.',
    iosStep2: '٢. مرّر للأسفل واضغط على "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).',
    offlineBanner: 'وضع عدم الاتصال — يتم عرض البيانات المخزنة مؤقتاً',
  },
  cookies: {
    title: 'تفضيلات الخصوصية وملفات الارتباط',
    summary:
      'نستخدم ملفات تعريف الارتباط الأساسية لتأمين حجزك وتذكر لغتك ومظهرك المفضل، مع خيارات مخصصة لتحسين تجربة خرائط القاهرة والعروض.',
    acceptAll: 'قبول الكل',
    essentialOnly: 'الأساسية فقط',
    customize: 'تخصيص التفضيلات',
    drawerTitle: 'تخصيص ملفات الارتباط',
    savePreferences: 'حفظ التفضيلات',
    manageLink: 'إعدادات ملفات الارتباط',
    alwaysActive: 'مفعّل دائماً',
    categories: {
      essentialTitle: 'الأساسية والأمان',
      essentialDesc: 'ضرورية لجلسة تسجيل الدخول، حماية CSRF، وإتمام الحجوزات الفندقية.',
      preferencesTitle: 'تفضيلات اللغة والمظهر',
      preferencesDesc: 'تحفظ لغتك المختارة واتجاه العرض (RTL/LTR) والوضع الداكن أو الفاتح.',
      mapsTitle: 'الخرائط التفاعلية والمسارات',
      mapsDesc: 'تدعم خرائط جوجل التفاعلية لوسط القاهرة واكتشاف المعالم القريبة.',
      analyticsTitle: 'تحليلات الإقامة والعروض',
      analyticsDesc: 'تساعدنا في تحسين توفر الغرف والعروض الموسمية دون تتبع هويتك الشخصية.',
    },
  },
  documents: {
    downloadPdf: 'تحميل PDF',
    printReceipt: 'طباعة الإيصال',
    printReport: 'طباعة التقرير',
    exportExcel: 'تصدير Excel',
    exportFullWorkbook: 'تصدير مصنف العمليات (Excel)',
    exportPdfReport: 'تقرير العمليات (PDF)',
    exportCsv: 'تصدير CSV',
    reset: 'إعادة ضبط',
    resetFilters: 'إعادة ضبط الفلاتر',
    resetForm: 'تفريغ النموذج',
    folioTitle: 'فاتورة وإيصال إقامة فندقية',
    issuedAt: 'تاريخ الإصدار',
    statementPdf: 'كشف حساب PDF',
    statementExcel: 'تصدير Excel',
    exportFinancialCsv: 'الملخص المالي CSV',
    viewType: 'الإطلالة',
    amenitiesMatrix: 'مقارنة المرافق والتجهيزات',
    compareLimitHint: 'اختر ٢ إلى ٣ غرف للمقارنة جنباً إلى جنب',
    clearCompare: 'مسح المقارنة',
  },
};

const EN: UiDictionary = {
  nav: {
    rooms: 'Accommodations',
    dining: 'Dining',
    explore: 'Cairo Guide',
    help: 'Help & FAQ',
    policies: 'Policies & Privacy',
    location: 'Location',
    facilities: 'Facilities',
    reviews: 'Reviews',
    contact: 'Contact',
    bookNow: 'Book Now',
    home: 'Home',
  },
  portals: {
    publicWeb: 'Public Website',
    guestPortal: 'Guest Portal',
    adminDashboard: 'Admin Dashboard',
    signIn: 'Sign in with Google',
    signOut: 'Sign Out',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
  },
  hero: {
    kicker: 'Downtown Cairo · 5-Min Walk to Egyptian Museum & Tahrir Square',
    headline: 'Quiet boutique hospitality in historic Downtown Cairo',
    subheadline:
      'Thoughtfully restored suites with high Belle Époque ceilings, acoustic glazing, and artisanal breakfast served on our rooftop terrace.',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    guests: 'Guests',
    checkAvailability: 'Check Availability',
    checkInOutNote: 'Check-in 15:00 · Check-out 11:00 · 24-Hour Front Desk',
  },
  sections: {
    whyTitle: 'Why reserve directly with Midtown Suites',
    whyItems: [
      {
        title: '01. Unmatched Downtown Address',
        desc: 'Walk to Tahrir Square and the Egyptian Museum in minutes, with rapid links to Al-Azhar and Cairo Tower.',
      },
      {
        title: '02. Soundproof Urban Sanctuary',
        desc: 'Double-glazed heritage windows, dedicated in-room safes, and high-speed fiber Wi-Fi in every unit.',
      },
      {
        title: '03. Round-the-Clock Care',
        desc: '24-hour concierge desk, private Cairo Airport transfers, luggage storage, and terrace dining.',
      },
    ],
    roomsTitle: 'Rooms & Suites',
    roomsSubtitle: 'Eight distinct room categories tailored for solo explorers, couples, and families.',
    filterAll: 'All',
    filterSingle: 'Single',
    filterDouble: 'Double / Twin',
    filterFamily: 'Family (3–4)',
    filterBalcony: 'With Balcony',
    sortRecommended: 'Recommended',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortSizeDesc: 'Largest Area (m²)',
    compareRooms: 'Compare Rooms',
    compareSelected: 'Compare',
    perNight: 'per night',
    availableLeft: 'units left',
    soldOut: 'Sold Out',
    viewDetails: 'View Details',
    selectRoom: 'Select Room',
    facilitiesTitle: 'Facilities & Services',
    galleryTitle: 'Property Gallery',
    locationTitle: 'Location & Nearby Landmarks',
    reviewsTitle: 'Verified Guest Reviews',
    contactTitle: 'Concierge & Special Requests',
    contactSubtitle: 'Reach our team for group stays, long-stay rates, or private Cairo Airport pickups.',
  },
  booking: {
    title: 'Direct Reservation Checkout',
    nights: 'nights',
    subtotal: 'Room Subtotal',
    discount: 'Promo Discount',
    airportTransfer: 'Private Cairo Airport (CAI) Sedan Pickup',
    arrivalTime: 'Estimated Arrival Time',
    flightNumber: 'Flight Number (Optional)',
    total: 'Total Due',
    promoPlaceholder: 'Promo code (e.g. CAIRO15)',
    applyPromo: 'Apply',
    guestName: 'Full Guest Name',
    guestEmail: 'Email Address',
    guestPhone: 'Phone / WhatsApp',
    specialRequests: 'Special Requests (Airport pickup, high floor...)',
    paymentMethod: 'Payment Gateway',
    confirmBooking: 'Confirm & Pay Now',
    signInToBook: 'Sign in with Google to Complete Booking',
    confirmedTitle: 'Reservation Confirmed',
    bookingRef: 'Booking Reference',
    manageInPortal: 'Manage in Guest Portal',
  },
  pages: {
    helpTitle: 'Help Center & Frequently Asked Questions',
    helpSubtitle: 'Answers on airport transfers, check-in protocol, local regulations, and instant booking status.',
    faqSearchPlaceholder: 'Search help topics (airport, cancellation, Wi-Fi, breakfast...)',
    lookupTitle: 'Instant Reservation Lookup',
    lookupSubtitle: 'Verify your booking status, room assignment, and stay dates without signing in.',
    lookupButton: 'Lookup Reservation',
    diningTitle: 'Rooftop Terrace Dining & Curated Cairo Experiences',
    diningSubtitle: 'Seasonal Egyptian breakfast, evening mezze, and private museum or Giza excursions.',
    experiencesTitle: 'Curated Experiences & Private Transfers',
    exploreTitle: 'Downtown Cairo & Transit Guide',
    exploreSubtitle: 'Walking distances to cultural landmarks, Metro stations, and Cairo Airport arrival tips.',
    policiesTitle: 'House Policies, Cancellation & GDPR Privacy',
    policiesSubtitle: 'Clear rules on flexible cancellations, check-in identification, safety, and data control.',
    requestWithBooking: 'Include & Book Stay',
  },
  guest: {
    overview: 'Stay Overview',
    myBookings: 'My Bookings',
    invoices: 'Invoices & Payments',
    reviews: 'My Reviews',
    profile: 'Profile & Privacy',
    noBookings: 'You have no bookings yet. Browse our accommodations to reserve your stay.',
    cancelBooking: 'Cancel Booking',
    modifyBooking: 'Modify Dates & Details',
    saveRequests: 'Update Special Requests',
    writeReview: 'Review Your Stay',
    submitReview: 'Submit Review',
    saveProfile: 'Save Profile',
    deleteAccount: 'Delete My Account & Data',
    deleteConfirm: 'Are you sure? This permanently erases your account and data.',
  },
  admin: {
    overview: 'Overview',
    bookings: 'Front Desk & Bookings',
    roomsPricing: 'Rooms, Rates & Coupons',
    inquiries: 'Concierge Inbox',
    reviews: 'Reviews Moderation',
    cms: 'Multilingual CMS',
    users: 'Users & RBAC',
    auditLog: 'Audit Log',
    settings: 'Hotel Settings',
    occupancy: 'Occupancy Today',
    totalRevenue: 'Total Revenue',
    adr: 'Average Daily Rate',
    revPar: 'RevPAR',
    activeBookings: 'Confirmed Stays',
    pendingReviews: 'Pending Reviews',
    openInquiries: 'Open Inquiries',
    exportCsv: 'Export CSV',
  },
  common: {
    loading: 'Loading...',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    send: 'Send Inquiry',
    guestsUnit: 'guests',
    sqm: 'm²',
    privacyTitle: 'Privacy Policy & Data Protection',
    backToRooms: 'Back to Rooms',
    backHome: 'Back to Home',
  },
  pwa: {
    installApp: 'Install App',
    installIos: 'Install on iOS',
    iosTitle: 'Install on iPhone / iPad',
    iosStep1: '1. Tap the Share button in the Safari toolbar.',
    iosStep2: '2. Scroll down and tap Add to Home Screen.',
    offlineBanner: 'Offline Mode — Showing cached hotel catalog',
  },
  cookies: {
    title: 'Privacy & Cookie Preferences',
    summary:
      'We use essential cookies to secure your reservations and remember your language and theme, alongside optional preferences for Downtown Cairo maps and tailored offers.',
    acceptAll: 'Accept All',
    essentialOnly: 'Essential Only',
    customize: 'Customize',
    drawerTitle: 'Customize Cookie Preferences',
    savePreferences: 'Save Preferences',
    manageLink: 'Cookie Preferences',
    alwaysActive: 'Always Active',
    categories: {
      essentialTitle: 'Essential & Security',
      essentialDesc: 'Required for authentication sessions, reservation checkout, and security tokens.',
      preferencesTitle: 'Language & Theme Memory',
      preferencesDesc: 'Remembers your selected language, RTL/LTR layout, and light or dark mode.',
      mapsTitle: 'Interactive Cairo Maps',
      mapsDesc: 'Enables interactive Downtown Cairo landmark exploration and walking/driving routes.',
      analyticsTitle: 'Stay Insights & Offers',
      analyticsDesc: 'Helps refine seasonal room rates and concierge recommendations without personal tracking.',
    },
  },
  documents: {
    downloadPdf: 'Download PDF',
    printReceipt: 'Print Receipt',
    printReport: 'Print Report',
    exportExcel: 'Export Excel',
    exportFullWorkbook: 'Full Operations Workbook (.xlsx)',
    exportPdfReport: 'Operations Report (PDF)',
    exportCsv: 'Export CSV',
    reset: 'Reset',
    resetFilters: 'Reset Filters',
    resetForm: 'Reset Form',
    folioTitle: 'Hotel Folio & Receipt',
    issuedAt: 'Issued',
    statementPdf: 'Statement PDF',
    statementExcel: 'Export Excel',
    exportFinancialCsv: 'Financial Summary CSV',
    viewType: 'View',
    amenitiesMatrix: 'Amenities & In-Room Features',
    compareLimitHint: 'Select 2–3 rooms to compare side by side',
    clearCompare: 'Clear Selection',
  },
};

const FR: UiDictionary = {
  ...EN,
  nav: {
    ...EN.nav,
    rooms: 'Chambres',
    dining: 'Table & Terrasse',
    explore: 'Guide du Caire',
    help: 'Aide & FAQ',
    policies: 'Politiques',
    location: 'Emplacement',
    facilities: 'Services',
    reviews: 'Avis',
    contact: 'Contact',
    bookNow: 'Réserver',
    home: 'Accueil',
  },
  portals: {
    ...EN.portals,
    publicWeb: 'Site Public',
    guestPortal: 'Portail Client',
    adminDashboard: 'Administration',
    signIn: 'Connexion Google',
    signOut: 'Déconnexion',
    darkMode: 'Mode Sombre',
    lightMode: 'Mode Clair',
  },
  hero: {
    ...EN.hero,
    kicker: 'Centre-ville du Caire · À 5 min à pied du Musée Égyptien',
    headline: 'Hospitalité boutique au cœur du Caire historique',
    checkIn: 'Arrivée',
    checkOut: 'Départ',
    guests: 'Voyageurs',
    checkAvailability: 'Voir les disponibilités',
  },
  sections: {
    ...EN.sections,
    roomsTitle: 'Chambres & Suites',
    facilitiesTitle: 'Équipements & Services',
    galleryTitle: 'Galerie',
    locationTitle: 'Emplacement & Sites historiques',
    reviewsTitle: 'Avis vérifiés',
  },
};

const DE: UiDictionary = {
  ...EN,
  nav: {
    ...EN.nav,
    rooms: 'Zimmer',
    dining: 'Küche & Terrasse',
    explore: 'Kairo-Guide',
    help: 'Hilfe & FAQ',
    policies: 'Richtlinien',
    location: 'Lage',
    facilities: 'Ausstattung',
    reviews: 'Bewertungen',
    contact: 'Kontakt',
    bookNow: 'Jetzt buchen',
    home: 'Startseite',
  },
  portals: {
    ...EN.portals,
    publicWeb: 'Öffentliche Seite',
    guestPortal: 'Gästeportal',
    adminDashboard: 'Admin-Bereich',
    signIn: 'Mit Google anmelden',
    signOut: 'Abmelden',
    darkMode: 'Dunkelmodus',
    lightMode: 'Hellmodus',
  },
  hero: {
    ...EN.hero,
    kicker: 'Zentrum Kairo · 5 Gehminuten zum Ägyptischen Museum',
    headline: 'Ruhige Boutique-Gastfreundschaft im Herzen Kairos',
    checkIn: 'Anreise',
    checkOut: 'Abreise',
    guests: 'Gäste',
    checkAvailability: 'Verfügbarkeit prüfen',
  },
  sections: {
    ...EN.sections,
    roomsTitle: 'Zimmer & Suiten',
    facilitiesTitle: 'Ausstattung & Service',
    galleryTitle: 'Fotogalerie',
    locationTitle: 'Lage & Sehenswürdigkeiten',
    reviewsTitle: 'Verifizierte Gästebewertungen',
  },
};

const IT: UiDictionary = {
  ...EN,
  nav: {
    ...EN.nav,
    rooms: 'Camere',
    dining: 'Terrazza & Sapori',
    explore: 'Guida Il Cairo',
    help: 'Aiuto & FAQ',
    policies: 'Regolamento',
    location: 'Posizione',
    facilities: 'Servizi',
    reviews: 'Recensioni',
    contact: 'Contatti',
    bookNow: 'Prenota ora',
    home: 'Home',
  },
  portals: {
    ...EN.portals,
    publicWeb: 'Sito Pubblico',
    guestPortal: 'Portale Ospiti',
    adminDashboard: 'Pannello Admin',
    signIn: 'Accedi con Google',
    signOut: 'Esci',
    darkMode: 'Modalità scura',
    lightMode: 'Modalità chiara',
  },
  hero: {
    ...EN.hero,
    kicker: 'Centro del Cairo · A 5 min a piedi dal Museo Egizio',
    headline: 'Ospitalità boutique nel cuore storico del Cairo',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    guests: 'Ospiti',
    checkAvailability: 'Verifica disponibilità',
  },
  sections: {
    ...EN.sections,
    roomsTitle: 'Camere & Suite',
    facilitiesTitle: 'Servizi della struttura',
    galleryTitle: 'Galleria fotografica',
    locationTitle: 'Posizione e attrazioni',
    reviewsTitle: 'Recensioni verificate',
  },
};

const ES: UiDictionary = {
  ...EN,
  nav: {
    ...EN.nav,
    rooms: 'Habitaciones',
    dining: 'Terraza y Cocina',
    explore: 'Guía El Cairo',
    help: 'Ayuda y FAQ',
    policies: 'Políticas',
    location: 'Ubicación',
    facilities: 'Servicios',
    reviews: 'Reseñas',
    contact: 'Contacto',
    bookNow: 'Reservar',
    home: 'Inicio',
  },
  portals: {
    ...EN.portals,
    publicWeb: 'Sitio Público',
    guestPortal: 'Portal de Huéspedes',
    adminDashboard: 'Panel Admin',
    signIn: 'Entrar con Google',
    signOut: 'Cerrar sesión',
    darkMode: 'Modo oscuro',
    lightMode: 'Modo claro',
  },
  hero: {
    ...EN.hero,
    kicker: 'Centro de El Cairo · A 5 min a pie del Museo Egipcio',
    headline: 'Hospitalidad boutique en el corazón histórico de El Cairo',
    checkIn: 'Entrada',
    checkOut: 'Salida',
    guests: 'Huéspedes',
    checkAvailability: 'Ver disponibilidad',
  },
  sections: {
    ...EN.sections,
    roomsTitle: 'Habitaciones y Suites',
    facilitiesTitle: 'Instalaciones y Servicios',
    galleryTitle: 'Galería',
    locationTitle: 'Ubicación y lugares cercanos',
    reviewsTitle: 'Reseñas verificadas',
  },
};

const EL: UiDictionary = {
  ...EN,
  nav: {
    ...EN.nav,
    rooms: 'Δωμάτια',
    dining: 'Εστίαση & Ταράτσα',
    explore: 'Οδηγός Καΐρου',
    help: 'Βοήθεια & FAQ',
    policies: 'Πολιτικές',
    location: 'Τοποθεσία',
    facilities: 'Παροχές',
    reviews: 'Κριτικές',
    contact: 'Επικοινωνία',
    bookNow: 'Κράτηση',
    home: 'Αρχική',
  },
  portals: {
    ...EN.portals,
    publicWeb: 'Δημόσιος Ιστότοπος',
    guestPortal: 'Πύλη Επισκεπτών',
    adminDashboard: 'Διαχείριση',
    signIn: 'Σύνδεση με Google',
    signOut: 'Αποσύνδεση',
    darkMode: 'Σκοτεινή λειτουργία',
    lightMode: 'Φωτεινή λειτουργία',
  },
  hero: {
    ...EN.hero,
    kicker: 'Κέντρο Καΐρου · 5 λεπτά με τα πόδια από το Αιγυπτιακό Μουσείο',
    headline: 'Ήρεμη boutique φιλοξενία στο ιστορικό Κάιρο',
    checkIn: 'Άφιξη',
    checkOut: 'Αναχώρηση',
    guests: 'Επισκέπτες',
    checkAvailability: 'Έλεγχος διαθεσιμότητας',
  },
  sections: {
    ...EN.sections,
    roomsTitle: 'Δωμάτια & Σουίτες',
    facilitiesTitle: 'Παροχές & Υπηρεσίες',
    galleryTitle: 'Φωτογραφίες',
    locationTitle: 'Τοποθεσία & Αξιοθέατα',
    reviewsTitle: 'Επαληθευμένες κριτικές',
  },
};

export const DICTIONARIES: Record<LocaleCode, UiDictionary> = {
  ar: AR,
  en: EN,
  fr: FR,
  de: DE,
  it: IT,
  es: ES,
  el: EL,
};
