/* ============================================================
   NARAH — نارَة — seed data
   One canonical dataset.
     • the static site reads it through js/store.js
     • server/seed.js loads this same module into MongoDB
   Anything the admin can edit lives here: settings, categories,
   products, branches. Nothing is hard-coded in the templates.
   ============================================================ */

const NARAH_SEED = {
  settings: {
    brand: 'NARAH',
    brandAr: 'نارَة',
    tagline: 'بيتزا على نار الحطب',
    currency: 'ر.س',
    deliveryMinutes: 45,
    deliveryFee: 9,
    freeDeliveryOver: 120,
    minOrder: 35,
    phone: '+966 11 488 2210',
    phoneLocal: '011 488 2210',
    whatsapp: '+966 55 340 7712',
    whatsappLocal: '055 340 7712',
    email: 'hello@narah.sa',
    instagram: '@narah.pizza',
    instagramUrl: 'https://instagram.com/narah.pizza',
    address: 'الرياض، طريق الملك فهد، حي العليا',
    openHours: 'يومياً ١٢:٠٠ ظهراً – ٢:٠٠ صباحاً',
    openHoursShort: '١٢ ظهراً – ٢ ص',
    since: 2014,
    rating: 4.8,
    ratingCount: 2480,
    heroKicker: 'مخبوزة على ٤٥٠ درجة، على حطب بلوط',
    heroTitle: 'بيتزا على نار الحطب',
    heroSub: 'عجينة تتخمّر ٤٨ ساعة، وفرن حطب يشتغل من ٢٠١٤. توصل لبابك في ٤٥ دقيقة، أو تستلمها من أقرب فرع.',
    storyTitle: 'الفرن اللي بدأت منه الحكاية',
    storyBody: [
      'بدأنا سنة ٢٠١٤ بفرن واحد في العليا، وحطب بلوط، ووصفة عجينة كتبناها على ورق وعلّقناها على الحيطة. اليوم عندنا ثلاث فروع، ونفس الورقة لسه معلّقة في كل مطبخ.',
      'العجينة تتخمّر ٤٨ ساعة قبل ما تدخل الفرن، والطماطم سان مارزانو، والموزاريلا توصلنا طازجة مرتين في الأسبوع. ما في شواية غاز، ولا فرن كهربا — كل بيتزا تعدّي على الحطب.'
    ],
    storySignature: 'خالد الحربي — الشيف المؤسس',
    ctaTitle: 'جوعان؟ النار جاهزة',
    ctaBody: 'اطلب من المنيو أو اتصل على الفرع الأقرب، وبيتزاك تطلع من الفرن على طول.',
    footerNote: 'نارَة — بيتزا على نار الحطب. جميع الحقوق محفوظة.'
,

    /* وعد نارَة — يظهر تحت الهيرو */
    promise: [
    { icon: 'clock', title: 'توصيل في ٤٥ دقيقة', text: 'داخل الرياض، أو التوصيل علينا' },
    { icon: 'dough', title: 'عجينة ٤٨ ساعة', text: 'تخمير بطيء، بدون إضافات' },
    { icon: 'fire', title: 'حطب بلوط طبيعي', text: 'فرن حجري على ٤٥٠ درجة' }
    ]
  },


  categories: [
    { id: 'pizza', name: 'بيتزا الحطب', tagline: 'القلب بتاع الحكاية', order: 1 },
    { id: 'sides', name: 'مقبلات ومعكرونة', tagline: 'تكمّل الطلب', order: 2 },
    { id: 'salads', name: 'سلطات', tagline: 'طازجة كل يوم', order: 3 },
    { id: 'drinks', name: 'مشروبات', tagline: 'باردة', order: 4 },
    { id: 'desserts', name: 'حلويات', tagline: 'آخر لقمة', order: 5 }
  ],

  products: [
    {
      id: 'margherita',
      name: 'مارغريتا الحطب',
      description: 'طماطم سان مارزانو، موزاريلا بوفالو، ريحان طازج، زيت زيتون',
      price: 39,
      image: 'img/p-margherita.jpg',
      category: 'pizza',
      rating: 4.9,
      ratingCount: 412,
      badge: 'الأكثر طلباً',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 1
    },
    {
      id: 'pepperoni',
      name: 'بيبروني نار',
      description: 'بيبروني بقري مدخّن، موزاريلا، عسل حار على الوجه',
      price: 47,
      image: 'img/p-pepperoni.jpg',
      category: 'pizza',
      rating: 4.8,
      ratingCount: 368,
      badge: 'الأكثر طلباً',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 2
    },
    {
      id: 'quattro',
      name: 'أربع أجبان',
      description: 'موزاريلا، بارميزان، غورغونزولا، وجبن أزرق على قاعدة بيضاء',
      price: 52,
      image: 'img/p-quattro.jpg',
      category: 'pizza',
      rating: 4.7,
      ratingCount: 244,
      badge: 'الأكثر طلباً',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 3
    },
    {
      id: 'truffle',
      name: 'كمأة ومشروم',
      description: 'كريمة كمأة، مشروم بري مشوي، بارميزان وزعتر',
      price: 58,
      image: 'img/p-truffle.jpg',
      category: 'pizza',
      rating: 4.9,
      ratingCount: 198,
      badge: 'اختيار الشيف',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 4
    },
    {
      id: 'spicy',
      name: 'نارَة الحارة',
      description: 'سجق بقري، فلفل حار، موزاريلا، وزيت فلفل حمر',
      price: 49,
      image: 'img/p-spicy.jpg',
      category: 'pizza',
      rating: 4.8,
      ratingCount: 302,
      badge: 'الأكثر طلباً',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 5
    },
    {
      id: 'burrata',
      name: 'بوراتا وبيستو',
      description: 'بوراتا كريمية، بيستو ريحان، طماطم شيري، رشة فلفل أسود',
      price: 62,
      image: 'img/p-burrata.jpg',
      category: 'pizza',
      rating: 4.9,
      ratingCount: 176,
      badge: 'الأكثر طلباً',
      size: '٣٢ سم',
      featured: true,
      available: true,
      order: 6
    },
    {
      id: 'veggie',
      name: 'حديقة النار',
      description: 'كوسا، باذنجان مشوي، فلفل ملوّن، زيتون أسود وأوريغانو',
      price: 42,
      image: 'img/p-veggie.jpg',
      category: 'pizza',
      rating: 4.6,
      ratingCount: 156,
      size: '٣٢ سم',
      featured: false,
      available: true,
      order: 7
    },
    {
      id: 'chicken',
      name: 'دجاج مشوي وثوم',
      description: 'دجاج متبّل على الحطب، صوص ثوم، ذرة، وموزاريلا',
      price: 46,
      image: 'img/p-chicken.jpg',
      category: 'pizza',
      rating: 4.7,
      ratingCount: 289,
      size: '٣٢ سم',
      featured: false,
      available: true,
      order: 8
    },
    {
      id: 'smoked-beef',
      name: 'لحم مدخّن',
      description: 'لحم بقري مدخّن ٨ ساعات، بصل مكرمل، وصوص باربكيو',
      price: 56,
      image: 'img/p-smoked.jpg',
      category: 'pizza',
      rating: 4.8,
      ratingCount: 211,
      size: '٣٢ سم',
      featured: false,
      available: true,
      order: 9
    },
    {
      id: 'family-board',
      name: 'لوح العائلة',
      description: 'بيتزا ٥٠ سم بنصفين: مارغريتا وبيبروني، تكفي ٤ أشخاص',
      price: 89,
      image: 'img/p-board.jpg',
      category: 'pizza',
      rating: 4.7,
      ratingCount: 134,
      badge: 'للعزائم',
      size: '٥٠ سم',
      featured: false,
      available: true,
      order: 10
    },
    {
      id: 'cherry-tomato',
      name: 'طماطم شيري وثوم',
      description: 'طماطم شيري مشوية، ثوم، أوريغانو، وزيت زيتون بكر',
      price: 44,
      image: 'img/p-tomato.jpg',
      category: 'pizza',
      rating: 4.5,
      ratingCount: 98,
      size: '٣٢ سم',
      featured: false,
      available: true,
      order: 11
    },
    {
      id: 'dips-bread',
      name: 'خبز الحطب مع الديب',
      description: 'خبز طازج من نفس الفرن، مع ديب ثوم وديب حار',
      price: 22,
      image: 'img/s-dips.jpg',
      category: 'sides',
      rating: 4.6,
      ratingCount: 167,
      featured: false,
      available: true,
      order: 12
    },
    {
      id: 'fire-pasta',
      name: 'باستا النار',
      description: 'بيني أرابياتا بصلصة الطماطم الحارة وبارميزان',
      price: 38,
      image: 'img/s-pasta.jpg',
      category: 'sides',
      rating: 4.5,
      ratingCount: 121,
      featured: false,
      available: true,
      order: 13
    },
    {
      id: 'house-salad',
      name: 'سلطة البيت',
      description: 'خس روماني، طماطم شيري، خيار، جبنة فيتا، وصوص ليمون',
      price: 26,
      image: 'img/s-salad.jpg',
      category: 'salads',
      rating: 4.4,
      ratingCount: 88,
      featured: false,
      available: true,
      order: 14
    },
    {
      id: 'mint-lemonade',
      name: 'ليمون بالنعناع',
      description: 'ليمون طازج، نعناع، وثلج مجروش — ٤٠٠ مل',
      price: 14,
      image: 'img/d-lemonade.jpg',
      category: 'drinks',
      rating: 4.7,
      ratingCount: 203,
      featured: false,
      available: true,
      order: 15
    },
    {
      id: 'tiramisu',
      name: 'تيراميسو',
      description: 'قهوة، ماسكاربوني، وكاكاو — محضّر يومياً',
      price: 24,
      image: 'img/d-tiramisu.jpg',
      category: 'desserts',
      rating: 4.8,
      ratingCount: 142,
      featured: false,
      available: true,
      order: 16
    },
    {
      id: 'caramel-brownie',
      name: 'براوني بالكراميل',
      description: 'براوني شوكولاتة دافئ مع صوص كراميل مملح',
      price: 22,
      image: 'img/d-caramel.jpg',
      category: 'desserts',
      rating: 4.6,
      ratingCount: 97,
      featured: false,
      available: true,
      order: 17
    }
  ],

  branches: [
    {
      id: 'olaya',
      name: 'فرع العليا',
      city: 'الرياض',
      area: 'العليا',
      address: 'طريق الملك فهد، مقابل برج المملكة',
      phone: '011 488 2210',
      hours: '١٢:٠٠ ظهراً – ٢:٠٠ صباحاً',
      image: 'img/branch-olaya.jpg',
      mapUrl: 'https://maps.google.com/?q=NARAH+pizza+Olaya+Riyadh',
      open: true,
      order: 1
    },
    {
      id: 'narjis',
      name: 'فرع النرجس',
      city: 'الرياض',
      area: 'النرجس',
      address: 'طريق أنس بن مالك، حي النرجس',
      phone: '011 233 6614',
      hours: '١:٠٠ ظهراً – ١:٠٠ صباحاً',
      image: 'img/branch-narjis.jpg',
      mapUrl: 'https://maps.google.com/?q=NARAH+pizza+Narjis+Riyadh',
      open: true,
      order: 2
    },
    {
      id: 'rawda',
      name: 'فرع الروضة',
      city: 'الرياض',
      area: 'الروضة',
      address: 'شارع الأمير سلطان، بجوار بارك أفنيو',
      phone: '011 454 9077',
      hours: '١٢:٣٠ ظهراً – ١٢:٣٠ صباحاً',
      image: 'img/branch-rawda.jpg',
      mapUrl: 'https://maps.google.com/?q=NARAH+pizza+Rawda+Riyadh',
      open: true,
      order: 3
    }
  ],

  reviews: [
    {
      id: 'rev-1',
      name: 'سارة القحطاني',
      city: 'الرياض',
      rating: 5,
      text: 'أقرب بيتزا لبيتزا نابولي اللي جربتها هنا. العجينة خفيفة والقاعدة محروقة بشكل حلو.',
      date: '2026-12-09',
      approved: true,
      order: 1
    },
    {
      id: 'rev-2',
      name: 'عبدالله الشمري',
      city: 'الرياض',
      rating: 5,
      text: 'طلبت لوح العائلة للعشاء ووصل قبل ٤٠ دقيقة وهو حار. البوراتا لازم تجربها.',
      date: '2026-12-04',
      approved: true,
      order: 2
    },
    {
      id: 'rev-3',
      name: 'ريم الدوسري',
      city: 'الرياض',
      rating: 4,
      text: 'الطعم ممتاز والأسعار معقولة لحجم البيتزا. الفرع زحمة بالليل، اطلبوا بدري.',
      date: '2026-11-27',
      approved: true,
      order: 3
    },
    {
      id: 'rev-4',
      name: 'فيصل العتيبي',
      city: 'الرياض',
      rating: 5,
      text: 'أفضل مارغريتا في الرياض بدون مبالغة. الطماطم والريحان يفرقوا كثير.',
      date: '2026-11-19',
      approved: true,
      order: 4
    },
    {
      id: 'rev-5',
      name: 'نورة الحربي',
      city: 'الرياض',
      rating: 5,
      text: 'التغليف نظيف والبيتزا توصل مرتّبة. صار عندنا طلب أسبوعي ثابت.',
      date: '2026-11-11',
      approved: true,
      order: 5
    }
  ],

  users: [
    {
      id: 'user-demo',
      name: 'نورة الحربي',
      email: 'demo@narah.sa',
      phone: '055 111 2244',
      password: 'Demo@2026',
      role: 'customer'
    },
    {
      id: 'user-admin',
      name: 'إدارة نارَة',
      email: 'admin@narah.sa',
      phone: '011 488 2210',
      password: 'Admin@2026',
      role: 'admin'
    }
  ],

  orders: [
    {
      id: 'order-seed-1',
      orderNumber: 'NR-261218-4821',
      userEmail: 'demo@narah.sa',
      customer: {
        name: 'نورة الحربي',
        phone: '055 111 2244',
        area: 'النرجس',
        address: 'شارع أنس بن مالك، فيلا ١٢',
        notes: 'بدون فلفل حار'
      },
      items: [
        { product: 'margherita', name: 'مارغريتا الحطب', price: 39, qty: 2 },
        { product: 'mint-lemonade', name: 'ليمون بالنعناع', price: 14, qty: 2 }
      ],
      subtotal: 106,
      deliveryFee: 9,
      total: 115,
      paymentMethod: 'cash',
      status: 'done',
      createdAt: '2026-12-17T18:24:00.000Z'
    },
    {
      id: 'order-seed-2',
      orderNumber: 'NR-261218-7743',
      userEmail: null,
      customer: {
        name: 'عبدالله الشمري',
        phone: '055 909 3311',
        area: 'العليا',
        address: 'برج المملكة، مكتب ١٢٠٤',
        notes: ''
      },
      items: [
        { product: 'family-board', name: 'لوح العائلة', price: 89, qty: 1 },
        { product: 'house-salad', name: 'سلطة البيت', price: 26, qty: 1 }
      ],
      subtotal: 115,
      deliveryFee: 0,
      total: 115,
      paymentMethod: 'card',
      status: 'preparing',
      createdAt: '2026-12-18T13:05:00.000Z'
    }
  ]
};

if (typeof window !== 'undefined') window.NARAH_SEED = NARAH_SEED;
if (typeof module !== 'undefined' && module.exports) module.exports = NARAH_SEED;
