import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'haoavto.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

interface SpecOptionSeed {
  value: string;
  label_uz: string;
  label_ru: string;
}

interface SpecSeed {
  field_key: string;
  label_uz: string;
  label_ru: string;
  field_type: 'number' | 'text' | 'select';
  unit_uz?: string;
  unit_ru?: string;
  options?: SpecOptionSeed[];
  is_required?: number;
  is_filterable?: number;
  sort_order: number;
}

interface BrandSeed {
  name: string;
  country: string;
  popular: number;
  models: { name: string; subtype: string }[];
}

interface CategorySeed {
  slug: string;
  name_uz: string;
  name_ru: string;
  icon: string;
  sort_order: number;
  specs: SpecSeed[];
  brands: BrandSeed[];
}

export const MULTI_CATEGORY_CATALOG: CategorySeed[] = [
  {
    slug: 'passenger',
    name_uz: 'Yengil avtomobillar',
    name_ru: 'Легковые автомобили',
    icon: 'car',
    sort_order: 1,
    specs: [
      {
        field_key: 'engine_capacity',
        label_uz: 'Dvigatel hajmi',
        label_ru: 'Объём двигателя',
        field_type: 'text',
        unit_uz: 'L',
        unit_ru: 'л',
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'fuel_type',
        label_uz: "Yoqilg'i turi",
        label_ru: 'Тип топлива',
        field_type: 'select',
        options: [
          { value: 'petrol', label_uz: 'Benzin', label_ru: 'Бензин' },
          { value: 'gas', label_uz: 'Gaz', label_ru: 'Газ' },
          { value: 'methane', label_uz: 'Metan (CNG)', label_ru: 'Метан (CNG)' },
          { value: 'propane', label_uz: 'Propan (LPG)', label_ru: 'Пропан (LPG)' },
          { value: 'hybrid', label_uz: 'Gibrid', label_ru: 'Гибрид' },
          { value: 'electric', label_uz: 'Elektro', label_ru: 'Электро' },
          { value: 'diesel', label_uz: 'Dizel', label_ru: 'Дизель' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'transmission',
        label_uz: 'Uzatmalar qutisi',
        label_ru: 'Коробка передач',
        field_type: 'select',
        options: [
          { value: 'automatic', label_uz: 'Avtomat', label_ru: 'Автомат' },
          { value: 'manual', label_uz: 'Mexanika', label_ru: 'Механика' },
          { value: 'cvt', label_uz: 'Variator (CVT)', label_ru: 'Вариатор (CVT)' },
          { value: 'robot', label_uz: 'Robot (DCT)', label_ru: 'Робот (DCT)' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 3,
      },
      {
        field_key: 'body_type',
        label_uz: 'Kuzov turi',
        label_ru: 'Тип кузова',
        field_type: 'select',
        options: [
          { value: 'sedan', label_uz: 'Sedan', label_ru: 'Седан' },
          { value: 'crossover', label_uz: 'Krossover', label_ru: 'Кроссовер' },
          { value: 'suv', label_uz: "Yo'ltanlamas (SUV)", label_ru: 'Внедорожник (SUV)' },
          { value: 'hatchback', label_uz: 'Xetchbek', label_ru: 'Хэтчбек' },
          { value: 'minivan', label_uz: 'Miniven', label_ru: 'Минивэн' },
          { value: 'pickup', label_uz: 'Pikap', label_ru: 'Пикап' },
          { value: 'coupe', label_uz: 'Kupe', label_ru: 'Купе' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
      {
        field_key: 'horsepower',
        label_uz: 'Dvigatel quvvati',
        label_ru: 'Мощность двигателя',
        field_type: 'number',
        unit_uz: 'ot kuchi',
        unit_ru: 'л.с.',
        is_required: 0,
        is_filterable: 0,
        sort_order: 5,
      },
      {
        field_key: 'drivetrain',
        label_uz: 'Uzatma',
        label_ru: 'Привод',
        field_type: 'select',
        options: [
          { value: 'FWD', label_uz: 'Old (FWD)', label_ru: 'Передний (FWD)' },
          { value: 'RWD', label_uz: 'Orqa (RWD)', label_ru: 'Задний (RWD)' },
          { value: 'AWD', label_uz: "To'liq (AWD)", label_ru: 'Полный (AWD)' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 6,
      },
    ],
    brands: [
      {
        name: 'Chevrolet',
        country: 'USA / Uzbekistan',
        popular: 1,
        models: [
          { name: 'Matiz', subtype: 'hatchback' },
          { name: 'Spark', subtype: 'hatchback' },
          { name: 'Nexia 1', subtype: 'sedan' },
          { name: 'Nexia 2', subtype: 'sedan' },
          { name: 'Nexia 3', subtype: 'sedan' },
          { name: 'Cobalt', subtype: 'sedan' },
          { name: 'Lacetti', subtype: 'sedan' },
          { name: 'Gentra', subtype: 'sedan' },
          { name: 'Malibu', subtype: 'sedan' },
          { name: 'Malibu 2', subtype: 'sedan' },
          { name: 'Captiva', subtype: 'suv' },
          { name: 'Equinox', subtype: 'suv' },
          { name: 'Tracker', subtype: 'crossover' },
          { name: 'Onix', subtype: 'sedan' },
          { name: 'Traverse', subtype: 'suv' },
          { name: 'Tahoe', subtype: 'suv' },
          { name: 'Damas', subtype: 'minivan' },
          { name: 'Labo', subtype: 'pickup' },
        ],
      },
      {
        name: 'BMW',
        country: 'Germany',
        popular: 1,
        models: [
          { name: '3 Series', subtype: 'sedan' },
          { name: '5 Series', subtype: 'sedan' },
          { name: '7 Series', subtype: 'sedan' },
          { name: 'X1', subtype: 'crossover' },
          { name: 'X3', subtype: 'crossover' },
          { name: 'X5', subtype: 'suv' },
          { name: 'X6', subtype: 'suv' },
          { name: 'X7', subtype: 'suv' },
          { name: 'M3', subtype: 'coupe' },
          { name: 'M5', subtype: 'sedan' },
          { name: 'M8', subtype: 'coupe' },
        ],
      },
      {
        name: 'Mercedes-Benz',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'C-Class', subtype: 'sedan' },
          { name: 'E-Class', subtype: 'sedan' },
          { name: 'S-Class', subtype: 'sedan' },
          { name: 'A-Class', subtype: 'hatchback' },
          { name: 'G-Class', subtype: 'suv' },
          { name: 'GLE', subtype: 'suv' },
          { name: 'GLS', subtype: 'suv' },
          { name: 'CLA', subtype: 'coupe' },
          { name: 'CLS', subtype: 'coupe' },
        ],
      },
      {
        name: 'BYD',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Seagull', subtype: 'hatchback' },
          { name: 'Dolphin', subtype: 'hatchback' },
          { name: 'Qin Plus', subtype: 'sedan' },
          { name: 'Chazor', subtype: 'sedan' },
          { name: 'Song Plus', subtype: 'crossover' },
          { name: 'Song Pro', subtype: 'crossover' },
          { name: 'Yuan Up', subtype: 'crossover' },
          { name: 'Han', subtype: 'sedan' },
          { name: 'Tang', subtype: 'suv' },
          { name: 'Seal', subtype: 'sedan' },
        ],
      },
      {
        name: 'Toyota',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'Camry', subtype: 'sedan' },
          { name: 'Corolla', subtype: 'sedan' },
          { name: 'Land Cruiser', subtype: 'suv' },
          { name: 'Prado', subtype: 'suv' },
          { name: 'RAV4', subtype: 'crossover' },
          { name: 'Highlander', subtype: 'suv' },
          { name: 'Avalon', subtype: 'sedan' },
        ],
      },
      {
        name: 'Kia',
        country: 'South Korea',
        popular: 1,
        models: [
          { name: 'K5', subtype: 'sedan' },
          { name: 'K8', subtype: 'sedan' },
          { name: 'Sportage', subtype: 'crossover' },
          { name: 'Sorento', subtype: 'suv' },
          { name: 'Cerato', subtype: 'sedan' },
          { name: 'K3', subtype: 'sedan' },
          { name: 'Seltos', subtype: 'crossover' },
        ],
      },
      {
        name: 'Hyundai',
        country: 'South Korea',
        popular: 1,
        models: [
          { name: 'Sonata', subtype: 'sedan' },
          { name: 'Elantra', subtype: 'sedan' },
          { name: 'Tucson', subtype: 'crossover' },
          { name: 'Santa Fe', subtype: 'suv' },
          { name: 'Accent', subtype: 'sedan' },
          { name: 'Palisade', subtype: 'suv' },
        ],
      },
      {
        name: 'Volkswagen',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'Polo', subtype: 'sedan' },
          { name: 'Jetta', subtype: 'sedan' },
          { name: 'Passat', subtype: 'sedan' },
          { name: 'Golf', subtype: 'hatchback' },
          { name: 'Tiguan', subtype: 'crossover' },
          { name: 'Touareg', subtype: 'suv' },
          { name: 'ID.4', subtype: 'crossover' },
        ],
      },
      {
        name: 'Audi',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'A4', subtype: 'sedan' },
          { name: 'A6', subtype: 'sedan' },
          { name: 'A8', subtype: 'sedan' },
          { name: 'Q5', subtype: 'crossover' },
          { name: 'Q7', subtype: 'suv' },
          { name: 'Q8', subtype: 'suv' },
        ],
      },
      {
        name: 'Lexus',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'ES 250', subtype: 'sedan' },
          { name: 'ES 350', subtype: 'sedan' },
          { name: 'NX 350', subtype: 'crossover' },
          { name: 'RX 350', subtype: 'crossover' },
          { name: 'GX 460', subtype: 'suv' },
          { name: 'LX 600', subtype: 'suv' },
        ],
      },
      {
        name: 'Honda',
        country: 'Japan',
        popular: 0,
        models: [
          { name: 'Civic', subtype: 'sedan' },
          { name: 'Accord', subtype: 'sedan' },
          { name: 'CR-V', subtype: 'crossover' },
          { name: 'HR-V', subtype: 'crossover' },
          { name: 'Pilot', subtype: 'suv' },
        ],
      },
      {
        name: 'Nissan',
        country: 'Japan',
        popular: 0,
        models: [
          { name: 'Sunny', subtype: 'sedan' },
          { name: 'Altima', subtype: 'sedan' },
          { name: 'Qashqai', subtype: 'crossover' },
          { name: 'X-Trail', subtype: 'crossover' },
          { name: 'Patrol', subtype: 'suv' },
        ],
      },
      {
        name: 'Chery',
        country: 'China',
        popular: 0,
        models: [
          { name: 'Tiggo 4 Pro', subtype: 'crossover' },
          { name: 'Tiggo 7 Pro', subtype: 'crossover' },
          { name: 'Tiggo 8 Pro Max', subtype: 'suv' },
          { name: 'Arrizo 6 Pro', subtype: 'sedan' },
          { name: 'Arrizo 8', subtype: 'sedan' },
        ],
      },
      {
        name: 'Haval',
        country: 'China',
        popular: 0,
        models: [
          { name: 'Jolion', subtype: 'crossover' },
          { name: 'H6', subtype: 'crossover' },
          { name: 'Dargo', subtype: 'suv' },
          { name: 'H9', subtype: 'suv' },
          { name: 'M6', subtype: 'crossover' },
        ],
      },
      {
        name: 'Geely',
        country: 'China',
        popular: 0,
        models: [
          { name: 'Coolray', subtype: 'crossover' },
          { name: 'Atlas Pro', subtype: 'crossover' },
          { name: 'Monjaro', subtype: 'suv' },
          { name: 'Tugella', subtype: 'crossover' },
          { name: 'Emgrand', subtype: 'sedan' },
        ],
      },
      {
        name: 'Other brands',
        country: 'International',
        popular: 0,
        models: [
          { name: 'Lada Vesta', subtype: 'sedan' },
          { name: 'Lada Granta', subtype: 'sedan' },
          { name: 'Skoda Kodiaq', subtype: 'suv' },
          { name: 'Mazda 6', subtype: 'sedan' },
          { name: 'Jetour X70 Plus', subtype: 'crossover' },
          { name: 'Boshqa model', subtype: 'sedan' },
        ],
      },
    ],
  },
  {
    slug: 'special',
    name_uz: 'Maxsus texnika',
    name_ru: 'Спецтехника',
    icon: 'tractor',
    sort_order: 2,
    specs: [
      {
        field_key: 'equipment_type',
        label_uz: 'Texnika turi',
        label_ru: 'Тип спецтехники',
        field_type: 'select',
        options: [
          { value: 'excavator', label_uz: 'Ekskavatorlar', label_ru: 'Экскаваторы' },
          { value: 'bulldozer', label_uz: 'Buldozerlar', label_ru: 'Бульдозеры' },
          { value: 'crane', label_uz: 'Kranlar', label_ru: 'Краны' },
          { value: 'tractor', label_uz: 'Traktorlar', label_ru: 'Тракторы' },
          { value: 'loader', label_uz: 'Yuklagichlar (Pogruzchik)', label_ru: 'Погрузчики' },
          { value: 'road_roller', label_uz: "Yo'l katoklari", label_ru: 'Дорожные катки' },
          { value: 'grader', label_uz: 'Greyderlar', label_ru: 'Грейдеры' },
          { value: 'dump_truck', label_uz: 'Samosvallar', label_ru: 'Самосвалы' },
          { value: 'agricultural', label_uz: "Qishloq xo'jaligi texnikasi", label_ru: 'Сельхозтехника' },
          { value: 'concrete_mixer', label_uz: 'Beton aralashtirgichlar', label_ru: 'Автобетоносмесители' },
          { value: 'forklift', label_uz: 'Avtokaralar (Forklift)', label_ru: 'Вилочные погрузчики' },
          { value: 'other', label_uz: 'Boshqa maxsus texnika', label_ru: 'Другая спецтехника' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'working_hours',
        label_uz: 'Ishlagan soati',
        label_ru: 'Наработка',
        field_type: 'number',
        unit_uz: 'moto-soat',
        unit_ru: 'моточасов',
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'engine_power',
        label_uz: 'Dvigatel quvvati',
        label_ru: 'Мощность двигателя',
        field_type: 'number',
        unit_uz: 'ot kuchi',
        unit_ru: 'л.с.',
        is_required: 0,
        is_filterable: 1,
        sort_order: 3,
      },
      {
        field_key: 'operating_weight',
        label_uz: "Ishchi og'irligi",
        label_ru: 'Эксплуатационная масса',
        field_type: 'number',
        unit_uz: 'tonna',
        unit_ru: 'тонн',
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
      {
        field_key: 'lifting_capacity',
        label_uz: "Yuk ko'tarish qobiliyati",
        label_ru: 'Грузоподъёмность',
        field_type: 'number',
        unit_uz: 'tonna',
        unit_ru: 'тонн',
        is_required: 0,
        is_filterable: 1,
        sort_order: 5,
      },
    ],
    brands: [
      {
        name: 'Caterpillar',
        country: 'USA',
        popular: 1,
        models: [
          { name: 'CAT 320 Excavator', subtype: 'excavator' },
          { name: 'CAT 336 Excavator', subtype: 'excavator' },
          { name: 'CAT 950 Loader', subtype: 'loader' },
          { name: 'CAT 966 Loader', subtype: 'loader' },
          { name: 'CAT D6 Bulldozer', subtype: 'bulldozer' },
          { name: 'CAT 140 Grader', subtype: 'grader' },
          { name: 'CAT CS56 Road Roller', subtype: 'road_roller' },
          { name: 'CAT Forklift', subtype: 'forklift' },
        ],
      },
      {
        name: 'Komatsu',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'PC200-8 Excavator', subtype: 'excavator' },
          { name: 'PC300 Excavator', subtype: 'excavator' },
          { name: 'D65 Bulldozer', subtype: 'bulldozer' },
          { name: 'WA380 Loader', subtype: 'loader' },
          { name: 'GD675 Grader', subtype: 'grader' },
          { name: 'HD785 Dump Truck', subtype: 'dump_truck' },
        ],
      },
      {
        name: 'JCB',
        country: 'United Kingdom',
        popular: 1,
        models: [
          { name: '3CX Loader', subtype: 'loader' },
          { name: '4CX Backhoe Loader', subtype: 'loader' },
          { name: 'JS220 Excavator', subtype: 'excavator' },
          { name: '540-170 Telehandler', subtype: 'forklift' },
          { name: 'VM115 Road Roller', subtype: 'road_roller' },
        ],
      },
      {
        name: 'XCMG',
        country: 'China',
        popular: 1,
        models: [
          { name: 'QY25K5 Crane', subtype: 'crane' },
          { name: 'QY50KA Crane', subtype: 'crane' },
          { name: 'LW500FN Loader', subtype: 'loader' },
          { name: 'XE215C Excavator', subtype: 'excavator' },
          { name: 'GR180 Grader', subtype: 'grader' },
          { name: 'XS143J Road Roller', subtype: 'road_roller' },
        ],
      },
      {
        name: 'SANY',
        country: 'China',
        popular: 1,
        models: [
          { name: 'SY215C Excavator', subtype: 'excavator' },
          { name: 'SY365H Excavator', subtype: 'excavator' },
          { name: 'STC250 Crane', subtype: 'crane' },
          { name: 'SY412 Concrete Mixer', subtype: 'concrete_mixer' },
          { name: 'SW955K Loader', subtype: 'loader' },
        ],
      },
      {
        name: 'Hyundai',
        country: 'South Korea',
        popular: 1,
        models: [
          { name: 'R220LC-9S Excavator', subtype: 'excavator' },
          { name: 'HX300L Excavator', subtype: 'excavator' },
          { name: 'HL760-9S Loader', subtype: 'loader' },
          { name: '30D-9 Forklift', subtype: 'forklift' },
        ],
      },
      {
        name: 'Volvo',
        country: 'Sweden',
        popular: 1,
        models: [
          { name: 'EC220D Excavator', subtype: 'excavator' },
          { name: 'EC380D Excavator', subtype: 'excavator' },
          { name: 'L120H Wheel Loader', subtype: 'loader' },
          { name: 'A40G Articulated Dump', subtype: 'dump_truck' },
          { name: 'SD115 Road Roller', subtype: 'road_roller' },
        ],
      },
      {
        name: 'John Deere',
        country: 'USA',
        popular: 1,
        models: [
          { name: '6155M Tractor', subtype: 'tractor' },
          { name: '8R 340 Tractor', subtype: 'tractor' },
          { name: 'S770 Combine Harvester', subtype: 'agricultural' },
          { name: '310SL Backhoe Loader', subtype: 'loader' },
        ],
      },
      {
        name: 'MTZ',
        country: 'Belarus',
        popular: 1,
        models: [
          { name: 'Belarus 82.1 Tractor', subtype: 'tractor' },
          { name: 'Belarus 1221.2 Tractor', subtype: 'tractor' },
          { name: 'Belarus 1523 Tractor', subtype: 'tractor' },
          { name: 'MTZ 80X Cotton Tractor', subtype: 'agricultural' },
        ],
      },
      {
        name: 'Other brands',
        country: 'International',
        popular: 0,
        models: [
          { name: 'Excavators', subtype: 'excavator' },
          { name: 'Bulldozers', subtype: 'bulldozer' },
          { name: 'Cranes', subtype: 'crane' },
          { name: 'Tractors', subtype: 'tractor' },
          { name: 'Loaders', subtype: 'loader' },
          { name: 'Road rollers', subtype: 'road_roller' },
          { name: 'Graders', subtype: 'grader' },
          { name: 'Dump trucks', subtype: 'dump_truck' },
          { name: 'Agricultural machinery', subtype: 'agricultural' },
          { name: 'Concrete mixers', subtype: 'concrete_mixer' },
          { name: 'Forklifts', subtype: 'forklift' },
          { name: 'Other special equipment', subtype: 'other' },
        ],
      },
    ],
  },
  {
    slug: 'moto',
    name_uz: 'Skuter va mototsikllar',
    name_ru: 'Скутеры и мотоциклы',
    icon: 'bike',
    sort_order: 3,
    specs: [
      {
        field_key: 'moto_type',
        label_uz: 'Mototransport turi',
        label_ru: 'Тип мототехники',
        field_type: 'select',
        options: [
          { value: 'scooter', label_uz: 'Skuter', label_ru: 'Скутеры' },
          { value: 'motorcycle', label_uz: 'Mototsikl', label_ru: 'Мотоциклы' },
          { value: 'electric_scooter', label_uz: 'Elektro skuter', label_ru: 'Электроскутеры' },
          { value: 'moped', label_uz: 'Moped', label_ru: 'Мопеды' },
          { value: 'atv', label_uz: 'ATV', label_ru: 'ATV' },
          { value: 'quad_bike', label_uz: 'Kvadrotsikl', label_ru: 'Квадроциклы' },
          { value: 'electric_motorcycle', label_uz: 'Elektro mototsikl', label_ru: 'Электромотоциклы' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'engine_capacity',
        label_uz: 'Dvigatel hajmi',
        label_ru: 'Объём двигателя',
        field_type: 'number',
        unit_uz: 'cc',
        unit_ru: 'куб.см',
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'max_speed',
        label_uz: 'Maksimal tezlik',
        label_ru: 'Макс. скорость',
        field_type: 'number',
        unit_uz: 'km/soat',
        unit_ru: 'км/ч',
        is_required: 0,
        is_filterable: 1,
        sort_order: 3,
      },
      {
        field_key: 'fuel_or_battery',
        label_uz: "Yoqilg'i / Batareya",
        label_ru: 'Топливо / Батарея',
        field_type: 'select',
        options: [
          { value: 'petrol', label_uz: 'Benzin', label_ru: 'Бензин' },
          { value: 'electric', label_uz: 'Elektro batareya', label_ru: 'Электробатарея' },
          { value: 'hybrid', label_uz: 'Gibrid', label_ru: 'Гибрид' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
    ],
    brands: [
      {
        name: 'Honda',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'PCX 160 Scooter', subtype: 'scooter' },
          { name: 'Dio 110 Scooter', subtype: 'scooter' },
          { name: 'CBR600RR', subtype: 'motorcycle' },
          { name: 'Africa Twin CRF1100L', subtype: 'motorcycle' },
          { name: 'Super Cub C125 Moped', subtype: 'moped' },
          { name: 'FourTrax Rancher ATV', subtype: 'atv' },
        ],
      },
      {
        name: 'Yamaha',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'NMAX 155', subtype: 'scooter' },
          { name: 'XMAX 300', subtype: 'scooter' },
          { name: 'YZF-R1', subtype: 'motorcycle' },
          { name: 'MT-07', subtype: 'motorcycle' },
          { name: 'Grizzly 700 ATV', subtype: 'atv' },
          { name: 'Raptor 700 Quad Bike', subtype: 'quad_bike' },
        ],
      },
      {
        name: 'Suzuki',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'Burgman 400 Scooter', subtype: 'scooter' },
          { name: 'GSX-R750', subtype: 'motorcycle' },
          { name: 'Hayabusa', subtype: 'motorcycle' },
          { name: 'V-Strom 650', subtype: 'motorcycle' },
          { name: 'KingQuad 750', subtype: 'quad_bike' },
        ],
      },
      {
        name: 'BMW Motorrad',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'R 1250 GS', subtype: 'motorcycle' },
          { name: 'S 1000 RR', subtype: 'motorcycle' },
          { name: 'C 400 GT Scooter', subtype: 'scooter' },
          { name: 'CE 04 Electric', subtype: 'electric_motorcycle' },
        ],
      },
      {
        name: 'Kawasaki',
        country: 'Japan',
        popular: 1,
        models: [
          { name: 'Ninja ZX-6R', subtype: 'motorcycle' },
          { name: 'Z900', subtype: 'motorcycle' },
          { name: 'Versys 650', subtype: 'motorcycle' },
          { name: 'Brute Force 750 ATV', subtype: 'atv' },
        ],
      },
      {
        name: 'Vespa',
        country: 'Italy',
        popular: 1,
        models: [
          { name: 'Primavera 150', subtype: 'scooter' },
          { name: 'GTS 300', subtype: 'scooter' },
          { name: 'Sprint 150', subtype: 'scooter' },
          { name: 'Elettrica', subtype: 'electric_scooter' },
        ],
      },
      {
        name: 'Segway',
        country: 'China / USA',
        popular: 1,
        models: [
          { name: 'E110S Electric Scooter', subtype: 'electric_scooter' },
          { name: 'Ninebot MAX G2', subtype: 'electric_scooter' },
          { name: 'GT2 SuperScooter', subtype: 'electric_scooter' },
          { name: 'XYBER Electric Bike', subtype: 'electric_motorcycle' },
          { name: 'Snarler AT6 ATV', subtype: 'atv' },
        ],
      },
      {
        name: 'Other brands',
        country: 'International',
        popular: 0,
        models: [
          { name: 'Scooter 150cc', subtype: 'scooter' },
          { name: 'Moped 110cc', subtype: 'moped' },
          { name: 'Motorcycle 250cc', subtype: 'motorcycle' },
          { name: 'Electric Scooter', subtype: 'electric_scooter' },
          { name: 'Electric Motorcycle', subtype: 'electric_motorcycle' },
          { name: 'ATV / Quad Bike', subtype: 'quad_bike' },
        ],
      },
    ],
  },
  {
    slug: 'trucks',
    name_uz: 'Yuk mashinalari',
    name_ru: 'Грузовые автомобили',
    icon: 'truck',
    sort_order: 4,
    specs: [
      {
        field_key: 'truck_type',
        label_uz: 'Yuk mashinasi turi',
        label_ru: 'Тип грузовика',
        field_type: 'select',
        options: [
          { value: 'heavy_truck', label_uz: "Og'ir yuk mashinalari", label_ru: 'Тяжёлые грузовики' },
          { value: 'cargo_truck', label_uz: 'Yuk furgon / Bortli', label_ru: 'Грузовые фургоны' },
          { value: 'tractor_unit', label_uz: 'Tyagach (Shatakchi)', label_ru: 'Седельные тягачи' },
          { value: 'refrigerated', label_uz: 'Refrijerator (Muzlatkichli)', label_ru: 'Рефрижераторы' },
          { value: 'flatbed', label_uz: 'Bortli platforma', label_ru: 'Бортовые грузовики' },
          { value: 'dump_truck', label_uz: 'Samosval', label_ru: 'Самосвалы' },
          { value: 'tank_truck', label_uz: 'Sisterna', label_ru: 'Автоцистерны' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'load_capacity',
        label_uz: "Yuk ko'tarish quvvati",
        label_ru: 'Грузоподъёмность',
        field_type: 'number',
        unit_uz: 'tonna',
        unit_ru: 'тонн',
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'axle_config',
        label_uz: "O'qlar formulasi",
        label_ru: 'Колёсная формула',
        field_type: 'select',
        options: [
          { value: '4x2', label_uz: '4x2', label_ru: '4x2' },
          { value: '4x4', label_uz: '4x4', label_ru: '4x4' },
          { value: '6x2', label_uz: '6x2', label_ru: '6x2' },
          { value: '6x4', label_uz: '6x4', label_ru: '6x4' },
          { value: '6x6', label_uz: '6x6', label_ru: '6x6' },
          { value: '8x4', label_uz: '8x4', label_ru: '8x4' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 3,
      },
      {
        field_key: 'engine',
        label_uz: 'Dvigatel',
        label_ru: 'Двигатель',
        field_type: 'text',
        unit_uz: '',
        unit_ru: '',
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
      {
        field_key: 'fuel_type',
        label_uz: "Yoqilg'i turi",
        label_ru: 'Тип топлива',
        field_type: 'select',
        options: [
          { value: 'diesel', label_uz: 'Dizel', label_ru: 'Дизель' },
          { value: 'methane', label_uz: 'Metan (CNG/LNG)', label_ru: 'Метан (CNG/LNG)' },
          { value: 'petrol', label_uz: 'Benzin', label_ru: 'Бензин' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 5,
      },
    ],
    brands: [
      {
        name: 'MAN',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'TGX 18.440 Tractor', subtype: 'tractor_unit' },
          { name: 'TGS 33.400 Dump', subtype: 'dump_truck' },
          { name: 'TGL 12.250 Cargo', subtype: 'cargo_truck' },
          { name: 'TGM 18.290 Refrigerated', subtype: 'refrigerated' },
          { name: 'CLA 26.280 Flatbed', subtype: 'flatbed' },
        ],
      },
      {
        name: 'Mercedes-Benz',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'Actros 1845 Tractor', subtype: 'tractor_unit' },
          { name: 'Arocs 3340 Dump', subtype: 'dump_truck' },
          { name: 'Atego 1218 Cargo', subtype: 'cargo_truck' },
          { name: 'Axor 1840 Refrigerated', subtype: 'refrigerated' },
        ],
      },
      {
        name: 'Volvo',
        country: 'Sweden',
        popular: 1,
        models: [
          { name: 'FH 460 Tractor', subtype: 'tractor_unit' },
          { name: 'FH16 750 Heavy', subtype: 'heavy_truck' },
          { name: 'FMX 420 Dump', subtype: 'dump_truck' },
          { name: 'FL 240 Cargo', subtype: 'cargo_truck' },
        ],
      },
      {
        name: 'Scania',
        country: 'Sweden',
        popular: 1,
        models: [
          { name: 'R 450 Tractor', subtype: 'tractor_unit' },
          { name: 'S 500 Tractor', subtype: 'tractor_unit' },
          { name: 'G 410 Cargo', subtype: 'cargo_truck' },
          { name: 'XT 8x4 Dump', subtype: 'dump_truck' },
        ],
      },
      {
        name: 'DAF',
        country: 'Netherlands',
        popular: 1,
        models: [
          { name: 'XF 480 Tractor', subtype: 'tractor_unit' },
          { name: 'XG+ 530 Tractor', subtype: 'tractor_unit' },
          { name: 'CF 450 Refrigerated', subtype: 'refrigerated' },
          { name: 'LF 210 Cargo', subtype: 'cargo_truck' },
        ],
      },
      {
        name: 'Howo',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Sinotruk TX 6x4 Dump', subtype: 'dump_truck' },
          { name: 'T7H 440 Tractor', subtype: 'tractor_unit' },
          { name: 'A7 Flatbed Truck', subtype: 'flatbed' },
          { name: 'Howo Tank Truck', subtype: 'tank_truck' },
        ],
      },
      {
        name: 'Shacman',
        country: 'China',
        popular: 1,
        models: [
          { name: 'X3000 6x4 Tractor', subtype: 'tractor_unit' },
          { name: 'F3000 6x4 Dump', subtype: 'dump_truck' },
          { name: 'F3000 8x4 Heavy', subtype: 'heavy_truck' },
          { name: 'H3000 Cargo', subtype: 'cargo_truck' },
        ],
      },
      {
        name: 'KamAZ',
        country: 'Russia',
        popular: 1,
        models: [
          { name: '54901 Tractor', subtype: 'tractor_unit' },
          { name: '6520 Dump Truck', subtype: 'dump_truck' },
          { name: '65115 Flatbed', subtype: 'flatbed' },
          { name: '43118 Tank Truck', subtype: 'tank_truck' },
        ],
      },
    ],
  },
  {
    slug: 'buses',
    name_uz: 'Avtobuslar',
    name_ru: 'Автобусы',
    icon: 'bus',
    sort_order: 5,
    specs: [
      {
        field_key: 'bus_type',
        label_uz: 'Avtobus turi',
        label_ru: 'Тип автобуса',
        field_type: 'select',
        options: [
          { value: 'city_bus', label_uz: 'Shahar avtobusi', label_ru: 'Городские автобусы' },
          { value: 'tourist_bus', label_uz: 'Sayyohlik avtobusi', label_ru: 'Туристические автобусы' },
          { value: 'minibus', label_uz: 'Mikroavtobus', label_ru: 'Микроавтобусы' },
          { value: 'passenger_van', label_uz: "Yo'lovchi furgon", label_ru: 'Пассажирские фургоны' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'seat_capacity',
        label_uz: "O'rindiqlar soni",
        label_ru: 'Количество мест',
        field_type: 'number',
        unit_uz: "o'rin",
        unit_ru: 'мест',
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'engine',
        label_uz: 'Dvigatel',
        label_ru: 'Двигатель',
        field_type: 'text',
        unit_uz: '',
        unit_ru: '',
        is_required: 0,
        is_filterable: 0,
        sort_order: 3,
      },
      {
        field_key: 'fuel_type',
        label_uz: "Yoqilg'i turi",
        label_ru: 'Тип топлива',
        field_type: 'select',
        options: [
          { value: 'diesel', label_uz: 'Dizel', label_ru: 'Дизель' },
          { value: 'methane', label_uz: 'Metan (CNG)', label_ru: 'Метан (CNG)' },
          { value: 'electric', label_uz: 'Elektro', label_ru: 'Электро' },
          { value: 'petrol', label_uz: 'Benzin', label_ru: 'Бензин' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
      {
        field_key: 'transmission',
        label_uz: 'Uzatmalar qutisi',
        label_ru: 'Коробка передач',
        field_type: 'select',
        options: [
          { value: 'manual', label_uz: 'Mexanika', label_ru: 'Механика' },
          { value: 'automatic', label_uz: 'Avtomat', label_ru: 'Автомат' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 5,
      },
    ],
    brands: [
      {
        name: 'Isuzu',
        country: 'Japan / Uzbekistan',
        popular: 1,
        models: [
          { name: 'HC40 City Bus', subtype: 'city_bus' },
          { name: 'HD50 Tourist Bus', subtype: 'tourist_bus' },
          { name: 'Novo Ultra', subtype: 'minibus' },
          { name: 'SamAuto LE60', subtype: 'city_bus' },
        ],
      },
      {
        name: 'Yutong',
        country: 'China',
        popular: 1,
        models: [
          { name: 'ZK6128H Tourist Bus', subtype: 'tourist_bus' },
          { name: 'ZK6890H Tourist', subtype: 'tourist_bus' },
          { name: 'ZK6118HGA City Bus', subtype: 'city_bus' },
          { name: 'E12 Electric Bus', subtype: 'city_bus' },
        ],
      },
      {
        name: 'Higer',
        country: 'China',
        popular: 1,
        models: [
          { name: 'KLQ6122B Tourist', subtype: 'tourist_bus' },
          { name: 'KLQ6885Q', subtype: 'tourist_bus' },
          { name: 'KLQ6109G City Bus', subtype: 'city_bus' },
        ],
      },
      {
        name: 'Mercedes-Benz',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'Sprinter 516 Minibus', subtype: 'minibus' },
          { name: 'Vito Tourer Van', subtype: 'passenger_van' },
          { name: 'Tourismo 16 RHD', subtype: 'tourist_bus' },
          { name: 'Conecto City Bus', subtype: 'city_bus' },
        ],
      },
      {
        name: 'Hyundai',
        country: 'South Korea',
        popular: 1,
        models: [
          { name: 'County Minibus', subtype: 'minibus' },
          { name: 'Universe Luxury', subtype: 'tourist_bus' },
          { name: 'H350 Solati', subtype: 'minibus' },
          { name: 'Staria 11-Seat Van', subtype: 'passenger_van' },
        ],
      },
      {
        name: 'Volkswagen',
        country: 'Germany',
        popular: 1,
        models: [
          { name: 'Crafter Minibus', subtype: 'minibus' },
          { name: 'Caravelle Van', subtype: 'passenger_van' },
          { name: 'Transporter Kombi', subtype: 'passenger_van' },
        ],
      },
      {
        name: 'GAZ',
        country: 'Russia',
        popular: 0,
        models: [
          { name: 'Gazelle Next Cityline', subtype: 'minibus' },
          { name: 'Gazelle NN Van', subtype: 'passenger_van' },
          { name: 'Vector Next', subtype: 'city_bus' },
        ],
      },
      {
        name: 'Other brands',
        country: 'International',
        popular: 0,
        models: [
          { name: 'City Bus', subtype: 'city_bus' },
          { name: 'Tourist Bus', subtype: 'tourist_bus' },
          { name: 'Minibus', subtype: 'minibus' },
          { name: 'Passenger Van', subtype: 'passenger_van' },
        ],
      },
    ],
  },
  {
    slug: 'electric',
    name_uz: 'Elektromobillar',
    name_ru: 'Электромобили',
    icon: 'zap',
    sort_order: 6,
    specs: [
      {
        field_key: 'ev_type',
        label_uz: 'Elektrotransport turi',
        label_ru: 'Тип электротранспорта',
        field_type: 'select',
        options: [
          { value: 'electric_car', label_uz: 'Elektromobil (BEV)', label_ru: 'Электромобили (BEV)' },
          { value: 'hybrid_vehicle', label_uz: 'Gibrid (PHEV/EREV)', label_ru: 'Гибридные авто (PHEV/EREV)' },
          { value: 'electric_motorcycle', label_uz: 'Elektro mototsikl', label_ru: 'Электромотоциклы' },
          { value: 'electric_scooter', label_uz: 'Elektro skuter', label_ru: 'Электроскутеры' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 1,
      },
      {
        field_key: 'battery_kwh',
        label_uz: "Batareya sig'imi",
        label_ru: 'Ёмкость батареи',
        field_type: 'number',
        unit_uz: 'kWh',
        unit_ru: 'кВт·ч',
        is_required: 0,
        is_filterable: 1,
        sort_order: 2,
      },
      {
        field_key: 'range_km',
        label_uz: 'Yurish zaxirasi',
        label_ru: 'Запас хода',
        field_type: 'number',
        unit_uz: 'km',
        unit_ru: 'км',
        is_required: 0,
        is_filterable: 1,
        sort_order: 3,
      },
      {
        field_key: 'charging_port',
        label_uz: 'Quvvatlash porti',
        label_ru: 'Разъём зарядки',
        field_type: 'select',
        options: [
          { value: 'gbt', label_uz: 'GB/T (Tezkor)', label_ru: 'GB/T' },
          { value: 'ccs2', label_uz: 'CCS2', label_ru: 'CCS2' },
          { value: 'type2', label_uz: 'Type 2', label_ru: 'Type 2' },
          { value: '220v', label_uz: '220V Oddiy rozetka', label_ru: '220В Бытовая розетка' },
        ],
        is_required: 0,
        is_filterable: 1,
        sort_order: 4,
      },
      {
        field_key: 'power_kw',
        label_uz: 'Elektr motor quvvati',
        label_ru: 'Мощность электромотора',
        field_type: 'number',
        unit_uz: 'ot kuchi',
        unit_ru: 'л.с.',
        is_required: 0,
        is_filterable: 0,
        sort_order: 5,
      },
    ],
    brands: [
      {
        name: 'BYD',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Seagull EV', subtype: 'electric_car' },
          { name: 'Dolphin EV', subtype: 'electric_car' },
          { name: 'Song Plus EV', subtype: 'electric_car' },
          { name: 'Song Plus DM-i', subtype: 'hybrid_vehicle' },
          { name: 'Yuan Up EV', subtype: 'electric_car' },
          { name: 'Han EV', subtype: 'electric_car' },
          { name: 'Seal EV', subtype: 'electric_car' },
          { name: 'Chazor DM-i', subtype: 'hybrid_vehicle' },
        ],
      },
      {
        name: 'Zeekr',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Zeekr 001', subtype: 'electric_car' },
          { name: 'Zeekr X', subtype: 'electric_car' },
          { name: 'Zeekr 007', subtype: 'electric_car' },
          { name: 'Zeekr 009', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Tesla',
        country: 'USA',
        popular: 1,
        models: [
          { name: 'Model 3', subtype: 'electric_car' },
          { name: 'Model Y', subtype: 'electric_car' },
          { name: 'Model S', subtype: 'electric_car' },
          { name: 'Model X', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Li Auto',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Li L6', subtype: 'hybrid_vehicle' },
          { name: 'Li L7', subtype: 'hybrid_vehicle' },
          { name: 'Li L8', subtype: 'hybrid_vehicle' },
          { name: 'Li L9', subtype: 'hybrid_vehicle' },
          { name: 'Li Mega EV', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Changan',
        country: 'China',
        popular: 1,
        models: [
          { name: 'Deepal S7 EV', subtype: 'electric_car' },
          { name: 'Deepal S7 EREV', subtype: 'hybrid_vehicle' },
          { name: 'Deepal SL03', subtype: 'electric_car' },
          { name: 'Qiyuan A07', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Leapmotor',
        country: 'China',
        popular: 1,
        models: [
          { name: 'C11 EV', subtype: 'electric_car' },
          { name: 'C10 EREV', subtype: 'hybrid_vehicle' },
          { name: 'T03 EV', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Chevrolet',
        country: 'USA / China',
        popular: 1,
        models: [
          { name: 'Menlo EV', subtype: 'electric_car' },
          { name: 'Equinox EV', subtype: 'electric_car' },
          { name: 'Bolt EUV', subtype: 'electric_car' },
        ],
      },
      {
        name: 'Segway',
        country: 'China / USA',
        popular: 1,
        models: [
          { name: 'GT2 Electric Scooter', subtype: 'electric_scooter' },
          { name: 'E110S Electric Scooter', subtype: 'electric_scooter' },
          { name: 'XYBER Electric Motorcycle', subtype: 'electric_motorcycle' },
        ],
      },
      {
        name: 'NIU',
        country: 'China',
        popular: 0,
        models: [
          { name: 'NQi GTS Electric Scooter', subtype: 'electric_scooter' },
          { name: 'RQi Sport Electric Moto', subtype: 'electric_motorcycle' },
        ],
      },
      {
        name: 'Other brands',
        country: 'International',
        popular: 0,
        models: [
          { name: 'Aion Y Plus EV', subtype: 'electric_car' },
          { name: 'Hongqi E-HS9', subtype: 'electric_car' },
          { name: 'Volkswagen ID.4', subtype: 'electric_car' },
          { name: 'Electric Motorcycle', subtype: 'electric_motorcycle' },
          { name: 'Electric Scooter', subtype: 'electric_scooter' },
          { name: 'Hybrid Vehicle', subtype: 'hybrid_vehicle' },
        ],
      },
    ],
  },
];

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL,
      telegram TEXT NOT NULL DEFAULT '',
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      account_type TEXT NOT NULL DEFAULT 'private',
      region TEXT NOT NULL,
      verified INTEGER NOT NULL DEFAULT 0,
      banned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicle_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name_uz TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'car',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS category_specifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL REFERENCES vehicle_categories(id) ON DELETE CASCADE,
      field_key TEXT NOT NULL,
      label_uz TEXT NOT NULL,
      label_ru TEXT NOT NULL,
      field_type TEXT NOT NULL DEFAULT 'text',
      unit_uz TEXT NOT NULL DEFAULT '',
      unit_ru TEXT NOT NULL DEFAULT '',
      options_json TEXT NOT NULL DEFAULT '[]',
      is_required INTEGER NOT NULL DEFAULT 0,
      is_filterable INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      UNIQUE(category_id, field_key)
    );

    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL DEFAULT 1 REFERENCES vehicle_categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      popular INTEGER NOT NULL DEFAULT 0,
      UNIQUE(category_id, name)
    );

    CREATE TABLE IF NOT EXISTS models (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      body_type TEXT NOT NULL,
      UNIQUE(brand_id, name)
    );

    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      seller_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id INTEGER NOT NULL DEFAULT 1,
      category_slug TEXT NOT NULL DEFAULT 'passenger',
      brand_id INTEGER,
      model_id INTEGER,
      title TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      price_uzs INTEGER NOT NULL,
      mileage_km INTEGER NOT NULL,
      region TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT '',
      contact_phone TEXT NOT NULL DEFAULT '',
      fuel_type TEXT NOT NULL,
      transmission TEXT NOT NULL,
      body_type TEXT NOT NULL,
      color TEXT NOT NULL,
      engine_volume TEXT NOT NULL,
      horsepower INTEGER NOT NULL,
      drivetrain TEXT NOT NULL,
      condition TEXT NOT NULL,
      owners_count INTEGER NOT NULL DEFAULT 1,
      vin TEXT DEFAULT '',
      specs_json TEXT NOT NULL DEFAULT '{}',
      inspection_json TEXT NOT NULL DEFAULT '{}',
      description_uz TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      images_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'approved',
      is_premium INTEGER NOT NULL DEFAULT 0,
      is_recommended INTEGER NOT NULL DEFAULT 0,
      views_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, listing_id)
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title_uz TEXT NOT NULL,
      title_ru TEXT NOT NULL,
      body_uz TEXT NOT NULL,
      body_ru TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  ensureSchemaUpgrades();
  syncMultiCategoryCatalog();
  purgeDemoDataOnce();
}

function purgeDemoDataOnce(): void {
  const purged = db.prepare("SELECT value FROM app_settings WHERE key = 'purge_demo_listings_v8'").get() as
    | { value: string }
    | undefined;
  if (purged?.value === '1') return;

  const tx = db.transaction(() => {
    const demoEmails = [
      'sales@tashkentplaza.uz',
      'info@orient-ev.uz',
      'fleet@uztexnika.uz',
      'azizbek.k@example.uz',
      'trans@samlogistics.uz',
      'moto@ferganadrive.uz',
      'test_1796394372083@haoavto.uz',
      'verify_1796395028799@haoavto.uz',
    ];
    const placeholders = demoEmails.map(() => '?').join(',');
    // Delete listings owned by seeded demo/placeholder accounts, then remove those accounts
    db.prepare(
      `DELETE FROM listings WHERE seller_id IN (SELECT id FROM users WHERE password_hash IS NULL OR email IN (${placeholders}))`
    ).run(...demoEmails);
    db.prepare(`DELETE FROM users WHERE password_hash IS NULL OR email IN (${placeholders})`).run(...demoEmails);
    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('purge_demo_listings_v8', '1')").run();
  });

  tx();
}

function ensureSchemaUpgrades(): void {
  // Ensure categories exist before migrating brands FK
  const catCount = db.prepare('SELECT COUNT(*) as cnt FROM vehicle_categories').get() as { cnt: number };
  if (catCount.cnt === 0) {
    const insertCat = db.prepare(
      'INSERT INTO vehicle_categories (slug, name_uz, name_ru, icon, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    const tx = db.transaction(() => {
      for (const c of MULTI_CATEGORY_CATALOG) {
        insertCat.run(c.slug, c.name_uz, c.name_ru, c.icon, c.sort_order);
      }
    });
    tx();
  }

  // Upgrade legacy brands table (name UNIQUE -> category_id + UNIQUE(category_id, name))
  const brandCols = db.prepare('PRAGMA table_info(brands)').all() as { name: string }[];
  if (!brandCols.some((c) => c.name === 'category_id')) {
    const passengerCat = db.prepare("SELECT id FROM vehicle_categories WHERE slug = 'passenger'").get() as
      | { id: number }
      | undefined;
    const defaultCatId = passengerCat?.id ?? 1;

    db.pragma('foreign_keys = OFF');
    try {
      db.exec(`
        CREATE TABLE brands_v3 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          category_id INTEGER NOT NULL DEFAULT ${defaultCatId} REFERENCES vehicle_categories(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          country TEXT NOT NULL,
          popular INTEGER NOT NULL DEFAULT 0,
          UNIQUE(category_id, name)
        );
        INSERT INTO brands_v3 (id, category_id, name, country, popular)
        SELECT id, ${defaultCatId}, name, country, popular FROM brands;
        DROP TABLE brands;
        ALTER TABLE brands_v3 RENAME TO brands;
      `);
    } finally {
      db.pragma('foreign_keys = ON');
    }
  }

  // Upgrade users table with telegram handle
  const userCols = db.prepare('PRAGMA table_info(users)').all() as { name: string }[];
  if (!userCols.some((c) => c.name === 'telegram')) {
    db.exec("ALTER TABLE users ADD COLUMN telegram TEXT NOT NULL DEFAULT ''");
  }

  // Upgrade legacy listings table columns
  const listingCols = db.prepare('PRAGMA table_info(listings)').all() as { name: string }[];
  const colNames = new Set(listingCols.map((c) => c.name));
  if (!colNames.has('category_id')) {
    db.exec('ALTER TABLE listings ADD COLUMN category_id INTEGER NOT NULL DEFAULT 1');
  }
  if (!colNames.has('category_slug')) {
    db.exec("ALTER TABLE listings ADD COLUMN category_slug TEXT NOT NULL DEFAULT 'passenger'");
  }
  if (!colNames.has('brand_id')) {
    db.exec('ALTER TABLE listings ADD COLUMN brand_id INTEGER');
  }
  if (!colNames.has('model_id')) {
    db.exec('ALTER TABLE listings ADD COLUMN model_id INTEGER');
  }
  if (!colNames.has('specs_json')) {
    db.exec("ALTER TABLE listings ADD COLUMN specs_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!colNames.has('inspection_json')) {
    db.exec("ALTER TABLE listings ADD COLUMN inspection_json TEXT NOT NULL DEFAULT '{}'");
  }
  if (!colNames.has('city')) {
    db.exec("ALTER TABLE listings ADD COLUMN city TEXT NOT NULL DEFAULT ''");
  }
  if (!colNames.has('contact_phone')) {
    db.exec("ALTER TABLE listings ADD COLUMN contact_phone TEXT NOT NULL DEFAULT ''");
  }
}

function seedUsersIfEmpty(): void {
  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (userCount.cnt === 0) {
    const now = new Date().toISOString();
    const insertUser = db.prepare(
      `INSERT INTO users (name, email, phone, telegram, password_hash, role, account_type, region, verified, banned, created_at)
       VALUES (?, ?, ?, ?, NULL, 'user', ?, ?, ?, 0, ?)`
    );

    const tx = db.transaction(() => {
      insertUser.run('Tashkent Auto Plaza', 'sales@tashkentplaza.uz', '+998 71 205 44 00', 'tashkentautoplaza', 'dealer', 'Toshkent shahri', 1, now);
      insertUser.run('Orient EV Center', 'info@orient-ev.uz', '+998 90 945 12 00', 'orientev_uz', 'dealer', 'Toshkent shahri', 1, now);
      insertUser.run('UzTexnika Heavy Fleet', 'fleet@uztexnika.uz', '+998 71 288 30 00', 'uztexnika_fleet', 'dealer', 'Toshkent viloyati', 1, now);
      insertUser.run('Azizbek Karimov', 'azizbek.k@example.uz', '+998 93 512 44 18', 'azizbek_karimov', 'private', 'Toshkent shahri', 1, now);
      insertUser.run('Samarkand Trans Logistics', 'trans@samlogistics.uz', '+998 66 233 88 99', 'samtrans_uz', 'dealer', 'Samarqand', 1, now);
      insertUser.run('Fergana Moto & Drive', 'moto@ferganadrive.uz', '+998 73 244 19 10', 'ferganamoto', 'dealer', "Farg'ona", 1, now);
    });
    tx();
  }
}

function syncMultiCategoryCatalog(): void {
  const syncedV4 = db.prepare("SELECT value FROM app_settings WHERE key = 'catalog_v4_mobile_labels'").get() as
    | { value: string }
    | undefined;

  const synced = db.prepare("SELECT value FROM app_settings WHERE key = 'catalog_v3_multicategory'").get() as
    | { value: string }
    | undefined;
  if (synced?.value === '1') {
    if (syncedV4?.value !== '1') {
      const txV4 = db.transaction(() => {
        db.prepare("UPDATE vehicle_categories SET name_uz = 'Skuter va mototsikllar', name_ru = 'Скутеры и мотоциклы' WHERE slug = 'moto'").run();
        db.prepare("UPDATE vehicle_categories SET name_uz = 'Avtobuslar', name_ru = 'Автобусы' WHERE slug = 'buses'").run();

        const tgMap: Record<string, string> = {
          'sales@tashkentplaza.uz': 'tashkentautoplaza',
          'info@orient-ev.uz': 'orientev_uz',
          'fleet@uztexnika.uz': 'uztexnika_fleet',
          'azizbek.k@example.uz': 'azizbek_karimov',
          'trans@samlogistics.uz': 'samtrans_uz',
          'moto@ferganadrive.uz': 'ferganamoto',
        };
        const updTg = db.prepare("UPDATE users SET telegram = ? WHERE email = ? AND (telegram IS NULL OR telegram = '')");
        for (const [email, tg] of Object.entries(tgMap)) {
          updTg.run(tg, email);
        }

        // Enrich single-image demo passenger/ev listings so cards show authentic multi-photo galleries
        const enrichGallery: Record<string, string[]> = {
          '/src/assets/images/car_chevrolet_malibu_1796378015396.jpg': [
            '/src/assets/images/car_chevrolet_malibu_1796378015396.jpg',
            '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
          ],
          '/src/assets/images/car_kia_k5_1796378016264.jpg': [
            '/src/assets/images/car_kia_k5_1796378016264.jpg',
            '/src/assets/images/car_hyundai_tucson_1796378016167.jpg',
          ],
          '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg': [
            '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
            '/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg',
          ],
          '/src/assets/images/car_byd_song_plus_1796378016252.jpg': [
            '/src/assets/images/car_byd_song_plus_1796378016252.jpg',
            '/src/assets/images/car_hyundai_tucson_1796378016167.jpg',
          ],
        };
        const singleRows = db.prepare('SELECT id, images_json FROM listings').all() as { id: number; images_json: string }[];
        const updImgs = db.prepare('UPDATE listings SET images_json = ? WHERE id = ?');
        for (const row of singleRows) {
          try {
            const imgs = JSON.parse(row.images_json || '[]');
            if (Array.isArray(imgs) && imgs.length === 1 && enrichGallery[imgs[0]]) {
              updImgs.run(JSON.stringify(enrichGallery[imgs[0]]), row.id);
            }
          } catch {
            // ignore
          }
        }

        db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_v4_mobile_labels', '1')").run();
      });
      txV4();
    }

    const syncedV6 = db.prepare("SELECT value FROM app_settings WHERE key = 'catalog_v6_fuel_gas'").get() as
      | { value: string }
      | undefined;
    if (syncedV6?.value !== '1') {
      const txV6 = db.transaction(() => {
        const passengerCat = db.prepare("SELECT id FROM vehicle_categories WHERE slug = 'passenger'").get() as
          | { id: number }
          | undefined;
        if (passengerCat) {
          const fuelRow = db
            .prepare("SELECT id, options_json FROM category_specifications WHERE category_id = ? AND field_key = 'fuel_type'")
            .get(passengerCat.id) as { id: number; options_json: string } | undefined;
          if (fuelRow) {
            try {
              const opts = JSON.parse(fuelRow.options_json || '[]') as SpecOptionSeed[];
              if (Array.isArray(opts) && !opts.some((o) => o.value === 'gas')) {
                const updatedOpts = [
                  opts[0] || { value: 'petrol', label_uz: 'Benzin', label_ru: 'Бензин' },
                  { value: 'gas', label_uz: 'Gaz', label_ru: 'Газ' },
                  ...opts.slice(1),
                ];
                db.prepare('UPDATE category_specifications SET options_json = ? WHERE id = ?').run(
                  JSON.stringify(updatedOpts),
                  fuelRow.id
                );
              }
            } catch {
              // ignore malformed json
            }
          }
        }
        db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_v6_fuel_gas', '1')").run();
      });
      txV6();
    }

    const syncedV7 = db.prepare("SELECT value FROM app_settings WHERE key = 'catalog_v7_simplified_optional'").get() as
      | { value: string }
      | undefined;
    if (syncedV7?.value !== '1') {
      const txV7 = db.transaction(() => {
        db.prepare('UPDATE category_specifications SET is_required = 0').run();
        db.prepare("UPDATE listings SET status = 'approved' WHERE status = 'pending'").run();
        db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_v7_simplified_optional', '1')").run();
      });
      txV7();
    }
    return;
  }

  const tx = db.transaction(() => {
    const findCat = db.prepare('SELECT id FROM vehicle_categories WHERE slug = ?');
    const insertCat = db.prepare(
      'INSERT INTO vehicle_categories (slug, name_uz, name_ru, icon, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)'
    );
    const insertSpec = db.prepare(
      `INSERT OR IGNORE INTO category_specifications (
        category_id, field_key, label_uz, label_ru, field_type, unit_uz, unit_ru, options_json, is_required, is_filterable, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const findBrand = db.prepare('SELECT id FROM brands WHERE category_id = ? AND name = ?');
    const insertBrand = db.prepare(
      'INSERT INTO brands (category_id, name, country, popular) VALUES (?, ?, ?, ?)'
    );
    const insertModel = db.prepare('INSERT OR IGNORE INTO models (brand_id, name, body_type) VALUES (?, ?, ?)');

    for (const cat of MULTI_CATEGORY_CATALOG) {
      let catRow = findCat.get(cat.slug) as { id: number } | undefined;
      let catId: number;
      if (!catRow) {
        const res = insertCat.run(cat.slug, cat.name_uz, cat.name_ru, cat.icon, cat.sort_order);
        catId = Number(res.lastInsertRowid);
      } else {
        catId = catRow.id;
      }

      for (const sp of cat.specs) {
        insertSpec.run(
          catId,
          sp.field_key,
          sp.label_uz,
          sp.label_ru,
          sp.field_type,
          sp.unit_uz || '',
          sp.unit_ru || '',
          JSON.stringify(sp.options || []),
          sp.is_required ?? 0,
          sp.is_filterable ?? 1,
          sp.sort_order
        );
      }

      for (const b of cat.brands) {
        let brandRow = findBrand.get(catId, b.name) as { id: number } | undefined;
        let brandId: number;
        if (!brandRow) {
          const bRes = insertBrand.run(catId, b.name, b.country, b.popular);
          brandId = Number(bRes.lastInsertRowid);
        } else {
          brandId = brandRow.id;
        }

        for (const m of b.models) {
          insertModel.run(brandId, m.name, m.subtype);
        }
      }
    }

    // Backfill existing passenger listings with category_id, brand_id, model_id, and specs_json
    const passengerCat = findCat.get('passenger') as { id: number };
    const existingListings = db
      .prepare(
        "SELECT id, brand, model, engine_volume, fuel_type, transmission, body_type, horsepower, drivetrain, specs_json FROM listings WHERE category_slug = 'passenger' OR category_id = ?"
      )
      .all(passengerCat.id) as {
      id: number;
      brand: string;
      model: string;
      engine_volume: string;
      fuel_type: string;
      transmission: string;
      body_type: string;
      horsepower: number;
      drivetrain: string;
      specs_json: string;
    }[];

    const findModelByName = db.prepare(
      `SELECT m.id as model_id, b.id as brand_id
       FROM models m JOIN brands b ON m.brand_id = b.id
       WHERE b.category_id = ? AND b.name = ? AND m.name = ?`
    );
    const updateExisting = db.prepare(
      'UPDATE listings SET category_id = ?, category_slug = ?, brand_id = ?, model_id = ?, specs_json = ? WHERE id = ?'
    );

    for (const row of existingListings) {
      const link = findModelByName.get(passengerCat.id, row.brand, row.model) as
        | { model_id: number; brand_id: number }
        | undefined;
      let parsedSpecs: Record<string, string | number> = {};
      try {
        parsedSpecs = JSON.parse(row.specs_json || '{}');
      } catch {
        parsedSpecs = {};
      }
      if (Object.keys(parsedSpecs).length === 0) {
        parsedSpecs = {
          engine_capacity: row.engine_volume,
          fuel_type: row.fuel_type,
          transmission: row.transmission,
          body_type: row.body_type,
          horsepower: row.horsepower,
          drivetrain: row.drivetrain,
        };
      }
      updateExisting.run(
        passengerCat.id,
        'passenger',
        link?.brand_id ?? null,
        link?.model_id ?? null,
        JSON.stringify(parsedSpecs),
        row.id
      );
    }

    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_v3_multicategory', '1')").run();
  });

  tx();
}

function seedMultiCategoryListings(): void {
  const seededFlag = db.prepare("SELECT value FROM app_settings WHERE key = 'listings_v3_seeded'").get() as
    | { value: string }
    | undefined;
  if (seededFlag?.value === '1') return;

  const sellers = db.prepare('SELECT id FROM users ORDER BY id ASC').all() as { id: number }[];
  const s1 = sellers[0]?.id ?? 1;
  const s2 = sellers[1]?.id ?? s1;
  const s3 = sellers[2]?.id ?? s1;
  const s4 = sellers[3]?.id ?? s1;
  const s5 = sellers[4]?.id ?? s1;
  const s6 = sellers[5]?.id ?? s1;

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const findCat = db.prepare('SELECT id FROM vehicle_categories WHERE slug = ?');
  const findBrand = db.prepare('SELECT id FROM brands WHERE category_id = ? AND name = ?');
  const findModel = db.prepare('SELECT id, body_type FROM models WHERE brand_id = ? AND name = ?');

  const insertListing = db.prepare(`
    INSERT INTO listings (
      seller_id, category_id, category_slug, brand_id, model_id,
      title, brand, model, year, price_uzs, mileage_km, region,
      fuel_type, transmission, body_type, color, engine_volume, horsepower,
      drivetrain, condition, owners_count, vin, specs_json, description_uz, description_ru,
      images_json, status, is_premium, is_recommended, views_count, created_at, updated_at
    ) VALUES (
      @seller_id, @category_id, @category_slug, @brand_id, @model_id,
      @title, @brand, @model, @year, @price_uzs, @mileage_km, @region,
      @fuel_type, @transmission, @body_type, @color, @engine_volume, @horsepower,
      @drivetrain, @condition, @owners_count, @vin, @specs_json, @description_uz, @description_ru,
      @images_json, 'approved', @is_premium, @is_recommended, @views_count, @created_at, @created_at
    )
  `);

  const seedItems: {
    seller_id: number;
    category_slug: string;
    brand: string;
    model: string;
    title: string;
    year: number;
    price_uzs: number;
    mileage_km: number;
    region: string;
    fuel_type: string;
    transmission: string;
    body_type: string;
    color: string;
    engine_volume: string;
    horsepower: number;
    drivetrain: string;
    condition: string;
    vin: string;
    specs: Record<string, string | number>;
    description_uz: string;
    description_ru: string;
    images: string[];
    is_premium: number;
    is_recommended: number;
    views_count: number;
    created_at: string;
  }[] = [
    // Passenger Cars (seed rich core cars if DB was empty)
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Malibu 2',
      title: 'Chevrolet Malibu 2 LTZ Premier Turbo',
      year: 2023,
      price_uzs: 418000000,
      mileage_km: 19500,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'white',
      engine_volume: '2.0 L Turbo',
      horsepower: 253,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: '1G1ZE5ST8PF118290',
      specs: {
        engine_capacity: '2.0 L Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 253,
        drivetrain: 'FWD',
      },
      description_uz: "Ideal holatdagi oq marvarid Malibu 2 Premier. 9 pog'onali avtomat, Bose audio, LED optika va charm salon.",
      description_ru: 'Chevrolet Malibu 2 Premier в идеальном состоянии. 9-ступенчатый автомат, акустика Bose, кожаный салон.',
      images: [
        '/src/assets/images/car_chevrolet_malibu_1796378015396.jpg',
        '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 980,
      created_at: hoursAgo(2),
    },
    {
      seller_id: s4,
      category_slug: 'passenger',
      brand: 'Kia',
      model: 'K5',
      title: 'Kia K5 GT-Line 2.5 GDI Full',
      year: 2024,
      price_uzs: 462000000,
      mileage_km: 11000,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'black',
      engine_volume: '2.5 L GDI',
      horsepower: 194,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: 'KNAG441ABRA229018',
      specs: {
        engine_capacity: '2.5 L GDI',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 194,
        drivetrain: 'FWD',
      },
      description_uz: 'Kia K5 GT-Line sport komplektatsiyasi: head-up displey, 360 kamera va rasmiy kafolat.',
      description_ru: 'Kia K5 в комплектации GT-Line: проекция на лобовое стекло, камеры 360° и официальная гарантия.',
      images: [
        '/src/assets/images/car_kia_k5_1796378016264.jpg',
        '/src/assets/images/car_hyundai_tucson_1796378016167.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 860,
      created_at: hoursAgo(4),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Tracker',
      title: 'Chevrolet Tracker Premier Plus',
      year: 2024,
      price_uzs: 268000000,
      mileage_km: 8200,
      region: 'Samarqand',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'crossover',
      color: 'blue',
      engine_volume: '1.2 L Turbo',
      horsepower: 132,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: 'XWBJA69V6RA019384',
      specs: {
        engine_capacity: '1.2 L Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'crossover',
        horsepower: 132,
        drivetrain: 'FWD',
      },
      description_uz: "Panoramali tom, Apple CarPlay, iqlim nazorati va ko'rinmas zonalar datchigi bilan Tracker Premier Plus.",
      description_ru: 'Chevrolet Tracker Premier Plus с панорамной крышей, Apple CarPlay и климат-контролем.',
      images: [
        '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
        '/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg',
      ],
      is_premium: 0,
      is_recommended: 1,
      views_count: 745,
      created_at: hoursAgo(7),
    },
    // Maxsus texnika (Special Equipment)
    {
      seller_id: s3,
      category_slug: 'special',
      brand: 'Caterpillar',
      model: 'CAT 320 Excavator',
      title: 'Caterpillar CAT 320 GC Zanjirli Ekskavator',
      year: 2022,
      price_uzs: 1480000000,
      mileage_km: 0,
      region: 'Toshkent viloyati',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'excavator',
      color: 'silver',
      engine_volume: 'CAT C4.4 ACERT',
      horsepower: 145,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: 'CAT0320GC88120',
      specs: {
        equipment_type: 'excavator',
        working_hours: 1850,
        engine_power: 145,
        operating_weight: 21.8,
        lifting_capacity: 6.5,
      },
      description_uz: "Caterpillar CAT 320 GC ekskavatori. 1850 moto-soat ishlagan, kovsh hajmi 1.2 m³, gidravlika a'lo holatda, barcha texnik xizmatlar rasmiy markazda bajarilgan.",
      description_ru: 'Гусеничный экскаватор Caterpillar CAT 320 GC. Наработка 1850 моточасов, ковш 1.2 м³, отличная гидравлика, своевременное сервисное обслуживание.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 540,
      created_at: hoursAgo(3),
    },
    {
      seller_id: s3,
      category_slug: 'special',
      brand: 'JCB',
      model: '3CX Loader',
      title: 'JCB 3CX Eco Ekskavator-Yuklagich',
      year: 2023,
      price_uzs: 920000000,
      mileage_km: 0,
      region: 'Toshkent shahri',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'loader',
      color: 'silver',
      engine_volume: '4.4 L Dieselmax',
      horsepower: 92,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: 'JCB3CX23009142',
      specs: {
        equipment_type: 'loader',
        working_hours: 940,
        engine_power: 92,
        operating_weight: 8.1,
        lifting_capacity: 3.2,
      },
      description_uz: "Original Angliya yig'imi JCB 3CX Eco. Teleskopik strela, chelyustli old kovsh, konditsioner va joystik boshqaruv.",
      description_ru: 'Оригинальный экскаватор-погрузчик JCB 3CX Eco. Телескопическая стрела, челюстной передний ковш, кондиционер и джойстиковое управление.',
      images: [],
      is_premium: 1,
      is_recommended: 0,
      views_count: 615,
      created_at: hoursAgo(5),
    },
    {
      seller_id: s5,
      category_slug: 'special',
      brand: 'MTZ',
      model: 'Belarus 82.1 Tractor',
      title: 'MTZ Belarus 82.1 Qishloq Xo‘jaligi Traktori',
      year: 2024,
      price_uzs: 295000000,
      mileage_km: 0,
      region: 'Samarqand',
      fuel_type: 'diesel',
      transmission: 'manual',
      body_type: 'tractor',
      color: 'blue',
      engine_volume: '4.75 L D-243',
      horsepower: 81,
      drivetrain: 'AWD',
      condition: 'new',
      vin: 'MTZ821024881',
      specs: {
        equipment_type: 'tractor',
        working_hours: 45,
        engine_power: 81,
        operating_weight: 4.0,
        lifting_capacity: 3.2,
      },
      description_uz: "Yangi MTZ Belarus 82.1 traktori. 4x4 old ko'prik, kuchli gidravlik tizim, dalada ishlashga to'liq tayyor.",
      description_ru: 'Новый трактор МТЗ Беларус 82.1. Полный привод 4х4, усиленная навесная система, готов к полевым работам.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 490,
      created_at: hoursAgo(11),
    },
    // Mototransport
    {
      seller_id: s6,
      category_slug: 'moto',
      brand: 'Yamaha',
      model: 'NMAX 155',
      title: 'Yamaha NMAX 155 ABS Shahar Skuteri',
      year: 2024,
      price_uzs: 48500000,
      mileage_km: 1400,
      region: "Farg'ona",
      fuel_type: 'petrol',
      transmission: 'cvt',
      body_type: 'scooter',
      color: 'blue',
      engine_volume: '155 cc',
      horsepower: 15,
      drivetrain: 'RWD',
      condition: 'new',
      vin: 'MH3SG6620PK00412',
      specs: {
        moto_type: 'scooter',
        engine_capacity: 155,
        max_speed: 118,
        fuel_or_battery: 'petrol',
      },
      description_uz: "Original Yamaha NMAX 155 ABS. Smart Key kalitsiz kirish, Traction Control, LED yoritish va juda kam yoqilg'i sarfi.",
      description_ru: 'Оригинальный скутер Yamaha NMAX 155 ABS. Бесключевой доступ Smart Key, контроль тяги, LED оптика и экономичный расход.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 420,
      created_at: hoursAgo(6),
    },
    {
      seller_id: s6,
      category_slug: 'moto',
      brand: 'Honda',
      model: 'CBR600RR',
      title: 'Honda CBR600RR Sport Mototsikli',
      year: 2022,
      price_uzs: 158000000,
      mileage_km: 6800,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'manual',
      body_type: 'motorcycle',
      color: 'red',
      engine_volume: '599 cc',
      horsepower: 121,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'JH2PC4009NK10092',
      specs: {
        moto_type: 'motorcycle',
        engine_capacity: 599,
        max_speed: 265,
        fuel_or_battery: 'petrol',
      },
      description_uz: "Honda CBR600RR ideal holatda. Quickshifter, Brembo tormozlar, yangi Pirelli Diablo Rosso shinalar o'rnatilgan.",
      description_ru: 'Спортбайк Honda CBR600RR в идеальном состоянии. Квикшифтер, тормоза Brembo, свежая резина Pirelli Diablo Rosso.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 512,
      created_at: hoursAgo(14),
    },
    // Yuk mashinalari (Trucks)
    {
      seller_id: s5,
      category_slug: 'trucks',
      brand: 'MAN',
      model: 'TGX 18.440 Tractor',
      title: 'MAN TGX 18.440 Euro-6 Magistral Tyagach',
      year: 2021,
      price_uzs: 895000000,
      mileage_km: 245000,
      region: 'Samarqand',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'tractor_unit',
      color: 'white',
      engine_volume: '12.4 L D2676 (440 HP)',
      horsepower: 440,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'WMA06XZZ8MP172940',
      specs: {
        truck_type: 'tractor_unit',
        load_capacity: 22,
        axle_config: '4x2',
        engine: '12.4 L D2676 (440 HP)',
        fuel_type: 'diesel',
      },
      description_uz: "Germaniyadan keltirilgan MAN TGX 18.440. Retarder, ikkita katta yonilg'i baki (1160 L), avtonom isitgich va toza bojxona hujjatlari.",
      description_ru: 'Седельный тягач MAN TGX 18.440 из Германии. Ретардер, два топливных бака (1160 л), автономка, полностью растаможен.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 630,
      created_at: hoursAgo(5),
    },
    {
      seller_id: s3,
      category_slug: 'trucks',
      brand: 'Howo',
      model: 'Sinotruk TX 6x4 Dump',
      title: 'Howo TX 6x4 25 Tonna Samosval',
      year: 2024,
      price_uzs: 740000000,
      mileage_km: 1200,
      region: 'Toshkent viloyati',
      fuel_type: 'diesel',
      transmission: 'manual',
      body_type: 'dump_truck',
      color: 'white',
      engine_volume: '9.7 L WP10 (380 HP)',
      horsepower: 380,
      drivetrain: 'AWD',
      condition: 'new',
      vin: 'LZZ5ELND6RN449102',
      specs: {
        truck_type: 'dump_truck',
        load_capacity: 25,
        axle_config: '6x4',
        engine: '9.7 L WP10 (380 HP)',
        fuel_type: 'diesel',
      },
      description_uz: "Yangi avlod Howo TX 6x4 samosval. Kuzov qalinligi 8 mm, MAN texnologiyali kabina, konditsioner va kuchaytirilgan ressorlar.",
      description_ru: 'Новый самосвал Howo TX 6x4. Усиленный кузов 8 мм, кабина по лицензии MAN, кондиционер и усиленная подвеска.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 580,
      created_at: hoursAgo(10),
    },
    // Avtobus va mikroavtobuslar (Buses & Minibuses)
    {
      seller_id: s5,
      category_slug: 'buses',
      brand: 'Yutong',
      model: 'ZK6128H Tourist Bus',
      title: 'Yutong ZK6128H 51 O‘rinli Sayyohlik Avtobusi',
      year: 2023,
      price_uzs: 1590000000,
      mileage_km: 42000,
      region: 'Samarqand',
      fuel_type: 'diesel',
      transmission: 'manual',
      body_type: 'tourist_bus',
      color: 'silver',
      engine_volume: '9.5 L Cummins (360 HP)',
      horsepower: 360,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'LZYTBTD6XP1098412',
      specs: {
        bus_type: 'tourist_bus',
        seat_capacity: 51,
        engine: '9.5 L Cummins (360 HP)',
        fuel_type: 'diesel',
        transmission: 'manual',
      },
      description_uz: "Samarqand-Buxoro-Xiva sayyohlik yo'nalishlariga tayyor Yutong ZK6128H. Har bir o'rindiqda USB port, kuchli konditsioner va katta yukxona.",
      description_ru: 'Туристический автобус Yutong ZK6128H на 51 место. USB-зарядка у каждого кресла, мощный климат-контроль и вместительный багажный отсек.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 410,
      created_at: hoursAgo(8),
    },
    {
      seller_id: s1,
      category_slug: 'buses',
      brand: 'Mercedes-Benz',
      model: 'Sprinter 516 Minibus',
      title: 'Mercedes-Benz Sprinter 516 CDI VIP 20 O‘rinli',
      year: 2022,
      price_uzs: 695000000,
      mileage_km: 64000,
      region: 'Toshkent shahri',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'minibus',
      color: 'black',
      engine_volume: '2.1 L CDI TwinTurbo',
      horsepower: 163,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'W1V9076551P392014',
      specs: {
        bus_type: 'minibus',
        seat_capacity: 20,
        engine: '2.1 L CDI (163 HP)',
        fuel_type: 'diesel',
        transmission: 'automatic',
      },
      description_uz: "VIP salonli Mercedes Sprinter 516 CDI. 7G-Tronic avtomat, alohida salon konditsioneri va ortopedik yo'lovchi o'rindiqlari.",
      description_ru: 'VIP микроавтобус Mercedes Sprinter 516 CDI на 20 мест. Автомат 7G-Tronic, раздельный кондиционер салона и комфортные кресла.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 475,
      created_at: hoursAgo(15),
    },
    // Elektromobillar (Electric Vehicles)
    {
      seller_id: s2,
      category_slug: 'electric',
      brand: 'BYD',
      model: 'Song Plus EV',
      title: 'BYD Song Plus EV Champion 605 km Flagship',
      year: 2024,
      price_uzs: 415000000,
      mileage_km: 1200,
      region: 'Toshkent shahri',
      fuel_type: 'electric',
      transmission: 'automatic',
      body_type: 'electric_car',
      color: 'silver',
      engine_volume: 'Blade Battery 87 kWh',
      horsepower: 218,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'LGXC76C49R0091234',
      specs: {
        ev_type: 'electric_car',
        battery_kwh: 87,
        range_km: 605,
        charging_port: 'gbt',
        power_kw: 218,
      },
      description_uz: "To'liq elektr BYD Song Plus EV Champion 605 km yurish zaxirasi. Blade Battery 87 kWh, panoramali tom va 7 kVt uy quvvatlagichi bilan.",
      description_ru: 'Полностью электрический кроссовер BYD Song Plus EV Champion с запасом хода 605 км. Батарея Blade 87 кВт·ч, панорама и домашняя зарядка 7 кВт.',
      images: ['/src/assets/images/car_byd_song_plus_1796378016252.jpg'],
      is_premium: 1,
      is_recommended: 1,
      views_count: 1120,
      created_at: hoursAgo(1),
    },
    {
      seller_id: s2,
      category_slug: 'electric',
      brand: 'Zeekr',
      model: 'Zeekr 001',
      title: 'Zeekr 001 YOU Dual Motor AWD 100 kWh',
      year: 2024,
      price_uzs: 690000000,
      mileage_km: 800,
      region: 'Toshkent shahri',
      fuel_type: 'electric',
      transmission: 'automatic',
      body_type: 'electric_car',
      color: 'black',
      engine_volume: 'CATL Qilin 100 kWh',
      horsepower: 789,
      drivetrain: 'AWD',
      condition: 'new',
      vin: 'L6T79T4Z9RP028411',
      specs: {
        ev_type: 'electric_car',
        battery_kwh: 100,
        range_km: 656,
        charging_port: 'gbt',
        power_kw: 789,
      },
      description_uz: "Zeekr 001 YOU to'liq komplektatsiya: pnevmo osma, avtomatik eshiklar, Yamaha audio va 100 kWh batareya.",
      description_ru: 'Zeekr 001 в максимальной комплектации YOU: пневмоподвеска, автоматические двери, акустика Yamaha и батарея 100 кВт·ч.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 890,
      created_at: hoursAgo(3),
    },
    {
      seller_id: s6,
      category_slug: 'electric',
      brand: 'Segway',
      model: 'GT2 Electric Scooter',
      title: 'Segway GT2 SuperScooter Dual Motor',
      year: 2024,
      price_uzs: 36500000,
      mileage_km: 120,
      region: 'Toshkent shahri',
      fuel_type: 'electric',
      transmission: 'automatic',
      body_type: 'electric_scooter',
      color: 'black',
      engine_volume: '1.5 kWh Li-Ion',
      horsepower: 8,
      drivetrain: 'AWD',
      condition: 'new',
      vin: 'SGWGT20248811',
      specs: {
        ev_type: 'electric_scooter',
        battery_kwh: 1.5,
        range_km: 90,
        charging_port: '220v',
        power_kw: 8,
      },
      description_uz: "70 km/soat tezlikka chiqadigan ikki motorli Segway GT2 elektroskuteri. Gidravlik tormozlar va shaffof OLED displey.",
      description_ru: 'Двухмоторный электроскутер Segway GT2 со скоростью до 70 км/ч, гидравлическими тормозами и прозрачным OLED-дисплеем.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 340,
      created_at: hoursAgo(12),
    },
  ];

  const tx = db.transaction(() => {
    const existingCount = db.prepare('SELECT COUNT(*) as cnt FROM listings').get() as { cnt: number };
    const existingSlugs = new Set(
      (db.prepare('SELECT DISTINCT category_slug FROM listings').all() as { category_slug: string }[]).map(
        (r) => r.category_slug
      )
    );

    for (const item of seedItems) {
      // Avoid duplicating passenger listings if DB already has passenger listings,
      // while ensuring every new category (special, moto, trucks, buses, electric) has real demo listings
      if (existingCount.cnt > 0 && existingSlugs.has(item.category_slug)) {
        continue;
      }
      const cat = findCat.get(item.category_slug) as { id: number } | undefined;
      if (!cat) continue;
      const b = findBrand.get(cat.id, item.brand) as { id: number } | undefined;
      const m = b ? (findModel.get(b.id, item.model) as { id: number; body_type: string } | undefined) : undefined;

      insertListing.run({
        seller_id: item.seller_id,
        category_id: cat.id,
        category_slug: item.category_slug,
        brand_id: b?.id ?? null,
        model_id: m?.id ?? null,
        title: item.title,
        brand: item.brand,
        model: item.model,
        year: item.year,
        price_uzs: item.price_uzs,
        mileage_km: item.mileage_km,
        region: item.region,
        fuel_type: item.fuel_type,
        transmission: item.transmission,
        body_type: m?.body_type || item.body_type,
        color: item.color,
        engine_volume: item.engine_volume,
        horsepower: item.horsepower,
        drivetrain: item.drivetrain,
        condition: item.condition,
        owners_count: 1,
        vin: item.vin,
        specs_json: JSON.stringify(item.specs),
        description_uz: item.description_uz,
        description_ru: item.description_ru,
        images_json: JSON.stringify(item.images),
        is_premium: item.is_premium,
        is_recommended: item.is_recommended,
        views_count: item.views_count,
        created_at: item.created_at,
      });
    }

    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('listings_v3_seeded', '1')").run();
  });

  tx();
}

function seedDemoPackV5(): void {
  const done = db.prepare("SELECT value FROM app_settings WHERE key = 'listings_v5_demo_pack'").get() as
    | { value: string }
    | undefined;
  if (done?.value === '1') return;

  const sellers = db.prepare('SELECT id FROM users ORDER BY id ASC').all() as { id: number }[];
  if (sellers.length === 0) return;

  const s1 = sellers[0].id;
  const s2 = sellers[1]?.id ?? s1;
  const s3 = sellers[2]?.id ?? s1;
  const s4 = sellers[3]?.id ?? s1;
  const s5 = sellers[4]?.id ?? s1;
  const s6 = sellers[5]?.id ?? s1;

  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const findCat = db.prepare('SELECT id FROM vehicle_categories WHERE slug = ?');
  const findBrand = db.prepare('SELECT id FROM brands WHERE category_id = ? AND name = ?');
  const findModel = db.prepare('SELECT id, body_type FROM models WHERE brand_id = ? AND name = ?');
  const findDuplicate = db.prepare(
    'SELECT id FROM listings WHERE brand = ? AND model = ? AND year = ? AND title = ? LIMIT 1'
  );

  const insertListing = db.prepare(`
    INSERT INTO listings (
      seller_id, category_id, category_slug, brand_id, model_id,
      title, brand, model, year, price_uzs, mileage_km, region,
      fuel_type, transmission, body_type, color, engine_volume, horsepower,
      drivetrain, condition, owners_count, vin, specs_json, description_uz, description_ru,
      images_json, status, is_premium, is_recommended, views_count, created_at, updated_at
    ) VALUES (
      @seller_id, @category_id, @category_slug, @brand_id, @model_id,
      @title, @brand, @model, @year, @price_uzs, @mileage_km, @region,
      @fuel_type, @transmission, @body_type, @color, @engine_volume, @horsepower,
      @drivetrain, @condition, @owners_count, @vin, @specs_json, @description_uz, @description_ru,
      @images_json, 'approved', @is_premium, @is_recommended, @views_count, @created_at, @created_at
    )
  `);

  const demoItems: {
    seller_id: number;
    category_slug: string;
    brand: string;
    model: string;
    title: string;
    year: number;
    price_uzs: number;
    mileage_km: number;
    region: string;
    fuel_type: string;
    transmission: string;
    body_type: string;
    color: string;
    engine_volume: string;
    horsepower: number;
    drivetrain: string;
    condition: string;
    vin: string;
    specs: Record<string, string | number>;
    description_uz: string;
    description_ru: string;
    images: string[];
    is_premium: number;
    is_recommended: number;
    views_count: number;
    created_at: string;
  }[] = [
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Cobalt',
      title: 'Chevrolet Cobalt Midnight AT 2024',
      year: 2024,
      price_uzs: 152000000,
      mileage_km: 0,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'white',
      engine_volume: '1.5 L DOHC',
      horsepower: 106,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'XWBJA69V8RA104821',
      specs: {
        engine_capacity: '1.5 L DOHC',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 106,
        drivetrain: 'FWD',
      },
      description_uz: "Salondan yangi Chevrolet Cobalt Midnight AT. Qora disklar, konditsioner, ABS va zavod kafolati mavjud.",
      description_ru: 'Новый Chevrolet Cobalt Midnight AT из автосалона. Литые диски, кондиционер, ABS и заводская гарантия.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 1120,
      created_at: hoursAgo(1),
    },
    {
      seller_id: s4,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Gentra',
      title: 'Chevrolet Gentra Elegant Plus Metan',
      year: 2023,
      price_uzs: 168000000,
      mileage_km: 24000,
      region: 'Andijon',
      fuel_type: 'methane',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'black',
      engine_volume: '1.5 L',
      horsepower: 107,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: 'XWB5V19E8PA229401',
      specs: {
        engine_capacity: '1.5 L',
        fuel_type: 'methane',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 107,
        drivetrain: 'FWD',
      },
      description_uz: "Toza kraska, luk, isitiladigan o'rindiqlar va 4-avlod metan uskunasi o'rnatilgan Gentra Elegant.",
      description_ru: 'Родной окрас, люк, подогрев сидений и установленное ГБО метан 4-го поколения.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 845,
      created_at: hoursAgo(2),
    },
    {
      seller_id: s4,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Lacetti',
      title: 'Chevrolet Lacetti 1.8 CDX',
      year: 2015,
      price_uzs: 96000000,
      mileage_km: 148000,
      region: 'Toshkent viloyati',
      fuel_type: 'petrol',
      transmission: 'manual',
      body_type: 'sedan',
      color: 'silver',
      engine_volume: '1.8 L',
      horsepower: 122,
      drivetrain: 'FWD',
      condition: 'good',
      vin: 'KL1NF19E6FK094211',
      specs: {
        engine_capacity: '1.8 L',
        fuel_type: 'petrol',
        transmission: 'manual',
        body_type: 'sedan',
        horsepower: 122,
        drivetrain: 'FWD',
      },
      description_uz: "Motor va karobka ideal holatda, yurish qismi yaqinda to'liq yangilangan. Kundalik haydashga tayyor.",
      description_ru: 'Двигатель и коробка в отличном состоянии, ходовая часть полностью обслужена.',
      images: [],
      is_premium: 0,
      is_recommended: 0,
      views_count: 610,
      created_at: hoursAgo(3),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Onix',
      title: 'Chevrolet Onix Premier 2 Turbo',
      year: 2025,
      price_uzs: 214000000,
      mileage_km: 0,
      region: 'Samarqand',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'blue',
      engine_volume: '1.2 L Turbo',
      horsepower: 132,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'XWBONIX25SA008712',
      specs: {
        engine_capacity: '1.2 L Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 132,
        drivetrain: 'FWD',
      },
      description_uz: "Yangi avlod Chevrolet Onix Premier 2: LED chiroqlar, kruiz-kontrol, avtomatik parkovka va Apple CarPlay.",
      description_ru: 'Новый Chevrolet Onix Premier 2: LED-оптика, круиз-контроль, автопарковка и Apple CarPlay.',
      images: [
        '/src/assets/images/car_chevrolet_malibu_1796378015396.jpg',
        '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 930,
      created_at: hoursAgo(4),
    },
    {
      seller_id: s6,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Spark',
      title: 'Chevrolet Spark 4-pozitsiya AT',
      year: 2021,
      price_uzs: 102000000,
      mileage_km: 52000,
      region: "Farg'ona",
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'hatchback',
      color: 'white',
      engine_volume: '1.25 L',
      horsepower: 85,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: 'XWBMA48C8MA331904',
      specs: {
        engine_capacity: '1.25 L',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'hatchback',
        horsepower: 85,
        drivetrain: 'FWD',
      },
      description_uz: "Shahar ichida yurish uchun juda tejamkor va qulay Spark avtomat. Barcha servislar o'z vaqtida qilingan.",
      description_ru: 'Экономичный и маневренный городской хэтчбек Spark с автоматом. Обслуживался вовремя.',
      images: [],
      is_premium: 0,
      is_recommended: 0,
      views_count: 540,
      created_at: hoursAgo(5),
    },
    {
      seller_id: s5,
      category_slug: 'passenger',
      brand: 'Chevrolet',
      model: 'Damas',
      title: 'Chevrolet Damas DLX Deluxe 2024',
      year: 2024,
      price_uzs: 98500000,
      mileage_km: 0,
      region: 'Namangan',
      fuel_type: 'petrol',
      transmission: 'manual',
      body_type: 'minivan',
      color: 'white',
      engine_volume: '0.8 L',
      horsepower: 38,
      drivetrain: 'RWD',
      condition: 'new',
      vin: 'XWB2D41K8RA552819',
      specs: {
        engine_capacity: '0.8 L',
        fuel_type: 'petrol',
        transmission: 'manual',
        body_type: 'minivan',
        horsepower: 38,
        drivetrain: 'RWD',
      },
      description_uz: "Biznes va oilaviy tashuvlar uchun yangi Damas DLX. Probeg 0 km, hujjatlari tayyor.",
      description_ru: 'Новый Damas DLX для бизнеса и семейных поездок. Пробег 0 км, документы готовы.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 780,
      created_at: hoursAgo(6),
    },
    {
      seller_id: s2,
      category_slug: 'passenger',
      brand: 'BYD',
      model: 'Chazor',
      title: 'BYD Chazor Champion DM-i 120km Flagship',
      year: 2025,
      price_uzs: 241700000,
      mileage_km: 0,
      region: 'Toshkent shahri',
      fuel_type: 'hybrid',
      transmission: 'cvt',
      body_type: 'sedan',
      color: 'white',
      engine_volume: '1.5 L DM-i',
      horsepower: 197,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'LC0CE4CB4S0045120',
      specs: {
        engine_capacity: '1.5 L DM-i',
        fuel_type: 'hybrid',
        transmission: 'cvt',
        body_type: 'sedan',
        horsepower: 197,
        drivetrain: 'FWD',
      },
      description_uz: "Rasmiy kafolatli BYD Chazor Champion 120 km Flagship. Elektrda 120 km, umumiy zaxira 1200 km gacha.",
      description_ru: 'BYD Chazor Champion 120 км Flagship с гарантией. Запас хода на электротяге 120 км, общий до 1200 км.',
      images: [
        '/src/assets/images/car_byd_song_plus_1796378016252.jpg',
        '/src/assets/images/car_kia_k5_1796378016264.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 1390,
      created_at: hoursAgo(7),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Hyundai',
      model: 'Tucson',
      title: 'Hyundai Tucson 2.5 AWD Prestige',
      year: 2024,
      price_uzs: 435000000,
      mileage_km: 14500,
      region: 'Buxoro',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'crossover',
      color: 'gray',
      engine_volume: '2.5 L GDI',
      horsepower: 190,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: 'KMHJN81BDPU883920',
      specs: {
        engine_capacity: '2.5 L GDI',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'crossover',
        horsepower: 190,
        drivetrain: 'AWD',
      },
      description_uz: "To'liq privodli Hyundai Tucson Prestige. Panorama tom, 360° kamera, adaptiv kruiz-kontrol.",
      description_ru: 'Полноприводный Hyundai Tucson Prestige. Панорамная крыша, камеры 360°, адаптивный круиз-контроль.',
      images: [
        '/src/assets/images/car_hyundai_tucson_1796378016167.jpg',
        '/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 720,
      created_at: hoursAgo(8),
    },
    {
      seller_id: s4,
      category_slug: 'passenger',
      brand: 'Toyota',
      model: 'Camry',
      title: 'Toyota Camry 2.5 Hybrid XLE',
      year: 2023,
      price_uzs: 470000000,
      mileage_km: 28000,
      region: 'Toshkent shahri',
      fuel_type: 'hybrid',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'black',
      engine_volume: '2.5 L Hybrid',
      horsepower: 218,
      drivetrain: 'FWD',
      condition: 'excellent',
      vin: '4T1B21HK9PU112840',
      specs: {
        engine_capacity: '2.5 L Hybrid',
        fuel_type: 'hybrid',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 218,
        drivetrain: 'FWD',
      },
      description_uz: "Yapon sifatidagi Toyota Camry Hybrid: yoqilg'i sarfi 4.8 L/100 km, JBL audio va Toyota Safety Sense.",
      description_ru: 'Toyota Camry Hybrid с расходом 4.8 л/100 км, акустикой JBL и пакетом Toyota Safety Sense.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 660,
      created_at: hoursAgo(9),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Toyota',
      model: 'Land Cruiser',
      title: 'Toyota Land Cruiser 300 VX-R 3.5 Twin-Turbo',
      year: 2024,
      price_uzs: 1450000000,
      mileage_km: 0,
      region: 'Samarqand',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'suv',
      color: 'white',
      engine_volume: '3.5 L V6 Twin-Turbo',
      horsepower: 415,
      drivetrain: 'AWD',
      condition: 'new',
      vin: 'JTMAB7BJ9R4091283',
      specs: {
        engine_capacity: '3.5 L V6 Twin-Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'suv',
        horsepower: 415,
        drivetrain: 'AWD',
      },
      description_uz: "Yangi Land Cruiser 300 VX-R 7 o'rindiqli. Gidravlik osma, sovutkichli o'rindiqlar va maksimal himoya tizimi.",
      description_ru: 'Новый Land Cruiser 300 VX-R 7 мест. Вентиляция сидений, адаптивная подвеска и полный пакет ассистентов.',
      images: [
        '/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg',
        '/src/assets/images/car_hyundai_tucson_1796378016167.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 1050,
      created_at: hoursAgo(10),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'BMW',
      model: 'X5',
      title: 'BMW X5 xDrive40i M Sport',
      year: 2022,
      price_uzs: 1120000000,
      mileage_km: 36000,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'suv',
      color: 'black',
      engine_volume: '3.0 L TwinPower Turbo',
      horsepower: 340,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: '5UXCR6C08N9L54210',
      specs: {
        engine_capacity: '3.0 L Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'suv',
        horsepower: 340,
        drivetrain: 'AWD',
      },
      description_uz: "BMW X5 M Sport paket: lazerli faralar, Harman Kardon audio, pnevmo osma va Vernasca charm salon.",
      description_ru: 'BMW X5 в пакете M Sport: лазерные фары, аудиосистема Harman Kardon, пневмоподвеска.',
      images: [],
      is_premium: 1,
      is_recommended: 0,
      views_count: 590,
      created_at: hoursAgo(11),
    },
    {
      seller_id: s1,
      category_slug: 'passenger',
      brand: 'Mercedes-Benz',
      model: 'E-Class',
      title: 'Mercedes-Benz E 300 AMG Line',
      year: 2023,
      price_uzs: 940000000,
      mileage_km: 18000,
      region: 'Toshkent shahri',
      fuel_type: 'petrol',
      transmission: 'automatic',
      body_type: 'sedan',
      color: 'silver',
      engine_volume: '2.0 L Turbo',
      horsepower: 258,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'W1KZF8DB7PB198422',
      specs: {
        engine_capacity: '2.0 L Turbo',
        fuel_type: 'petrol',
        transmission: 'automatic',
        body_type: 'sedan',
        horsepower: 258,
        drivetrain: 'RWD',
      },
      description_uz: "Mercedes-Benz E 300 AMG Line: Burmester 3D audio, Multibeam LED va 64 rangli salon yoritishi.",
      description_ru: 'Mercedes-Benz E 300 AMG Line: акустика Burmester, фары Multibeam LED и контурная подсветка.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 515,
      created_at: hoursAgo(13),
    },
    {
      seller_id: s4,
      category_slug: 'passenger',
      brand: 'Chery',
      model: 'Tiggo 7 Pro',
      title: 'Chery Tiggo 7 Pro Luxury',
      year: 2024,
      price_uzs: 298000000,
      mileage_km: 0,
      region: 'Qashqadaryo',
      fuel_type: 'petrol',
      transmission: 'cvt',
      body_type: 'crossover',
      color: 'red',
      engine_volume: '1.5 L Turbo',
      horsepower: 147,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'LVVDB21B8RD082190',
      specs: {
        engine_capacity: '1.5 L Turbo',
        fuel_type: 'petrol',
        transmission: 'cvt',
        body_type: 'crossover',
        horsepower: 147,
        drivetrain: 'FWD',
      },
      description_uz: "Yangi Chery Tiggo 7 Pro Luxury: 5 yil rasmiy kafolat, panorama lyuk va simsiz quvvatlash.",
      description_ru: 'Новый Chery Tiggo 7 Pro Luxury: 5 лет гарантии, панорамная крыша и беспроводная зарядка.',
      images: [
        '/src/assets/images/car_byd_song_plus_1796378016252.jpg',
        '/src/assets/images/car_chevrolet_tracker_1796378014392.jpg',
      ],
      is_premium: 0,
      is_recommended: 1,
      views_count: 470,
      created_at: hoursAgo(14),
    },
    {
      seller_id: s2,
      category_slug: 'electric',
      brand: 'BYD',
      model: 'Seagull EV',
      title: 'BYD Seagull Flying Edition 405 km',
      year: 2025,
      price_uzs: 189000000,
      mileage_km: 0,
      region: 'Xorazm',
      fuel_type: 'electric',
      transmission: 'automatic',
      body_type: 'electric_car',
      color: 'green',
      engine_volume: '38.8 kWh Blade',
      horsepower: 75,
      drivetrain: 'FWD',
      condition: 'new',
      vin: 'LC0CE4EA5S0019283',
      specs: {
        ev_type: 'electric_car',
        battery_kwh: 38.8,
        range_km: 405,
        charging_port: 'gb_t',
        power_kw: 55,
      },
      description_uz: "Shahar uchun eng ommabop BYD Seagull 405 km elektromobili. 30 daqiqada tezkor quvvatlanadi.",
      description_ru: 'Популярный городской электромобиль BYD Seagull с запасом хода 405 км и быстрой зарядкой.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 895,
      created_at: hoursAgo(15),
    },
    {
      seller_id: s2,
      category_slug: 'electric',
      brand: 'Li Auto',
      model: 'Li L7',
      title: 'Li Auto L7 Max AWD',
      year: 2024,
      price_uzs: 645000000,
      mileage_km: 11000,
      region: 'Toshkent shahri',
      fuel_type: 'hybrid',
      transmission: 'automatic',
      body_type: 'hybrid_vehicle',
      color: 'black',
      engine_volume: '42.8 kWh + 1.5T',
      horsepower: 449,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: 'LW433B14XR1072410',
      specs: {
        ev_type: 'hybrid_vehicle',
        battery_kwh: 42.8,
        range_km: 1315,
        charging_port: 'gb_t',
        power_kw: 330,
      },
      description_uz: "Li Auto L7 Max: pnevmo osma, LiDAR avtopilot, massajli o'rindiqlar va rus/ingliz tilidagi menyu.",
      description_ru: 'Li Auto L7 Max: пневмоподвеска, лидар-автопилот, массаж сидений и русифицированный интерфейс.',
      images: [
        '/src/assets/images/car_byd_song_plus_1796378016252.jpg',
        '/src/assets/images/hero_uzbekistan_suv_1796378014294.jpg',
      ],
      is_premium: 1,
      is_recommended: 1,
      views_count: 940,
      created_at: hoursAgo(16),
    },
    {
      seller_id: s2,
      category_slug: 'electric',
      brand: 'Tesla',
      model: 'Model Y',
      title: 'Tesla Model Y Long Range Dual Motor',
      year: 2024,
      price_uzs: 575000000,
      mileage_km: 9500,
      region: 'Samarqand',
      fuel_type: 'electric',
      transmission: 'automatic',
      body_type: 'electric_car',
      color: 'white',
      engine_volume: '78.4 kWh Dual Motor',
      horsepower: 514,
      drivetrain: 'AWD',
      condition: 'excellent',
      vin: 'LRWYGCFS5RC412980',
      specs: {
        ev_type: 'electric_car',
        battery_kwh: 78.4,
        range_km: 533,
        charging_port: 'type2',
        power_kw: 378,
      },
      description_uz: "Tesla Model Y Long Range AWD: HW4 kameralar, panorama tom va CCS2/Type2 adapterlar to'plami.",
      description_ru: 'Tesla Model Y Long Range AWD: камеры HW4, панорамная крыша и комплект переходников.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 685,
      created_at: hoursAgo(17),
    },
    {
      seller_id: s6,
      category_slug: 'moto',
      brand: 'Vespa',
      model: 'Primavera 150',
      title: 'Vespa Primavera 150 ABS',
      year: 2024,
      price_uzs: 58000000,
      mileage_km: 0,
      region: 'Buxoro',
      fuel_type: 'petrol',
      transmission: 'cvt',
      body_type: 'scooter',
      color: 'red',
      engine_volume: '155 cc i-get',
      horsepower: 13,
      drivetrain: 'RWD',
      condition: 'new',
      vin: 'ZAPM81100R5019283',
      specs: {
        moto_type: 'scooter',
        engine_cc: 155,
        stroke_type: '4_stroke',
        cooling_system: 'air',
      },
      description_uz: "Italiya dizaynidagi klassik Vespa Primavera 150 ABS. Shahar sayohatlari uchun yengil va zamonaviy skuter.",
      description_ru: 'Классический итальянский скутер Vespa Primavera 150 с ABS. Новый, без пробега.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 320,
      created_at: hoursAgo(18),
    },
    {
      seller_id: s5,
      category_slug: 'trucks',
      brand: 'Scania',
      model: 'R 450 Tractor',
      title: 'Scania R 450 Highline Euro-6',
      year: 2021,
      price_uzs: 980000000,
      mileage_km: 265000,
      region: 'Navoiy',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'tractor_unit',
      color: 'blue',
      engine_volume: '12.7 L DC13',
      horsepower: 450,
      drivetrain: 'RWD',
      condition: 'good',
      vin: 'YS2R4X200M5621890',
      specs: {
        truck_type: 'tractor_unit',
        payload_tons: 22,
        axle_config: '4x2',
        emission_class: 'euro6',
      },
      description_uz: "Xalqaro yuk tashishga tayyor Scania R 450 Highline Euro-6. Retarder, ikki bak va to'liq servis tarixi.",
      description_ru: 'Магистральный тягач Scania R 450 Highline Евро-6 с ретардером и двумя топливными баками.',
      images: [],
      is_premium: 1,
      is_recommended: 0,
      views_count: 410,
      created_at: hoursAgo(19),
    },
    {
      seller_id: s5,
      category_slug: 'buses',
      brand: 'Isuzu',
      model: 'HD50 Tourist Bus',
      title: 'Isuzu HD50 28-Seat Tourist Bus',
      year: 2023,
      price_uzs: 610000000,
      mileage_km: 48000,
      region: 'Samarqand',
      fuel_type: 'diesel',
      transmission: 'manual',
      body_type: 'tourist_bus',
      color: 'white',
      engine_volume: '5.2 L Turbo Diesel',
      horsepower: 190,
      drivetrain: 'RWD',
      condition: 'excellent',
      vin: 'JAANPR75LP7104821',
      specs: {
        bus_type: 'tourist_bus',
        passenger_capacity: 28,
        air_conditioning: 'yes',
      },
      description_uz: "Sayyohlik yo'nalishlari uchun qulay 28 o'rindiqli Isuzu HD50 avtobusi. Kuchli konditsioner va keng bagaj bo'limi.",
      description_ru: 'Туристический автобус Isuzu HD50 на 28 мест с мощным кондиционером и вместительным багажником.',
      images: [],
      is_premium: 0,
      is_recommended: 1,
      views_count: 365,
      created_at: hoursAgo(20),
    },
    {
      seller_id: s3,
      category_slug: 'special',
      brand: 'Komatsu',
      model: 'PC200-8 Excavator',
      title: 'Komatsu PC200-8 Zanjirli Ekskavator',
      year: 2020,
      price_uzs: 920000000,
      mileage_km: 4200,
      region: 'Qashqadaryo',
      fuel_type: 'diesel',
      transmission: 'automatic',
      body_type: 'excavator',
      color: 'silver',
      engine_volume: '6.7 L SAA6D107E',
      horsepower: 155,
      drivetrain: 'AWD',
      condition: 'good',
      vin: 'KMTPC208L01390421',
      specs: {
        equipment_type: 'excavator',
        operating_weight_kg: 20500,
        working_hours: 4200,
        bucket_capacity_m3: 1.0,
      },
      description_uz: "Original Yaponiya yig'uvidagi Komatsu PC200-8 ekskavatori. Gidravlika bosimi a'lo darajada, ishga tayyor.",
      description_ru: 'Экскаватор Komatsu PC200-8 японской сборки. Отличное давление гидравлики, полностью готов к работе.',
      images: [],
      is_premium: 1,
      is_recommended: 1,
      views_count: 480,
      created_at: hoursAgo(21),
    },
  ];

  const tx = db.transaction(() => {
    for (const item of demoItems) {
      if (findDuplicate.get(item.brand, item.model, item.year, item.title)) {
        continue;
      }
      const cat = findCat.get(item.category_slug) as { id: number } | undefined;
      if (!cat) continue;
      const b = findBrand.get(cat.id, item.brand) as { id: number } | undefined;
      const m = b ? (findModel.get(b.id, item.model) as { id: number; body_type: string } | undefined) : undefined;

      insertListing.run({
        seller_id: item.seller_id,
        category_id: cat.id,
        category_slug: item.category_slug,
        brand_id: b?.id ?? null,
        model_id: m?.id ?? null,
        title: item.title,
        brand: item.brand,
        model: item.model,
        year: item.year,
        price_uzs: item.price_uzs,
        mileage_km: item.mileage_km,
        region: item.region,
        fuel_type: item.fuel_type,
        transmission: item.transmission,
        body_type: m?.body_type || item.body_type,
        color: item.color,
        engine_volume: item.engine_volume,
        horsepower: item.horsepower,
        drivetrain: item.drivetrain,
        condition: item.condition,
        owners_count: 1,
        vin: item.vin,
        specs_json: JSON.stringify(item.specs),
        description_uz: item.description_uz,
        description_ru: item.description_ru,
        images_json: JSON.stringify(item.images),
        is_premium: item.is_premium,
        is_recommended: item.is_recommended,
        views_count: item.views_count,
        created_at: item.created_at,
      });
    }

    db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('listings_v5_demo_pack', '1')").run();
  });

  tx();
}
