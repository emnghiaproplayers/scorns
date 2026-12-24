// Page photos on Cloudinary. Authors and licences: docs/image-credits.md.
export interface SitePhoto {
  url: string;
  width: number;
  height: number;
  /** Shown under the photo when its licence asks for it. */
  credit?: { label: string; href: string };
}

export const sitePhotos = {
  pastryTable: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100029/scorns/site/pastry-table.jpg',
    width: 1920,
    height: 2400,
  },
  kneadingHands: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100030/scorns/site/kneading-hands.jpg',
    width: 1920,
    height: 1280,
  },
  foldedDough: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100031/scorns/site/folded-dough.jpg',
    width: 1920,
    height: 1337,
  },
  cinnamonBuns: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100032/scorns/site/cinnamon-buns.jpg',
    width: 640,
    height: 427,
  },
  sourdough: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100032/scorns/site/sourdough.jpg',
    width: 640,
    height: 961,
  },
  almondCroissants: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100033/scorns/site/almond-croissants.jpg',
    width: 640,
    height: 427,
  },
  ryeBreads: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100034/scorns/site/rye-breads.jpg',
    width: 640,
    height: 426,
  },
  berryTart: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100034/scorns/site/berry-tart.jpg',
    width: 640,
    height: 425,
  },
  shopCounter: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100036/scorns/site/shop-counter.jpg',
    width: 1280,
    height: 960,
    credit: {
      label: 'Sn-wp78, CC BY-SA 4.0',
      href: 'https://commons.wikimedia.org/wiki/File:L%27%C3%89pi_de_Marly_-_Int%C3%A9rieur_3.jpg',
    },
  },
  shopSeats: {
    url: 'https://res.cloudinary.com/dvdwb2o4e/image/upload/v1798100037/scorns/site/shop-seats.jpg',
    width: 1280,
    height: 960,
    credit: {
      label: 'Sn-wp78, CC BY-SA 4.0',
      href: 'https://commons.wikimedia.org/wiki/File:L%27%C3%89pi_de_Marly_-_Int%C3%A9rieur_2.jpg',
    },
  },
} as const satisfies Record<string, SitePhoto>;
