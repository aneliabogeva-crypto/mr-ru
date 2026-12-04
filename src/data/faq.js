// Често задавани въпроси за чатбота. `keys` са корени на думи (на малки букви),
// по които се разпознава въпросът. Добавяйте нови записи тук.

export const FAQ = [
  {
    id: "consult",
    action: "consult",
    keys: ["консулт", "съвет", "сам ", "сама", "направи си", "откъде да започна", "как да започна", "consult", "advice", "diy", "myself", "where to start"],
    q: { bg: "Мога ли да се консултирам с майстор?", en: "Can I get advice from a contractor?" },
    a: {
      bg: "Да. Ако ще ремонтирате сами или имате нужда от съвет, свържете се с майстор за консултация: откъде да започнете, какви материали и колко, в какъв ред да вървят етапите, проверка на оферта или оглед на място. Цената на консултацията се договаря директно с майстора.",
      en: "Yes. If you're renovating yourself or need advice, contact a contractor for a consultation: where to start, which materials and how much, the order of the work, checking a quote, or a site visit. The consultation price is agreed directly with the contractor.",
    },
  },
  {
    id: "pricing",
    keys: ["изчисл", "пресмят", "средн", "пазар", "calculat", "average", "market"],
    q: { bg: "Как се изчислява цената?", en: "How is the price calculated?" },
    a: {
      bg: "Оценката е сбор от количествата, умножени по пазарната цена на всяка услуга. Пазарната цена е медианата: подреждаме обявените цени от ценоразписи на софийски фирми и майсторите в Mr.Ru и взимаме средната по ред, а не средно аритметично. Така една много ниска или много висока цена не изкривява оценката. Показваме и типичен диапазон без крайностите.",

      en: "The estimate multiplies each quantity by the market price of the service. The market price is the median: we sort the published prices from Sofia companies' price lists and Mr.Ru contractors and take the middle one, not the arithmetic average, so a single very low or very high price doesn't skew it. We also show a typical range without the extremes.",

    },
  },
  {
    id: "accuracy",
    keys: ["точн", "различ", "окончател", "реалн", "accura", "exact", "final price"],
    q: { bg: "Точна ли е оценката?", en: "Is the estimate accurate?" },
    a: {
      bg: "Не, тя е ориентировъчна. Реалната цена зависи от състоянието на обекта, достъпа и материалите. Окончателна цена дава майсторът в своята оферта, обикновено след оглед.",
      en: "No, it is indicative. The real price depends on the site condition, access and materials. The contractor gives the final price in their quote, usually after a site visit.",
    },
  },
  {
    id: "materials",
    keys: ["материал", "лепил", "material"],
    q: { bg: "Включени ли са материалите?", en: "Are materials included?" },
    a: {
      bg: "Не. Цените в калкулатора са за труд. Материалите се купуват от клиента или се фактурират отделно от майстора по реална стойност.",
      en: "No. Calculator prices cover labour only. Materials are bought by the client or invoiced separately by the contractor at cost.",
    },
  },
  {
    id: "contact",
    keys: ["свърж", "контакт", "вайбър", "viber", "whatsapp", "уатсап", "телефон", "обад", "contact", "phone", "call"],
    q: { bg: "Как да се свържа с майстор?", en: "How do I contact a contractor?" },
    a: {
      bg: "В секцията „Майстори за вашия ремонт“ всеки профил има бутони Viber и WhatsApp. Те отварят чат директно в приложението. Телефонният номер е изписан под името, ако предпочитате да се обадите.",
      en: "In the contractors section every profile has Viber and WhatsApp buttons that open a chat in the app. The phone number is also shown if you prefer to call.",
    },
  },
  {
    id: "negotiable",
    keys: ["договар", "не се предлага", "negotia", "not offered"],
    q: { bg: "Какво значи „По договаряне“?", en: "What does “Negotiable” mean?" },
    a: {
      bg: "Майсторът не е посочил фиксирана цена за тази услуга. Изпратете запитване и предложете своя цена в полето за коментар. Майсторът ще отговори в офертата си.",
      en: "The contractor has not set a fixed price for this service. Send a request and propose your price in the comment field. The contractor will answer in their quote.",
    },
  },
  {
    id: "quote",
    keys: ["оферт", "запитван", "заявк", "поръч", "quote", "request", "offer"],
    q: { bg: "Как да получа оферта?", en: "How do I get a quote?" },
    a: {
      bg: "Изберете услугите и количествата, попълнете име и телефон и натиснете „Изпрати запитване“ при избрания майстор. Той ще ви изпрати PDF оферта по имейл, Viber или WhatsApp.",
      en: "Pick services and quantities, enter your name and phone, and press “Send request” on a contractor's card. They will send you a PDF quote by email, Viber or WhatsApp.",
    },
  },
  {
    id: "duration",
    keys: ["време", "срок", "колко дни", "седмиц", "продължи", "how long", "duration"],
    q: { bg: "Колко време отнема ремонтът?", en: "How long does a renovation take?" },
    a: {
      bg: "Ориентировъчно: баня 4–6 м² – 10–15 работни дни (къртене, ВиК и ел., замазка и изсъхване, плочки, санитария); кухня – 2–3 седмици без изработката на мебелите; спалня или хол с шпакловка, боя и нов под – 5–10 дни; коридор – 4–7 дни. Новата замазка съхне около седмица на всеки 1 см дебелина, преди да се лепи ламинат. Сроковете зависят от майстора и доставката на материали.",
      en: "Roughly: a 4–6 m² bathroom takes 10–15 working days (demolition, plumbing and electrics, screed and drying, tiling, fixtures); a kitchen 2–3 weeks excluding furniture making; a bedroom or living room with skim coat, paint and new floor 5–10 days; a hallway 4–7 days. New screed needs about a week per 1 cm of thickness before laminate goes down. Timing depends on the contractor and material delivery.",
    },
  },
  {
    id: "measure",
    keys: ["измер", "квадрат", "м2", "м²", "площ", "measure", "area", "square"],
    q: { bg: "Как да измеря квадратурата?", en: "How do I measure the area?" },
    a: {
      bg: "За под: дължина × ширина на помещението. За стени: периметър × височина, минус вратите и прозорците (врата е около 1,6–2 м²). Добавете 10% резерв за плочки. Ако не сте сигурни, въведете приблизително и уточнете при огледа.",
      en: "Floor: length × width. Walls: perimeter × height, minus doors and windows (a door is about 1.6–2 m²). Add 10% extra for tiles. If unsure, enter an approximate figure and confirm at the site visit.",
    },
  },
  {
    id: "vat",
    keys: ["ддс", "данък", "фактур", "vat", "tax", "invoice"],
    q: { bg: "Има ли ДДС в цените?", en: "Do prices include VAT?" },
    a: {
      bg: "Цените в ценоразписите са без ДДС. Регистрираните по ДДС майстори добавят 20% в офертата си и това се вижда отделно.",
      en: "Price-list prices exclude VAT. VAT-registered contractors add 20% in their quote as a separate line.",
    },
  },
  {
    id: "payment",
    keys: ["плащ", "капаро", "аванс", "превод", "кеш", "pay", "deposit", "cash"],
    q: { bg: "Как се плаща?", en: "How do I pay?" },
    a: {
      bg: "Плащането се договаря директно с майстора. Често се дава аванс за материали и се плаща на етапи след приемане на свършената работа. Mr.Ru не обработва плащания.",
      en: "Payment is agreed directly with the contractor, often a deposit for materials and staged payments after each part of the work is accepted. Mr.Ru does not process payments.",
    },
  },
  {
    id: "free",
    keys: ["безплат", "такса", "абонамент", "плащам ли за", "струва ли приложението", "калкулатора", "free", "fee", "subscri"],
    q: { bg: "Платено ли е използването?", en: "Is it free to use?" },
    a: {
      bg: "Да, за клиентите калкулаторът, асистентът в чата и запитванията до майсторите са безплатни.",
      en: "Yes. The calculator, the chat assistant and requests to contractors are free for clients.",
    },
  },
  {
    id: "order",
    keys: ["в какъв ред", "етап", "последовател", "кое първо", "откъде да започна", "order of", "steps", "sequence"],
    q: { bg: "В какъв ред вървят етапите?", en: "In what order does the work go?" },
    a: {
      bg: "Обикновено: 1) къртене и извозване; 2) ВиК и ел. инсталация в стените; 3) мазилка и замазка; 4) шпакловка и шлайфане; 5) плочки; 6) грунд и боя (последната ръка накрая); 7) под – ламинат или паркет; 8) врати, первази, ключове, контакти и санитария. Мръсната работа е първа, финишът – последен.",
      en: "Usually: 1) demolition and debris removal; 2) plumbing and wiring in the walls; 3) plaster and screed; 4) skim coat and sanding; 5) tiles; 6) primer and paint (final coat at the end); 7) floor – laminate or parquet; 8) doors, skirting, switches, sockets and fixtures. Dirty work first, finishing last.",
    },
  },
  {
    id: "guarantee",
    keys: ["гаранц", "гаранция за", "рекламац", "дефект", "warrant", "guarant", "defect"],
    q: { bg: "Има ли гаранция за работата?", en: "Is the work guaranteed?" },
    a: {
      bg: "Уговорете гаранцията писмено в офертата или договора – срок и какво покрива (напр. течове, напукване, отлепени плочки). Снимайте етапите, особено хидроизолацията и инсталациите, преди да бъдат закрити.",
      en: "Agree the guarantee in writing in the quote or contract – how long and what it covers (e.g. leaks, cracks, loose tiles). Photograph each stage, especially waterproofing and installations, before they are covered.",
    },
  },
  {
    id: "choose",
    keys: ["как да избера майстор", "избера майстор", "избор на майстор", "надежден майстор", "измам", "лош майстор", "choose a contractor", "trust", "scam", "reliable"],
    q: { bg: "Как да избера майстор?", en: "How do I choose a contractor?" },
    a: {
      bg: "Сравнете 2–3 оферти по едни и същи количества (калкулаторът ги дава). Вижте рейтинга, годините опит и снимки на завършени обекти. Искайте писмена оферта с цени по позиции и срок. Внимавайте при цена много под пазарната или искане за целия аванс предварително.",
      en: "Compare 2–3 quotes for the same quantities (the calculator gives them). Check the rating, years of experience and photos of finished jobs. Ask for a written, itemised quote with a deadline. Be careful with prices far below market or a request for full payment up front.",
    },
  },
  {
    id: "debris",
    keys: ["отпадъ", "боклук", "извоз", "контейнер", "чувал", "debris", "rubbish", "waste", "skip"],
    q: { bg: "Какво става със строителните отпадъци?", en: "What happens to the rubble?" },
    a: {
      bg: "Извозването се договаря с майстора – в чували или с контейнер. В калкулатора има услуга „Извозване“ и тя се добавя автоматично, когато има къртене. Строителните отпадъци не се изхвърлят в контейнерите за битови отпадъци.",
      en: "Removal is agreed with the contractor – in bags or with a skip. The calculator has a removal service and adds it automatically when there is demolition. Building waste must not go into household bins.",
    },
  },
  {
    id: "noise",
    keys: ["шум", "съсед", "часове", "кога може", "почивн", "неделя", "noise", "neighbo", "hours", "sunday"],
    q: { bg: "В кои часове може да се работи?", en: "What hours can the work be done?" },
    a: {
      bg: "Шумните ремонти са ограничени с наредби на общините. В София например не се къртят и пробиват стени в часовете за почивка (обичайно следобед около 14–16 ч. и вечер след 22 ч.) и в празнични дни. Проверете наредбата на вашата община и предупредете съседите и домоуправителя.",
      en: "Noisy work is limited by municipal rules. In Sofia, for example, no drilling or demolition during rest hours (usually around 14:00–16:00 and after 22:00) and on public holidays. Check your municipality's rules and let neighbours and the building manager know.",
    },
  },
  {
    id: "permit",
    keys: ["разрешен", "общин", "носещ", "събаря стена", "премахна стена", "permit", "load-bearing", "remove a wall"],
    q: { bg: "Трябва ли разрешение за ремонт?", en: "Do I need a permit?" },
    a: {
      bg: "Обичайният вътрешен ремонт (боя, плочки, под, смяна на инсталации) не изисква разрешение. При премахване или пробиване на стени, особено носещи, или при промяна на предназначението на помещение се консултирайте с конструктор и общината, преди да започнете.",
      en: "A usual interior renovation (paint, tiles, floors, replacing installations) does not need a permit. If you remove or cut walls, especially load-bearing ones, or change a room's use, consult a structural engineer and the municipality before you start.",
    },
  },
  {
    id: "reveals",
    keys: ["обръщан", "приспад", "дограм", "reveal", "subtract"],
    q: { bg: "Какво е „обръщане“?", en: "What are reveals?" },
    a: {
      bg: "Обръщането е измазването и шпакловането на страните и горната част около прозорец или врата. В режим А площта на отворите се приспада от стените и се добавят линейни метри обръщане (ширина + 2 × височина на всеки отвор). В режим Б площта остава към стените и обръщане няма.",
      en: "Reveals are the plastered and skimmed sides and top around a window or door. In mode A the openings are subtracted from the walls and reveals are added in linear metres (width + 2 × height per opening). In mode B the area stays in the walls and there are no reveals.",
    },
  },
  {
    id: "quantities",
    keys: ["колко боя", "колко лепило", "колко шпакл", "разход", "литра", "кофи", "чувала", "how much paint", "how much adhesive", "coverage"],
    q: { bg: "Колко материал ми трябва?", en: "How much material do I need?" },
    a: {
      bg: "Ориентировъчно: латексова боя – около 1 л за 8–10 м² на ръка, две ръце; грунд – 1 л за 8–12 м²; финна шпакловка – около 1–1,5 кг/м² за два слоя; лепило за плочки – 4–6 кг/м²; плочки и ламинат – с 10 % резерв. Точните разходни норми са на опаковката на конкретния продукт.",
      en: "Roughly: latex paint about 1 l per 8–10 m² per coat, two coats; primer 1 l per 8–12 m²; finishing skim coat about 1–1.5 kg/m² for two layers; tile adhesive 4–6 kg/m²; tiles and laminate with 10% extra. Exact coverage is on the specific product's packaging.",
    },
  },
  {
    id: "save",
    keys: ["спест", "евтин", "по-евтино", "намаля", "бюджет", "save", "cheaper", "budget"],
    q: { bg: "Как да спестя от ремонта?", en: "How can I save on the renovation?" },
    a: {
      bg: "Махнете отметките в калкулатора на дейностите, които можете да свършите сами – сваляне на тапети, изстъргване, грундиране, боядисване. Купувайте материалите сами. Ако стените са гладки, изберете „само освежаване“. Сравнете поне 3 оферти и съберете повече дейности при един майстор.",
      en: "Untick in the calculator the jobs you can do yourself – removing wallpaper, scraping, priming, painting. Buy the materials yourself. If the walls are smooth, choose 'refresh only'. Compare at least 3 quotes and give more jobs to one contractor.",
    },
  },
  {
    id: "waterproof",
    keys: ["хидроизол", "теч", "влаг", "мухъл", "waterproof", "leak", "damp", "mould", "mold"],
    q: { bg: "Нужна ли е хидроизолация в банята?", en: "Does a bathroom need waterproofing?" },
    a: {
      bg: "Да. Подът се изолира с обръщане 15–20 см по стените, а зоната на душа – до 2 м височина. Калкулаторът я добавя автоматично за баня. При мухъл в стая първо се търси причината – теч, кондензация или топлинен мост – и после се третира с противогъбичен грунд.",
      en: "Yes. The floor is waterproofed with a 15–20 cm upstand on the walls, and the shower zone up to 2 m high. The calculator adds it automatically for bathrooms. For mould in a room, find the cause first – a leak, condensation or a thermal bridge – then treat with an anti-fungal primer.",
    },
  },
  {
    id: "pro",
    keys: ["аз съм майстор", "регистрирам се като", "профил на майстор", "стана майстор", "i am a contractor", "list my business", "join as"],
    q: { bg: "Майстор съм. Как да се регистрирам?", en: "I'm a contractor. How do I join?" },
    a: {
      bg: "Изберете „Майстор“ горе вдясно, регистрирайте се с имейл и попълнете град, специалности и цени. Профилът се показва на клиентите от вашия град веднага.",
      en: "Choose 'Contractor' at the top right, sign up with your email and fill in your city, trades and prices. Your profile is shown to clients in your city right away.",
    },
  },
  {
    id: "privacy",
    keys: ["лични данни", "gdpr", "поверител", "кой вижда", "privacy", "personal data"],
    q: { bg: "Кой вижда данните ми?", en: "Who sees my data?" },
    a: {
      bg: "Името, телефонът и имейлът ви отиват само при майстора, на когото изпратите запитване. Сметките в калкулатора и чата остават на вашето устройство.",
      en: "Your name, phone and email go only to the contractor you send a request to. Calculator and chat data stay on your device.",
    },
  },
];
