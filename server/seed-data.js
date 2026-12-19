// Sample products. They are added to the database only when the products table is empty.
const marigold = '#F5B83D';
const sky = '#9CC7EE';
const vermilion = '#EE6C4D';
const mint = '#A9D8B8';
const pink = '#F4A9BC';
const lilac = '#C3B5EE';

export const products = [
  {
    name: 'Three-Tier Tiffin', category: 'Kitchen', price: 849, stock: 24,
    summary: 'Three steel boxes, one handle.',
    description: 'Keeps rice, dal and sabzi apart until lunch. The side clips lock all three boxes together, and each box opens on its own.',
    material: 'Stainless steel', size: '14 cm wide, 21 cm tall', image: '/images/tiffin.svg', color: marigold,
  },
  {
    name: 'Study Lamp', category: 'Desk', price: 1499, stock: 12,
    summary: 'A jointed lamp that stays where you point it.',
    description: 'Two joints and a tilting head put the light on the page and out of your eyes. The weighted base keeps it steady at full stretch.',
    material: 'Painted steel, takes a B22 bulb', size: '46 cm tall, 1.5 m cable', image: '/images/lamp.svg', color: sky,
  },
  {
    name: 'Canvas Tote', category: 'Carry', price: 399, stock: 40,
    summary: 'A plain strong bag for shopping and books.',
    description: 'Thick canvas with handles long enough for your shoulder. Folds flat into a drawer and washes with everything else.',
    material: 'Cotton canvas', size: '38 x 40 cm', image: '/images/tote.svg', color: vermilion,
  },
  {
    name: 'Chai Glasses', category: 'Kitchen', price: 299, stock: 30,
    summary: 'Ribbed tea-stall glasses, set of two.',
    description: 'The ribs give you something cooler to hold while the chai is still hot. They are small enough that the last sip is warm too.',
    material: 'Toughened glass', size: '150 ml each', image: '/images/chai-glasses.svg', color: mint,
  },
  {
    name: 'Ruled Notebook', category: 'Desk', price: 249, stock: 60,
    summary: 'Opens flat and holds its place.',
    description: 'A stitched spine lets both pages lie flat while you write. An elastic band keeps it shut in your bag.',
    material: 'Card cover, 80 gsm paper', size: 'A5, 160 pages', image: '/images/notebook.svg', color: pink,
  },
  {
    name: 'Day Backpack', category: 'Carry', price: 1899, stock: 9,
    summary: 'Room for a laptop, lunch and a jacket.',
    description: 'One large compartment with a padded laptop sleeve, and a front pocket for keys and chargers. The straps are padded for long commutes.',
    material: 'Water-resistant polyester', size: '20 litres, fits a 15-inch laptop', image: '/images/backpack.svg', color: lilac,
  },
  {
    name: 'Pencil Trio', category: 'Desk', price: 120, stock: 85,
    summary: 'HB, 2B and 4B.',
    description: 'One pencil for writing, one for sketching and one for shading. Each has its own colour, so you can find the right one quickly.',
    material: 'Cedar and graphite', size: '19 cm, set of three', image: '/images/pencils.svg', color: marigold,
  },
  {
    name: 'Monsoon Umbrella', category: 'Carry', price: 649, stock: 3,
    summary: 'Wide enough to share.',
    description: 'A full-length umbrella with a curved handle to hang on a door or your arm. The ribs flex in wind instead of snapping.',
    material: 'Polyester, fibreglass ribs', size: '105 cm across', image: '/images/umbrella.svg', color: sky,
  },
  {
    name: 'Copper Bottle', category: 'Kitchen', price: 1199, stock: 15,
    summary: 'One litre, with a screw cap.',
    description: 'A seamless copper bottle for plain water. Rinse it with lemon and salt whenever you want the shine back.',
    material: 'Copper', size: '1 litre, 27 cm tall', image: '/images/bottle.svg', color: mint,
  },
  {
    name: 'Stoneware Mug', category: 'Kitchen', price: 349, stock: 0,
    summary: 'A heavy mug with a big handle.',
    description: 'Thick walls keep coffee warm, and the handle fits three fingers. Safe in the microwave and the dishwasher.',
    material: 'Glazed stoneware', size: '350 ml', image: '/images/mug.svg', color: vermilion,
  },
  {
    name: 'Twin-Bell Clock', category: 'Desk', price: 899, stock: 18,
    summary: 'An alarm you cannot sleep through.',
    description: 'A real hammer between two real bells. Wind-free, with a light button on the back for checking the time at night.',
    material: 'Steel case, glass front', size: '12 cm wide, one AA cell', image: '/images/clock.svg', color: pink,
  },
  {
    name: 'Round Sunglasses', category: 'Carry', price: 799, stock: 21,
    summary: 'Light frames, warm lenses.',
    description: 'Amber lenses soften glare without turning everything dark. They come with a cloth pouch.',
    material: 'Acetate frame, UV400 lenses', size: 'Medium, 48 mm lenses', image: '/images/sunglasses.svg', color: lilac,
  },
];
