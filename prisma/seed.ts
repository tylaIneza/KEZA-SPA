// KEZA SPA seed — NON-DESTRUCTIVE.
// Creates rows only when they do not exist yet. It never updates or deletes existing data,
// so running it again after the owner has edited prices or settings changes nothing.
//
// Source of truth for services and prices: the original menu image
// original-assets/b44166c8-7b38-44fd-8c20-510a4de55a41.JPG (prices printed as "20K" = 20,000 RWF).
// Durations are not printed on the menu, so they are left empty for the owner to set.

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) });

type S = { n?: number; slug: string; en: string; rw: string; fr: string; price: number; dEn: string; dRw: string; dFr: string; featured?: boolean };

const massage: S[] = [
  {
    n: 1, slug: "relax-massage", en: "Relax Massage", rw: "Masaje yo kuruhuka", fr: "Massage relaxant", price: 20000, featured: true,
    dEn: "A gentle, soothing full-body massage with smooth, flowing strokes to release everyday stress and help you unwind.",
    dRw: "Masaje yoroheje ku mubiri wose, ikozwe mu buryo butuje, igufasha kuruhuka no kugabanya umunaniro wa buri munsi.",
    dFr: "Un massage doux et apaisant de tout le corps, aux mouvements fluides, pour relâcher le stress du quotidien.",
  },
  {
    n: 2, slug: "swedish-massage", en: "Swedish Massage", rw: "Masaje ya Swedish", fr: "Massage suédois", price: 25000, featured: true,
    dEn: "The classic massage technique: long gliding strokes, kneading and gentle pressure to improve circulation and relax the muscles.",
    dRw: "Uburyo bwa masaje buzwi cyane: gukanda byoroheje no gusiga birebire, bifasha amaraso gutembera neza n'imitsi kuruhuka.",
    dFr: "La technique classique : longs effleurages, pétrissage et pression douce pour améliorer la circulation et détendre les muscles.",
  },
  {
    n: 3, slug: "deep-tissue-massage", en: "Deep Tissue Massage", rw: "Masaje yimbitse (Deep Tissue)", fr: "Massage des tissus profonds", price: 35000, featured: true,
    dEn: "Firm, focused pressure that works into deeper layers of muscle to ease persistent tension and tightness.",
    dRw: "Gukanda gukomeye kandi kwibanda ku mitsi yo hasi, bifasha kugabanya umunaniro n'imitsi ifashe.",
    dFr: "Une pression ferme et ciblée qui agit sur les couches musculaires profondes pour soulager les tensions persistantes.",
  },
  {
    n: 4, slug: "scrub-massage", en: "Scrub Massage", rw: "Masaje na scrub", fr: "Massage gommage", price: 40000,
    dEn: "A body scrub that gently exfoliates and refreshes the skin, combined with a relaxing massage.",
    dRw: "Gusukura uruhu hakoreshejwe scrub ikuraho uruhu rwapfuye, bijyana na masaje yo kuruhuka.",
    dFr: "Un gommage corporel qui exfolie et revitalise la peau en douceur, associé à un massage relaxant.",
  },
  {
    n: 5, slug: "full-body-massage", en: "Full Body Massage", rw: "Masaje y'umubiri wose", fr: "Massage du corps entier", price: 40000, featured: true,
    dEn: "A complete head-to-toe massage covering back, shoulders, arms, legs and feet for total relaxation.",
    dRw: "Masaje yuzuye kuva ku mutwe kugeza ku birenge: umugongo, intugu, amaboko, amaguru n'ibirenge.",
    dFr: "Un massage complet de la tête aux pieds : dos, épaules, bras, jambes et pieds, pour une détente totale.",
  },
  {
    n: 6, slug: "couple-massage", en: "Couple Massage", rw: "Masaje y'abantu babiri", fr: "Massage en duo", price: 60000, featured: true,
    dEn: "Two guests enjoy a relaxing massage side by side at the same time — ideal to share with a partner or friend.",
    dRw: "Abantu babiri bakorerwa masaje icyarimwe, umwe iruhande rw'undi — ni byiza gusangira n'uwo mwashakanye cyangwa inshuti.",
    dFr: "Deux personnes profitent d'un massage relaxant côte à côte, au même moment — idéal à partager avec un proche.",
  },
  {
    n: 7, slug: "sport-massage", en: "Sport Massage", rw: "Masaje ya siporo", fr: "Massage sportif", price: 35000,
    dEn: "A targeted massage for active people, helping muscles recover after training and improving flexibility.",
    dRw: "Masaje yagenewe abakora siporo, ifasha imitsi kongera kugarura imbaraga nyuma y'imyitozo no koroha.",
    dFr: "Un massage ciblé pour les personnes actives, qui aide les muscles à récupérer après l'effort et améliore la souplesse.",
  },
  {
    n: 8, slug: "lomi-lomi-massage", en: "Lomi Lomi Massage", rw: "Masaje ya Lomi Lomi", fr: "Massage Lomi Lomi", price: 25000,
    dEn: "A Hawaiian-inspired massage with long, rhythmic, wave-like strokes using the forearms and hands.",
    dRw: "Masaje ikomoka muri Hawaii, ikozwe mu buryo bw'imiraba ndende ikoresheje amaboko n'inkokora.",
    dFr: "Un massage d'inspiration hawaïenne aux longs mouvements rythmés, comme des vagues, avec les avant-bras et les mains.",
  },
  {
    n: 9, slug: "thai-massage", en: "Thai Massage", rw: "Masaje ya Thai", fr: "Massage thaï", price: 25000,
    dEn: "A traditional technique combining pressure points and assisted stretching to release stiffness and restore energy.",
    dRw: "Uburyo gakondo buhuza gukanda ahantu hihariye no kurambura umubiri, bifasha koroshya imitsi no kugarura imbaraga.",
    dFr: "Une technique traditionnelle associant points de pression et étirements assistés pour assouplir le corps et redonner de l'énergie.",
  },
  {
    n: 10, slug: "reflexology", en: "Reflexology", rw: "Reflexology (masaje y'ibirenge)", fr: "Réflexologie", price: 20000,
    dEn: "A relaxing treatment focused on the feet, applying pressure to specific points to promote a sense of calm and wellbeing.",
    dRw: "Masaje yibanda ku birenge, hakandwa ahantu hihariye kugira ngo wumve utuje kandi umerewe neza.",
    dFr: "Un soin relaxant centré sur les pieds, avec des pressions sur des points précis pour favoriser le calme et le bien-être.",
  },
  {
    n: 11, slug: "head-neck-back-massage", en: "Head, Neck and Back Massage", rw: "Masaje y'umutwe, ijosi n'umugongo", fr: "Massage tête, nuque et dos", price: 20000,
    dEn: "A focused massage for the areas that hold the most tension — ideal after long hours at a desk or on the road.",
    dRw: "Masaje yibanda ku bice bikunze kugira umunaniro — ni nziza nyuma yo kwicara amasaha menshi ku kazi cyangwa mu rugendo.",
    dFr: "Un massage ciblé sur les zones qui accumulent le plus de tension — idéal après de longues heures au bureau ou sur la route.",
  },
];

const waxing: S[] = [
  {
    slug: "brazilian-wax", en: "Brazilian Wax", rw: "Brazilian wax", fr: "Épilation brésilienne", price: 35000, featured: true,
    dEn: "Complete intimate-area waxing, performed professionally with care, hygiene and discretion.",
    dRw: "Gukura ubwoya ahantu h'ibanga hose, bikozwe mu buryo bw'umwuga, mu isuku no mu ibanga.",
    dFr: "Épilation intégrale de la zone intime, réalisée de manière professionnelle avec soin, hygiène et discrétion.",
  },
  {
    slug: "face-wax", en: "Face Wax", rw: "Gukura ubwoya mu maso", fr: "Épilation du visage", price: 20000, featured: true,
    dEn: "Gentle removal of unwanted facial hair for a smooth, clean finish.",
    dRw: "Gukura ubwoya budakenewe mu maso mu buryo bworoheje, uruhu rukaba rworoshye kandi rusukuye.",
    dFr: "Retrait en douceur des poils indésirables du visage pour un fini net et lisse.",
  },
  {
    slug: "full-leg-wax", en: "Full Leg Wax", rw: "Gukura ubwoya ku maguru yose", fr: "Épilation jambes complètes", price: 30000, featured: true,
    dEn: "Waxing of the entire leg, from ankle to upper thigh, for long-lasting smoothness.",
    dRw: "Gukura ubwoya ku kuguru kose, kuva ku kagombambari kugeza hejuru y'ikibero.",
    dFr: "Épilation de toute la jambe, de la cheville au haut de la cuisse, pour une douceur durable.",
  },
  {
    slug: "half-leg-wax", en: "Half Leg Wax", rw: "Gukura ubwoya ku gice cy'amaguru", fr: "Épilation demi-jambes", price: 20000,
    dEn: "Waxing of the lower or upper half of the legs.",
    dRw: "Gukura ubwoya ku gice cyo hasi cyangwa cyo hejuru cy'amaguru.",
    dFr: "Épilation de la moitié inférieure ou supérieure des jambes.",
  },
  {
    slug: "arm-wax", en: "Arm Wax", rw: "Gukura ubwoya ku maboko", fr: "Épilation des bras", price: 25000,
    dEn: "Waxing of the arms for smooth, even skin.",
    dRw: "Gukura ubwoya ku maboko, uruhu rukaba rworoshye.",
    dFr: "Épilation des bras pour une peau lisse et uniforme.",
  },
  {
    slug: "underarm-wax", en: "Underarm Wax", rw: "Gukura ubwoya mu kwaha", fr: "Épilation des aisselles", price: 15000,
    dEn: "Quick and careful underarm waxing.",
    dRw: "Gukura ubwoya mu kwaha byihuse kandi bitonze.",
    dFr: "Épilation des aisselles, rapide et soignée.",
  },
  {
    slug: "bikini-line-wax", en: "Bikini Line Wax", rw: "Gukura ubwoya ku mpande za bikini", fr: "Épilation du maillot", price: 20000,
    dEn: "Tidy waxing along the bikini line, performed with care and discretion.",
    dRw: "Gukura ubwoya ku mpande za bikini, bikozwe bitonze kandi mu ibanga.",
    dFr: "Épilation nette le long du maillot, réalisée avec soin et discrétion.",
  },
];

async function main() {
  // Settings (id = 1) — create only
  await db.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1, whatsappNumber: "250739149945", phoneNumber: "250739149945" } });

  // Opening hours: 09:00 – 24:00 every day — create only
  for (let d = 0; d < 7; d++) {
    await db.openingHour.upsert({ where: { dayOfWeek: d }, update: {}, create: { dayOfWeek: d, openTime: "09:00", closeTime: "24:00" } });
  }

  // Kigali districts for home-service transport (fees start at 0 — the owner sets them in the admin)
  const districts = ["Gasabo", "Kicukiro", "Nyarugenge"];
  for (const [i, district] of districts.entries()) {
    await db.transportFee.upsert({ where: { district }, update: {}, create: { district, feeRwf: 0, sortOrder: i } });
  }

  const cats = [
    { slug: "massage", nameEn: "Massage", nameRw: "Masaje", nameFr: "Massages", sortOrder: 1, items: massage },
    { slug: "waxing", nameEn: "Waxing", nameRw: "Gukura ubwoya", nameFr: "Épilation", sortOrder: 2, items: waxing },
  ];

  let created = 0;
  for (const c of cats) {
    const cat = await db.serviceCategory.upsert({
      where: { slug: c.slug },
      update: {},
      create: { slug: c.slug, nameEn: c.nameEn, nameRw: c.nameRw, nameFr: c.nameFr, sortOrder: c.sortOrder },
    });
    for (const [i, s] of c.items.entries()) {
      const exists = await db.service.findUnique({ where: { slug: s.slug }, select: { id: true } });
      if (exists) continue;
      await db.service.create({
        data: {
          slug: s.slug, categoryId: cat.id, menuNumber: s.n ?? null,
          nameEn: s.en, nameRw: s.rw, nameFr: s.fr,
          descriptionEn: s.dEn, descriptionRw: s.dRw, descriptionFr: s.dFr,
          priceRwf: s.price, durationMinutes: null, featured: !!s.featured, sortOrder: i + 1,
          homeServiceAvailable: true,
        },
      });
      created++;
    }
  }

  // First administrator — only if no admin exists yet. Credentials come from the environment.
  const admins = await db.adminUser.count();
  if (admins === 0) {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    if (!email || !password || password.length < 12) {
      console.warn("No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) and run the seed again.");
    } else {
      await db.adminUser.create({
        data: { email, name: process.env.ADMIN_NAME || "Owner", role: "OWNER", passwordHash: await bcrypt.hash(password, 12) },
      });
      console.log(`Created owner account ${email}`);
    }
  }

  console.log(`Seed complete. ${created} new services created.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
